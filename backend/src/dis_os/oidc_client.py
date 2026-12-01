"""Bounded local OIDC code/PKCE client; cryptography delegated to maintained libraries."""

import asyncio
import math
import secrets
import ssl
import time
from datetime import UTC, datetime, timedelta
from typing import Any, cast
from uuid import uuid4

import httpx2
from authlib.integrations.httpx_client import AsyncOAuth2Client
from authlib.oidc.core import CodeIDToken
from joserfc import jwt
from joserfc.errors import JoseError
from joserfc.jwk import KeySet, KeySetSerialization

from dis_os.auth_contracts import LoginTransaction
from dis_os.auth_guard import security_operation
from dis_os.auth_service import AuthService, digest
from dis_os.case_service import WorkflowError


class BoundedTransport(httpx2.AsyncBaseTransport):
    def __init__(self, ca: str, slots: asyncio.Semaphore) -> None:
        self.slots = slots
        self.inner = httpx2.AsyncHTTPTransport(
            verify=ssl.create_default_context(cafile=ca), retries=0
        )

    async def handle_async_request(self, request: httpx2.Request) -> httpx2.Response:
        # A per-read timeout alone permits slow-drip responses indefinitely.
        async with asyncio.timeout(3), self.slots:
            return await self.bounded(request)

    async def bounded(self, request: httpx2.Request) -> httpx2.Response:
        response = await self.inner.handle_async_request(request)
        chunks = bytearray()
        try:
            async for chunk in response.aiter_bytes():
                chunks.extend(chunk)
                if len(chunks) > 65536:
                    raise WorkflowError(503, "Local issuer response exceeded safety limit")
        finally:
            await response.aclose()
        return httpx2.Response(
            response.status_code, headers=response.headers, content=bytes(chunks), request=request
        )

    async def aclose(self) -> None:
        await self.inner.aclose()


class OIDCClient:
    def __init__(self, service: AuthService) -> None:
        self.service, self.config = service, service.config
        self.keys: KeySet | None = None
        self.key_time = 0.0
        self.last_refresh = -100.0
        self.network_slots = asyncio.Semaphore(4)
        self.key_lock = asyncio.Lock()

    def client(self) -> AsyncOAuth2Client:
        return AsyncOAuth2Client(
            client_id=self.config.client_id,
            token_endpoint_auth_method="none",
            redirect_uri=self.config.callback,
            scope="openid",
            code_challenge_method="S256",
            timeout=3,
            follow_redirects=False,
            trust_env=False,
            transport=BoundedTransport(str(self.config.issuer_ca), self.network_slots),
        )

    async def metadata(self) -> None:
        async with self.client() as client:
            response = await client.request(
                "GET", self.config.issuer + "/.well-known/openid-configuration", withhold_token=True
            )
            response.raise_for_status()
            data = response.json()
            expected = {
                "issuer": self.config.issuer,
                "authorization_endpoint": self.config.issuer + "/authorize",
                "token_endpoint": self.config.issuer + "/token",
                "jwks_uri": self.config.issuer + "/jwks",
            }
            if any(data.get(k) != v for k, v in expected.items()):
                raise WorkflowError(503, "Local issuer metadata is incompatible")

    async def refresh(self, *, force: bool = False) -> None:
        async with asyncio.timeout(3), self.key_lock:
            if not force and self.keys is not None and time.monotonic() - self.key_time < 300:
                return
            now = time.monotonic()
            if now - self.last_refresh < 5:
                raise WorkflowError(401, "Issuer key refresh bounded; start a new login later")
            self.last_refresh = now
            async with self.client() as client:
                response = await client.request(
                    "GET", self.config.issuer + "/jwks", withhold_token=True
                )
                response.raise_for_status()
                data = response.json()
                if not isinstance(data, dict) or not 1 <= len(data.get("keys", [])) <= 8:
                    raise WorkflowError(503, "Local issuer keys unavailable")
                self.keys = KeySet.import_key_set(cast(KeySetSerialization, data))
                self.key_time = now

    async def begin(self, browser: str) -> str:
        await self.metadata()
        service = self.service
        with security_operation(), service.store.db.transaction():
            service.check_prelogin(browser)
            if (
                len(service.store.logins.all()) >= 10000
                or sum(
                    not t.consumed and service.clock() < t.expires_at
                    for t in service.store.logins.all()
                )
                >= 100
            ):
                raise WorkflowError(429, "Too many pending fictional logins")
            state, nonce, verifier = (secrets.token_urlsafe(32) for _ in range(3))
            transaction = LoginTransaction(
                id=uuid4(),
                version=1,
                state_hash=digest(state),
                browser_hash=digest(browser),
                nonce=nonce,
                encrypted_verifier=service.store.cipher.encrypt(verifier.encode()).decode(),
                issued_at=service.clock(),
                expires_at=service.clock() + timedelta(minutes=5),
            )
            service.store.logins.save(transaction)
            service.event(
                None, "login_started", transaction.id, 1, "Browser-bound one-use PKCE transaction"
            )
        async with self.client() as client:
            url, _ = client.create_authorization_url(
                self.config.issuer + "/authorize",
                state=state,
                nonce=nonce,
                code_verifier=verifier,
                prompt="login",
                max_age=0,
            )
            return str(url)

    async def callback(self, browser: str, state: str, code: str) -> str:
        service = self.service
        # Consume before exchange: exchange cannot be rolled back with SQLite.
        with security_operation(), service.store.db.transaction():
            service.check_prelogin(browser)
            transaction = next(
                (
                    t
                    for t in service.store.logins.all()
                    if t.state_hash == digest(state)
                    and t.browser_hash == digest(browser)
                    and not t.consumed
                    and service.clock() < t.expires_at
                ),
                None,
            )
            if transaction is None:
                raise WorkflowError(401, "Login expired, invalid or already used; start again")
            verifier = service.store.cipher.decrypt(
                transaction.encrypted_verifier.encode()
            ).decode()
            service.store.logins.save(
                transaction.model_copy(
                    update={"version": 2, "consumed": True, "encrypted_verifier": ""}
                )
            )
            service.event(
                None,
                "login_consumed",
                transaction.id,
                2,
                "One exchange only; failures require a fresh login",
            )
        try:
            async with self.client() as client:
                token = await client.fetch_token(
                    self.config.issuer + "/token",
                    code=code,
                    code_verifier=verifier,
                    grant_type="authorization_code",
                )
            encoded = token.get("id_token")
            if not isinstance(encoded, str) or len(encoded) > 16384:
                raise ValueError("Missing ID token")
            claims = await self.validate(
                encoded, transaction.nonce, str(token.get("access_token", ""))
            )
            with security_operation(), service.store.db.transaction():
                # Browser prelogin may have been invalidated during the network call.
                service.check_prelogin(browser)
                cookie = service.login(
                    str(claims["sub"]), datetime.fromtimestamp(claims["auth_time"], UTC)
                )
                for pre in service.store.prelogins.all():
                    if pre.verifier_hash == digest(browser) and not pre.consumed:
                        service.store.prelogins.save(
                            pre.model_copy(update={"consumed": True, "version": pre.version + 1})
                        )
                return cookie
        except ValueError, JoseError, httpx2.HTTPError, KeyError:
            raise WorkflowError(
                401, "Local issuer verification failed; start a new login"
            ) from None

    async def validate(self, encoded: str, nonce: str, access_token: str = "") -> dict[str, Any]:
        if self.keys is None or time.monotonic() - self.key_time > 300:
            await self.refresh()
        assert self.keys is not None
        try:
            decoded = jwt.decode(encoded, self.keys, algorithms=["RS256"])
        except JoseError:
            # One bounded refresh; never accept an unknown or incorrectly signed key.
            await self.refresh(force=True)
            assert self.keys is not None
            decoded = jwt.decode(encoded, self.keys, algorithms=["RS256"])
        claims = CodeIDToken(
            decoded.claims,
            decoded.header,
            options={
                "iss": {"essential": True, "value": self.config.issuer},
                "aud": {"essential": True, "value": self.config.client_id},
            },
            params={
                "nonce": nonce,
                "client_id": self.config.client_id,
                "access_token": access_token,
            },
        )
        for name in ("iat", "exp", "auth_time"):
            value = claims.get(name)
            if (
                isinstance(value, bool)
                or not isinstance(value, (int, float))
                or not math.isfinite(value)
            ):
                raise ValueError("Invalid token time")
        if (
            not self.service.clock().timestamp() - 300
            <= claims["auth_time"]
            <= self.service.clock().timestamp()
        ):
            raise ValueError("Recent issuer authentication required")
        claims.validate(now=int(self.service.clock().timestamp()), leeway=0)
        if (
            not isinstance(claims.get("sub"), str)
            or not 1 <= len(claims["sub"]) <= 500
            or claims["iat"] > self.service.clock().timestamp()
            or claims["exp"] <= self.service.clock().timestamp()
            or claims["exp"] - claims["iat"] > 300
        ):
            raise ValueError("Invalid subject or issuance interval")
        return dict(claims)

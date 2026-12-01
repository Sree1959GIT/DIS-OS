"""Explicit offline fictional issuer/TLS launcher. Never a production provider."""

import argparse
import base64
import hashlib
import html
import ipaddress
import json
import os
import secrets
import threading
import time
from datetime import UTC, datetime, timedelta
from pathlib import Path
from urllib.parse import parse_qs, urlencode
from uuid import UUID

import uvicorn
from cryptography import x509
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from joserfc import jwt
from joserfc.jwk import RSAKey

from dis_os.auth_config import AuthConfig, FixtureIdentity, FixtureMembership
from dis_os.contracts import Role
from dis_os.private_files import restrict_private_directory


def prepare(directory: Path, app_port: int, issuer_port: int) -> Path:
    directory = directory.resolve()
    directory.mkdir(parents=True, exist_ok=False)
    restrict_private_directory(directory)
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    subject = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "DIS-OS fictional local test")])
    now = datetime.now(UTC)
    certificate = (
        x509.CertificateBuilder()
        .subject_name(subject)
        .issuer_name(subject)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now - timedelta(minutes=5))
        .not_valid_after(now + timedelta(days=7))
        .add_extension(
            x509.SubjectAlternativeName([x509.IPAddress(ipaddress.ip_address("127.0.0.1"))]),
            critical=False,
        )
        .add_extension(x509.BasicConstraints(ca=True, path_length=0), critical=True)
        .sign(key, hashes.SHA256())
    )
    (directory / "tls.pem").write_bytes(certificate.public_bytes(serialization.Encoding.PEM))
    key_path = directory / "tls.key"
    private_key = key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    )
    # The freshly restricted directory supplies the Windows inherited DACL;
    # exclusive0600 creation supplies POSIX file protection without child tools.
    with os.fdopen(os.open(key_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "wb") as stream:
        stream.write(private_key)
    environment_path = directory / "environment.json"
    with os.fdopen(
        os.open(environment_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600),
        "w",
        encoding="utf-8",
    ) as environment_stream:
        json.dump(
            {"key": Fernet.generate_key().decode(), "epoch": secrets.token_hex(32)},
            environment_stream,
        )
    spki = key.public_key().public_bytes(
        serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo
    )
    (directory / "spki.txt").write_text(
        base64.b64encode(hashlib.sha256(spki).digest()).decode(), encoding="utf-8"
    )
    tenant, workspace = UUID(int=11001), UUID(int=11010)

    def member(role: Role, foreign: bool = False) -> tuple[FixtureMembership, ...]:
        return (
            FixtureMembership(
                tenant_id=UUID(int=12001) if foreign else tenant,
                workspace_id=UUID(int=12010) if foreign else workspace,
                role=role,
            ),
        )

    config = AuthConfig(
        fictional_only=True,
        origin=f"https://127.0.0.1:{app_port}",
        issuer=f"https://127.0.0.1:{issuer_port}",
        database=directory / "authenticated.sqlite3",
        environment_file=directory / "environment.json",
        issuer_ca=directory / "tls.pem",
        fixture_identities=(
            FixtureIdentity(
                subject="fictional-steward",
                display_name="Fictional Steward",
                memberships=member(Role.STEWARD),
            ),
            FixtureIdentity(
                subject="fictional-viewer",
                display_name="Fictional Viewer",
                memberships=member(Role.VIEWER),
            ),
            FixtureIdentity(
                subject="fictional-analyst",
                display_name="Fictional Analyst",
                memberships=member(Role.ANALYST),
            ),
            FixtureIdentity(
                subject="fictional-auditor",
                display_name="Fictional Auditor",
                memberships=member(Role.AUDITOR),
            ),
            FixtureIdentity(
                subject="fictional-manager",
                display_name="Fictional Identity Manager",
                management=True,
            ),
            FixtureIdentity(subject="fictional-pending", display_name="Fictional Pending"),
            FixtureIdentity(
                subject="fictional-multiscope",
                display_name="Fictional Multiple Workspaces",
                memberships=(
                    FixtureMembership(tenant_id=tenant, workspace_id=workspace, role=Role.ANALYST),
                    FixtureMembership(
                        tenant_id=tenant, workspace_id=UUID(int=11011), role=Role.VIEWER
                    ),
                ),
            ),
            FixtureIdentity(
                subject="fictional-foreign",
                display_name="Fictional Other Tenant",
                memberships=member(Role.STEWARD, True),
            ),
        ),
    )
    path = directory / "config.json"
    path.write_text(config.model_dump_json(indent=2), encoding="utf-8")
    return path


def issuer_app(config: AuthConfig) -> FastAPI:
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    signing = RSAKey.generate_key(2048, parameters={"kid": secrets.token_hex(8)})
    pending: dict[str, tuple[float, dict[str, str]]] = {}
    codes: dict[str, tuple[float, dict[str, str], str]] = {}
    lock = threading.RLock()

    async def form_fields(request: Request) -> dict[str, list[str]]:
        data = bytearray()
        async for chunk in request.stream():
            data.extend(chunk)
            if len(data) > 4096:
                return {}
        try:
            return parse_qs(data.decode("utf-8"), max_num_fields=12)
        except ValueError:
            return {}

    @app.middleware("http")
    async def local(request: Request, call_next: object) -> object:
        from collections.abc import Awaitable, Callable
        from typing import cast

        from starlette.responses import Response

        if len(request.url.query) > 4096:
            return JSONResponse(status_code=400, content={"error": "request_too_large"})

        if (
            request.url.scheme != "https"
            or str(request.base_url).rstrip("/") != config.issuer
            or request.client is None
            or request.client.host != "127.0.0.1"
        ):
            return JSONResponse(status_code=403, content={"error": "local_tls_only"})
        response = await cast(Callable[[Request], Awaitable[Response]], call_next)(request)
        response.headers["Cache-Control"] = "no-store"
        # HTML form POSTs need a non-null Origin for the exact-origin check.
        # Send only the origin, never the authorization URL's query parameters.
        response.headers["Referrer-Policy"] = "origin"
        response.headers["Content-Security-Policy"] = (
            f"default-src 'none'; form-action 'self' {config.origin}; "
            "frame-ancestors 'none'; base-uri 'none'"
        )
        return response

    @app.get("/.well-known/openid-configuration")
    def discovery() -> dict[str, object]:
        return {
            "issuer": config.issuer,
            "authorization_endpoint": config.issuer + "/authorize",
            "token_endpoint": config.issuer + "/token",
            "jwks_uri": config.issuer + "/jwks",
            "response_types_supported": ["code"],
            "subject_types_supported": ["public"],
            "id_token_signing_alg_values_supported": ["RS256"],
            "code_challenge_methods_supported": ["S256"],
            "token_endpoint_auth_methods_supported": ["none"],
        }

    @app.get("/jwks")
    def jwks() -> dict[str, object]:
        return {"keys": [signing.as_dict(private=False)]}

    @app.get("/authorize", response_class=HTMLResponse)
    def authorize(request: Request) -> HTMLResponse:
        fields = dict(request.query_params)
        if (
            fields.get("client_id") != config.client_id
            or fields.get("redirect_uri") != config.callback
            or fields.get("response_type") != "code"
            or fields.get("scope") != "openid"
            or fields.get("code_challenge_method") != "S256"
            or any(
                not 1 <= len(fields.get(k, "")) <= 512 for k in ("state", "nonce", "code_challenge")
            )
            or len(request.query_params.multi_items()) != len(fields)
        ):
            return HTMLResponse("Invalid fictional authorization request", status_code=400)
        with lock:
            now = time.monotonic()
            for container in (pending, codes):
                for key in tuple(container):
                    if container[key][0] <= now:
                        del container[key]
            if len(pending) >= 100:
                return HTMLResponse("Fictional issuer capacity reached", status_code=429)
            ticket = secrets.token_urlsafe(32)
            pending[ticket] = (now + 300, fields)
        buttons = "".join(
            f'<button name="subject" value="{html.escape(f.subject)}">'
            f"{html.escape(f.display_name)}</button> "
            for f in config.fixture_identities
        )
        return HTMLResponse(
            '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width">'
            "<title>Fictional local issuer</title><main><h1>Fictional local issuer</h1>"
            "<p>No real accounts, passwords, MFA or account recovery. "
            "Explicit test subjects only.</p>"
            '<form method="post" action="/authorize"><input type="hidden" name="ticket" '
            f'value="{ticket}">{buttons}</form></main></html>'
        )

    @app.post("/authorize", response_model=None)
    async def choose(request: Request) -> RedirectResponse | JSONResponse:
        if request.headers.get("origin") != config.issuer:
            return JSONResponse(status_code=403, content={"error": "origin"})
        fields = await form_fields(request)
        ticket = fields.get("ticket", [""])[0]
        subject = fields.get("subject", [""])[0]
        with lock:
            entry = pending.pop(ticket, None)
            if (
                entry is None
                or entry[0] <= time.monotonic()
                or subject not in {f.subject for f in config.fixture_identities}
            ):
                return JSONResponse(status_code=400, content={"error": "invalid_request"})
            code = secrets.token_urlsafe(32)
            if len(codes) >= 100:
                return JSONResponse(status_code=429, content={"error": "fictional_capacity"})
            codes[code] = (time.monotonic() + 60, entry[1], subject)
        return RedirectResponse(
            config.callback + "?" + urlencode({"state": entry[1]["state"], "code": code}),
            status_code=303,
        )

    @app.post("/token")
    async def token(request: Request) -> JSONResponse:
        fields = await form_fields(request)

        def get(name: str) -> str:
            return fields.get(name, [""])[0]

        with lock:
            entry = codes.pop(get("code"), None)
        challenge = (
            base64.urlsafe_b64encode(hashlib.sha256(get("code_verifier").encode()).digest())
            .rstrip(b"=")
            .decode()
        )
        if (
            entry is None
            or entry[0] <= time.monotonic()
            or get("client_id") != config.client_id
            or get("redirect_uri") != config.callback
            or get("grant_type") != "authorization_code"
            or challenge != entry[1]["code_challenge"]
        ):
            return JSONResponse(status_code=400, content={"error": "invalid_grant"})
        now = int(datetime.now(UTC).timestamp())
        encoded = jwt.encode(
            {"alg": "RS256", "kid": signing.kid},
            {
                "iss": config.issuer,
                "sub": entry[2],
                "aud": config.client_id,
                "iat": now,
                "exp": now + 60,
                "nonce": entry[1]["nonce"],
                "auth_time": now,
            },
            signing,
        )
        return JSONResponse(
            {
                "access_token": secrets.token_urlsafe(32),
                "token_type": "Bearer",
                "expires_in": 60,
                "id_token": encoded,
            }
        )

    return app


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Offline fictional TLS authentication fixture only"
    )
    sub = parser.add_subparsers(dest="command", required=True)
    init = sub.add_parser("prepare")
    init.add_argument("--directory", type=Path, required=True)
    init.add_argument("--app-port", type=int, default=18443)
    init.add_argument("--issuer-port", type=int, default=18444)
    for name in ("api", "issuer"):
        command = sub.add_parser(name)
        command.add_argument("--config", type=Path, required=True)
    args = parser.parse_args()
    if args.command == "prepare":
        print(prepare(args.directory, args.app_port, args.issuer_port))
        return
    config = AuthConfig.model_validate_json(args.config.read_text(encoding="utf-8"))
    from urllib.parse import urlsplit

    if args.command == "api":
        os.environ["DIS_OS_MODE"] = "local_authenticated"
        os.environ["DIS_OS_STORAGE"] = "sqlite"
        os.environ.pop("DIS_OS_DATA_PATH", None)
        os.environ["DIS_OS_AUTH_CONFIG"] = str(args.config.resolve())
        from dis_os.api import create_app

        application = create_app()
        port = urlsplit(config.origin).port
    else:
        application = issuer_app(config)
        port = urlsplit(config.issuer).port
    assert port is not None
    uvicorn.run(
        application,
        host="127.0.0.1",
        port=port,
        ssl_certfile=str(config.issuer_ca),
        ssl_keyfile=str(config.issuer_ca.with_suffix(".key")),
        access_log=False,
        proxy_headers=False,
    )


if __name__ == "__main__":
    main()

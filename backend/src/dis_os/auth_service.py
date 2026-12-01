"""Opaque durable sessions, explicit memberships, and atomic security events."""

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta
from uuid import UUID, uuid4

from dis_os.auth_config import AuthConfig
from dis_os.auth_contracts import (
    AuthClock,
    LocalUser,
    ManagementView,
    Membership,
    MembershipChange,
    PreLogin,
    SecurityEvent,
    Session,
    SessionRepository,
    SessionView,
    UserChange,
)
from dis_os.auth_guard import security_operation
from dis_os.auth_storage import AuthStorage
from dis_os.case_service import WorkflowError
from dis_os.contracts import AuthBinding, Principal, utc_now

IDLE = timedelta(minutes=30)
ABSOLUTE = timedelta(hours=8)
RECENT = timedelta(minutes=5)


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


class AuthService:
    def __init__(self, store: AuthStorage, config: AuthConfig, clock: AuthClock = utc_now) -> None:
        self.store, self.config, self.clock = store, config, clock
        self.sessions: SessionRepository = store.sessions
        with security_operation(), store.db.transaction():
            if store.db.created:
                for fixture in config.fixture_identities:
                    user = LocalUser(
                        id=uuid4(),
                        version=1,
                        issuer=config.issuer,
                        subject=fixture.subject,
                        display_name=fixture.display_name,
                        epoch=1,
                        management=fixture.management,
                        enabled=fixture.enabled,
                    )
                    store.users.save(user)
                    self.event(
                        None,
                        "fixture_identity_provisioned",
                        user.id,
                        1,
                        "Explicit fictional allowlist; no first-login grants",
                    )
                    for m in fixture.memberships:
                        member = Membership(
                            id=uuid4(),
                            version=1,
                            user_id=user.id,
                            tenant_id=m.tenant_id,
                            workspace_id=m.workspace_id,
                            role=m.role,
                            changed_at=clock(),
                            reason="Explicit fictional fixture membership",
                        )
                        store.members.save(member)
                        self.event(
                            None, "fixture_membership_provisioned", member.id, 1, member.reason
                        )
            # Changing config never silently rewrites accepted users/grants on restart.
            elif {(u.issuer, u.subject) for u in store.users.all()} != {
                (config.issuer, f.subject) for f in config.fixture_identities
            }:
                raise WorkflowError(
                    503, "Fixture identity manifest mismatch; offline review required"
                )

    def event(
        self,
        actor: Session | None,
        action: str,
        target: UUID | None,
        version: int | None,
        reason: str,
        affected: Session | None = None,
    ) -> None:
        self.store.events.save(
            SecurityEvent(
                id=uuid4(),
                actor_id=actor.user_id if actor else None,
                session_id=actor.id if actor else None,
                affected_user_id=affected.user_id if affected else None,
                affected_session_id=affected.id if affected else None,
                action=action,
                target_id=target,
                target_version=version,
                occurred_at=self.clock(),
                reason=reason,
            )
        )

    def csrf(self, verifier: str) -> str:
        return hmac.new(self.store.key, ("csrf:" + verifier).encode(), hashlib.sha256).hexdigest()

    def check_csrf(self, verifier: str, supplied: str | None) -> None:
        if not verifier or not supplied or not hmac.compare_digest(self.csrf(verifier), supplied):
            raise WorkflowError(403, "Request verification failed; reload account status")

    def memberships(self, user_id: UUID) -> tuple[Membership, ...]:
        return tuple(m for m in self.store.members.all() if m.user_id == user_id and m.enabled)

    def session(self, cookie: str) -> tuple[Session, LocalUser]:
        with self.store.db.lock:
            session = (
                next(
                    (
                        s
                        for s in self.sessions.all()
                        if hmac.compare_digest(s.verifier_hash, digest(cookie))
                    ),
                    None,
                )
                if cookie
                else None
            )
            if session is None:
                raise WorkflowError(401, "Sign-in required")
            user = self.store.users.get(session.user_id)
            now = self.clock()
            if (
                session.revoked
                or session.recovery_epoch != self.store.epoch
                or now >= session.absolute_expires
                or now >= session.last_seen + IDLE
                or user is None
                or not user.enabled
                or user.epoch != session.user_epoch
            ):
                raise WorkflowError(401, "Session ended; sign in again")
            if session.membership_id is not None:
                member = self.store.members.get(session.membership_id)
                if (
                    member is None
                    or not member.enabled
                    or member.user_id != user.id
                    or member.version != session.membership_version
                ):
                    raise WorkflowError(401, "Access changed; sign in again")
            return session, user

    def revalidate(self, cookie: str) -> None:
        self.session(cookie)

    def principal(self, cookie: str) -> Principal:
        session, user = self.session(cookie)
        member = self.store.members.get(session.membership_id) if session.membership_id else None
        if member is None:
            raise WorkflowError(403, "Access pending; an explicit workspace membership is required")
        actor = Principal(
            subject_id=user.id,
            tenant_id=member.tenant_id,
            workspace_id=member.workspace_id,
            role=member.role,
            auth=AuthBinding(
                session_id=session.id,
                membership_id=member.id,
                membership_version=member.version,
                user_epoch=user.epoch,
            ),
        )
        actor._guard = lambda: self.revalidate(cookie)
        return actor

    def view(self, cookie: str) -> SessionView:
        session, user = self.session(cookie)
        return SessionView(
            mode="local_authenticated",
            status="active" if session.membership_id else "pending",
            csrf=self.csrf(cookie),
            user_id=user.id,
            display_name=user.display_name,
            session_id=session.id,
            memberships=self.memberships(user.id),
            management=user.management,
            active_membership=self.store.members.get(session.membership_id)
            if session.membership_id
            else None,
            idle_expires=session.last_seen + IDLE,
            absolute_expires=session.absolute_expires,
        )

    def prelogin(self, cookie: str) -> tuple[str, SessionView]:
        with security_operation(), self.store.db.transaction():
            existing = next(
                (
                    p
                    for p in self.store.prelogins.all()
                    if cookie
                    and p.verifier_hash == digest(cookie)
                    and not p.consumed
                    and self.clock() < p.expires_at
                ),
                None,
            )
            if existing is None:
                if len(self.store.prelogins.all()) >= 10000:
                    raise WorkflowError(
                        503, "Fictional login capacity reached; offline maintenance required"
                    )
                cookie = secrets.token_urlsafe(32)
                self.store.prelogins.save(
                    PreLogin(
                        id=uuid4(),
                        version=1,
                        verifier_hash=digest(cookie),
                        expires_at=self.clock() + RECENT,
                    )
                )
            return cookie, SessionView(
                mode="local_authenticated", status="anonymous", csrf=self.csrf(cookie)
            )

    def check_prelogin(self, cookie: str) -> None:
        if not any(
            p.verifier_hash == digest(cookie) and not p.consumed and self.clock() < p.expires_at
            for p in self.store.prelogins.all()
        ):
            raise WorkflowError(401, "Login expired; reload account status")

    def login(self, subject: str, authenticated_at: datetime | None = None) -> str:
        # Called only after strict OIDC verification, inside callback transaction.
        user = next(
            (
                u
                for u in self.store.users.all()
                if u.issuer == self.config.issuer and u.subject == subject and u.enabled
            ),
            None,
        )
        if user is None:
            raise WorkflowError(403, "This fictional identity is not provisioned")
        active = sorted(
            (s for s in self.sessions.all() if s.user_id == user.id and not s.revoked),
            key=lambda s: s.issued_at,
        )
        for old in active[:-4]:
            self.revoke(old, actor=None, reason="System session-limit eviction")
        members = self.memberships(user.id)
        member = members[0] if len(members) == 1 else None
        return self.issue(user, member, authenticated_at or self.clock())

    def issue(self, user: LocalUser, member: Membership | None, authenticated_at: datetime) -> str:
        # The session's authentication time must not be renewed by scope rotation.
        cookie = secrets.token_urlsafe(32)
        now = self.clock()
        session = Session(
            id=uuid4(),
            version=1,
            verifier_hash=digest(cookie),
            user_id=user.id,
            user_epoch=user.epoch,
            membership_id=member.id if member else None,
            membership_version=member.version if member else None,
            issued_at=now,
            authenticated_at=authenticated_at,
            last_seen=now,
            absolute_expires=min(now + ABSOLUTE, authenticated_at + ABSOLUTE),
            recovery_epoch=self.store.epoch,
        )
        self.sessions.save(session)
        self.event(session, "session_issued", session.id, 1, "OIDC verified; opaque local session")
        return cookie

    def revoke(self, session: Session, *, actor: Session | None, reason: str) -> None:
        if not session.revoked:
            self.sessions.save(
                session.model_copy(update={"revoked": True, "version": session.version + 1})
            )
            self.event(
                actor,
                "session_revoked",
                session.id,
                session.version + 1,
                reason,
                affected=session,
            )

    def logout(self, cookie: str, *, all_sessions: bool = False) -> None:
        with security_operation(), self.store.db.transaction():
            session, user = self.session(cookie)
            if all_sessions:
                self.recent(session)
                self.store.users.save(
                    user.model_copy(update={"epoch": user.epoch + 1, "version": user.version + 1})
                )
                for other in self.sessions.all():
                    if other.user_id == user.id:
                        self.revoke(other, actor=session, reason="Self-service logout-all")
            else:
                self.revoke(session, actor=session, reason="Self-service logout")

    def recent(self, session: Session) -> None:
        if self.clock() >= session.authenticated_at + RECENT:
            raise WorkflowError(403, "Recent sign-in required; sign in again within five minutes")

    def switch(self, cookie: str, member_id: UUID, expected: UUID) -> str:
        with security_operation(), self.store.db.transaction():
            session, user = self.session(cookie)
            if session.id != expected:
                raise WorkflowError(409, "Session changed; reload account status")
            member = next((m for m in self.memberships(user.id) if m.id == member_id), None)
            if member is None:
                raise WorkflowError(403, "Workspace unavailable")
            self.revoke(session, actor=session, reason="Self-service workspace rotation")
            return self.issue(user, member, session.authenticated_at)

    def touch(self, cookie: str) -> None:
        with security_operation(), self.store.db.transaction():
            session, _ = self.session(cookie)
            # Bound write amplification; activity never extends absolute expiry.
            if self.clock() >= session.last_seen + timedelta(minutes=1):
                self.sessions.save(
                    session.model_copy(
                        update={"last_seen": self.clock(), "version": session.version + 1}
                    )
                )

    def manager(self, cookie: str) -> tuple[Session, LocalUser]:
        session, user = self.session(cookie)
        self.recent(session)
        if not user.management:
            raise WorkflowError(403, "Explicit identity-management capability required")
        return session, user

    def management(self, cookie: str) -> ManagementView:
        with security_operation(), self.store.db.transaction():
            self.manager(cookie)
            return ManagementView(
                users=self.store.users.all(),
                memberships=self.store.members.all(),
                events=self.store.events.all(),
            )

    def change_membership(self, cookie: str, data: MembershipChange) -> Membership:
        with security_operation(), self.store.db.transaction():
            session, manager = self.manager(cookie)
            if data.user_id == manager.id:
                raise WorkflowError(403, "Self membership changes require another explicit manager")
            user = self.store.users.get(data.user_id)
            allowed = {
                (m.tenant_id, m.workspace_id)
                for f in self.config.fixture_identities
                for m in f.memberships
            }
            if user is None or (data.tenant_id, data.workspace_id) not in allowed:
                raise WorkflowError(404, "Management target unavailable")
            old = next(
                (
                    m
                    for m in self.store.members.all()
                    if m.user_id == user.id
                    and m.tenant_id == data.tenant_id
                    and m.workspace_id == data.workspace_id
                ),
                None,
            )
            if data.expected_version != (old.version if old else 0):
                raise WorkflowError(409, "Membership changed; reload before saving")
            member = Membership(
                id=old.id if old else uuid4(),
                version=data.expected_version + 1,
                user_id=user.id,
                tenant_id=data.tenant_id,
                workspace_id=data.workspace_id,
                role=data.role,
                enabled=data.enabled,
                reason=data.reason,
                changed_at=self.clock(),
            )
            self.store.members.save(member)
            self.store.users.save(
                user.model_copy(update={"epoch": user.epoch + 1, "version": user.version + 1})
            )
            for old_session in self.sessions.all():
                if old_session.user_id == user.id:
                    self.revoke(old_session, actor=session, reason=data.reason)
            self.event(session, "membership_changed", member.id, member.version, data.reason)
            return member

    def change_user(self, cookie: str, data: UserChange) -> LocalUser:
        with security_operation(), self.store.db.transaction():
            session, actor = self.manager(cookie)
            user = self.store.users.get(data.user_id)
            if user is None:
                raise WorkflowError(404, "Management target unavailable")
            if user.id == actor.id or (
                user.management
                and not data.enabled
                and len([u for u in self.store.users.all() if u.management and u.enabled]) <= 1
            ):
                raise WorkflowError(403, "Cannot disable self or the last explicit manager")
            if user.version != data.expected_version:
                raise WorkflowError(409, "Account changed; reload before saving")
            updated = user.model_copy(
                update={
                    "enabled": data.enabled,
                    "version": user.version + 1,
                    "epoch": user.epoch + 1,
                }
            )
            self.store.users.save(updated)
            for old in self.sessions.all():
                if old.user_id == user.id:
                    self.revoke(old, actor=session, reason=data.reason)
            self.event(session, "account_status_changed", user.id, updated.version, data.reason)
            return updated

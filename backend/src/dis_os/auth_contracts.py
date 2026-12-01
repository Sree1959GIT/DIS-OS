"""Typed local fictional identity/session boundary; never provider credentials."""

from collections.abc import Callable
from contextlib import AbstractContextManager
from datetime import datetime
from typing import Literal, Protocol
from uuid import UUID

from pydantic import AwareDatetime, Field

from dis_os.contracts import Contract, NonEmpty, Principal, Role

SESSION_COOKIE = "__Host-dis_os_session"
LOGIN_COOKIE = "__Host-dis_os_login"


class Membership(Contract):
    id: UUID
    version: int = Field(ge=1)
    user_id: UUID
    tenant_id: UUID
    workspace_id: UUID
    role: Role
    enabled: bool = True
    reason: NonEmpty
    changed_at: AwareDatetime


class LocalUser(Contract):
    id: UUID
    version: int = Field(ge=1)
    issuer: str
    subject: NonEmpty
    display_name: NonEmpty
    enabled: bool = True
    epoch: int = Field(ge=1)
    management: bool = False


class Session(Contract):
    id: UUID
    version: int = Field(ge=1)
    verifier_hash: str
    user_id: UUID
    user_epoch: int
    membership_id: UUID | None
    membership_version: int | None
    issued_at: AwareDatetime
    authenticated_at: AwareDatetime
    last_seen: AwareDatetime
    absolute_expires: AwareDatetime
    recovery_epoch: str
    revoked: bool = False


class LoginTransaction(Contract):
    id: UUID
    version: int = Field(ge=1)
    state_hash: str
    browser_hash: str
    nonce: str
    encrypted_verifier: str
    issued_at: AwareDatetime
    expires_at: AwareDatetime
    consumed: bool = False


class PreLogin(Contract):
    id: UUID
    version: int = Field(ge=1)
    verifier_hash: str
    expires_at: AwareDatetime
    consumed: bool = False


class SecurityEvent(Contract):
    id: UUID
    version: Literal[1] = 1
    actor_id: UUID | None
    session_id: UUID | None = None
    affected_user_id: UUID | None = None
    affected_session_id: UUID | None = None
    action: str
    target_id: UUID | None = None
    target_version: int | None = None
    occurred_at: AwareDatetime
    reason: NonEmpty


class SessionView(Contract):
    mode: Literal["local_demo", "local_authenticated"]
    status: Literal["anonymous", "pending", "active"]
    csrf: str | None = None
    user_id: UUID | None = None
    display_name: str | None = None
    session_id: UUID | None = None
    memberships: tuple[Membership, ...] = ()
    active_membership: Membership | None = None
    management: bool = False
    idle_expires: AwareDatetime | None = None
    absolute_expires: AwareDatetime | None = None
    recovery: str = (
        "Local fictional issuer only; no password/MFA/account recovery service configured."
    )


class WorkspaceSelection(Contract):
    membership_id: UUID
    expected_session_id: UUID


class MembershipChange(Contract):
    user_id: UUID
    tenant_id: UUID
    workspace_id: UUID
    expected_version: int = Field(ge=0)
    role: Role
    enabled: bool
    reason: NonEmpty


class UserChange(Contract):
    user_id: UUID
    expected_version: int = Field(ge=1)
    enabled: bool
    reason: NonEmpty


class ManagementView(Contract):
    users: tuple[LocalUser, ...]
    memberships: tuple[Membership, ...]
    events: tuple[SecurityEvent, ...]


class SessionAuthenticator(Protocol):
    def principal(self, cookie: str) -> Principal: ...
    def revalidate(self, cookie: str) -> None: ...


class SessionRepository(Protocol):
    def all(self) -> tuple[Session, ...]: ...
    def get(self, record_id: UUID) -> Session | None: ...
    def save(self, record: Session) -> None: ...


class SessionResolver(Protocol):
    def session(self, cookie: str) -> tuple[Session, LocalUser]: ...


class MembershipResolver(Protocol):
    def memberships(self, user_id: UUID) -> tuple[Membership, ...]: ...


class IdentityUnitOfWork(Protocol):
    def transaction(self) -> AbstractContextManager[None]: ...


type AuthClock = Callable[[], datetime]


class AccountAction(Contract):
    """An explicit empty action; identity/provider fields are never accepted."""

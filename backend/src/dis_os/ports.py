"""Tenant-scoped ports; concrete adapters cannot be selected by a client."""

from contextlib import AbstractContextManager
from typing import Protocol
from uuid import UUID

from dis_os.contracts import AuditEvent, ContextRecord, Principal


class IdentityProvider(Protocol):
    def authenticate(self, token: str) -> Principal | None: ...


class ContextRegistry(Protocol):
    def visible(self, principal: Principal) -> tuple[ContextRecord, ...]: ...

    def get_visible(self, principal: Principal, record_id: UUID) -> ContextRecord | None: ...


class AuditStore(Protocol):
    def transaction(self) -> AbstractContextManager[None]: ...

    def append(self, event: AuditEvent) -> None: ...

    def read(self, principal: Principal) -> tuple[AuditEvent, ...]: ...

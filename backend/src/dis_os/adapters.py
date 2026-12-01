"""Process-local fake adapters. No durable or production authentication claims."""

from collections.abc import Iterator, Mapping
from contextlib import contextmanager
from threading import RLock
from uuid import UUID

from dis_os.contracts import AuditEvent, ContextRecord, Principal
from dis_os.policy import can_audit, can_read


class DemoIdentity:
    def __init__(self, sessions: Mapping[str, Principal]) -> None:
        self._sessions = dict(sessions)

    def authenticate(self, token: str) -> Principal | None:
        return self._sessions.get(token)


class RejectBearerIdentity:
    """Authenticated composition has no public-token identity adapter/fallback."""

    def authenticate(self, token: str) -> None:
        return None


class InMemoryRegistry:
    def __init__(self, records: tuple[ContextRecord, ...]) -> None:
        self._records = {record.id: record for record in records}

    def visible(self, principal: Principal) -> tuple[ContextRecord, ...]:
        return tuple(record for record in self._records.values() if can_read(principal, record))

    def get_visible(self, principal: Principal, record_id: UUID) -> ContextRecord | None:
        record = self._records.get(record_id)
        return record if record is not None and can_read(principal, record) else None


class InMemoryAudit:
    def __init__(self, events: tuple[AuditEvent, ...] = ()) -> None:
        self._events = list(events)
        self._lock = RLock()

    @contextmanager
    def transaction(self) -> Iterator[None]:
        with self._lock:
            yield

    def append(self, event: AuditEvent) -> None:
        with self._lock:
            if any(existing.id == event.id for existing in self._events):
                raise ValueError("Audit event IDs are immutable and unique")
            self._events.append(event)

    def read(self, principal: Principal) -> tuple[AuditEvent, ...]:
        if not can_audit(principal):
            raise PermissionError("Audit access denied")
        with self._lock:
            return tuple(
                event
                for event in self._events
                if event.tenant_id == principal.tenant_id
                and event.workspace_id == principal.workspace_id
            )

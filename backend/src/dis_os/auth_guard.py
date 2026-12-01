"""Request/task authorization ownership, rechecked by the shared unit of work."""

from collections.abc import Iterator
from contextlib import contextmanager
from contextvars import ContextVar

from dis_os.contracts import Principal

current_actor: ContextVar[Principal | None] = ContextVar("authenticated_actor", default=None)


def check_current() -> None:
    actor = current_actor.get()
    if actor is not None:
        actor.ensure_current()


@contextmanager
def security_operation() -> Iterator[None]:
    # Logout/revocation intentionally invalidates its own authority. These operations
    # perform their own explicit checks inside the SAME database transaction.
    token = current_actor.set(None)
    try:
        yield
    finally:
        current_actor.reset(token)

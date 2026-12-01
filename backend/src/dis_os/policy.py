"""Authorization and authority eligibility are separate, fail-closed decisions."""

from datetime import datetime

from dis_os.contracts import Authority, ContextRecord, Lifecycle, Principal, Role, SourceKind

POLICY_VERSION = "business-1.0"


def can_read(principal: Principal, record: ContextRecord) -> bool:
    principal.ensure_current()
    return (
        principal.tenant_id == record.tenant_id
        and principal.workspace_id == record.workspace_id
        and principal.role in record.allowed_roles
    )


def can_audit(principal: Principal) -> bool:
    principal.ensure_current()
    return principal.role in (Role.AUDITOR, Role.STEWARD)


def supports_authoritative_claim(principal: Principal, record: ContextRecord, at: datetime) -> bool:
    return (
        can_read(principal, record)
        and record.source.kind != SourceKind.SYNTHETIC
        and record.consent.basis != "synthetic_demo"
        and not record.source.reference.strip()
        .casefold()
        .startswith(("synthetic:", "demo:", "fixture:"))
        and record.evidence_strength in ("documented", "corroborated")
        and record.lifecycle == Lifecycle.CANONICAL
        and record.authority == Authority.AUTHORITATIVE
        and record.approval is not None
        and record.approval.approved_at <= at
        and record.freshness.current(at)
    )

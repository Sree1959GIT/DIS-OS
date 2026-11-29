"""Synthetic fixtures only; separate tenants make isolation testable."""

from datetime import datetime, timedelta
from uuid import UUID

from dis_os.adapters import DemoIdentity, InMemoryAudit, InMemoryRegistry
from dis_os.contracts import (
    AccessClass,
    Approval,
    AuditEvent,
    Authority,
    Consent,
    ContextDomain,
    ContextRecord,
    Freshness,
    Lifecycle,
    Principal,
    Role,
    Source,
    SourceKind,
)

DEMO_TENANT = UUID(int=1)
DEMO_WORKSPACE = UUID(int=10)
OTHER_TENANT = UUID(int=2)
OTHER_WORKSPACE = UUID(int=20)
OWNER = UUID(int=102)


def seed_adapters(at: datetime) -> tuple[DemoIdentity, InMemoryRegistry, InMemoryAudit]:
    sessions = {
        f"demo-{role.value}": Principal(
            subject_id=UUID(int=100 + index),
            tenant_id=DEMO_TENANT,
            workspace_id=DEMO_WORKSPACE,
            role=role,
        )
        for index, role in enumerate(Role)
    }
    sessions["demo-other-tenant"] = Principal(
        subject_id=UUID(int=200),
        tenant_id=OTHER_TENANT,
        workspace_id=OTHER_WORKSPACE,
        role=Role.VIEWER,
    )
    records: list[ContextRecord] = []
    events: list[AuditEvent] = []
    for index, (title, domain, state, tenant, workspace, restricted) in enumerate(
        (
            (
                "Demo workspace brief",
                ContextDomain.CASE_CONTEXT,
                Lifecycle.CANONICAL,
                DEMO_TENANT,
                DEMO_WORKSPACE,
                False,
            ),
            (
                "Sample evidence awaiting review",
                ContextDomain.CANONICAL_EVIDENCE,
                Lifecycle.DRAFT,
                DEMO_TENANT,
                DEMO_WORKSPACE,
                False,
            ),
            (
                "Outdated sample source",
                ContextDomain.CANONICAL_EVIDENCE,
                Lifecycle.EXPIRED,
                DEMO_TENANT,
                DEMO_WORKSPACE,
                False,
            ),
            (
                "Sample restricted concern",
                ContextDomain.RISK_DISSENT,
                Lifecycle.VALIDATED,
                DEMO_TENANT,
                DEMO_WORKSPACE,
                True,
            ),
            (
                "Second tenant brief",
                ContextDomain.CASE_CONTEXT,
                Lifecycle.DRAFT,
                OTHER_TENANT,
                OTHER_WORKSPACE,
                False,
            ),
        ),
        start=1,
    ):
        canonical = state == Lifecycle.CANONICAL
        expired = state == Lifecycle.EXPIRED
        event = AuditEvent(
            id=UUID(int=1000 + index),
            tenant_id=tenant,
            workspace_id=workspace,
            actor_id=OWNER,
            occurred_at=at,
            action="demo_seeded",
            resource_id=UUID(int=index),
            resource_version=1,
            outcome="allowed",
        )
        events.append(event)
        records.append(
            ContextRecord(
                id=UUID(int=index),
                tenant_id=tenant,
                workspace_id=workspace,
                domain=domain,
                title=title,
                source=Source(
                    reference=f"synthetic:seed/{index}",
                    kind=SourceKind.SYNTHETIC,
                    title="Synthetic Sprint 0 sample",
                ),
                access_class=AccessClass.RESTRICTED if restricted else AccessClass.INTERNAL,
                allowed_roles=tuple(role for role in Role if not restricted or role != Role.VIEWER),
                lifecycle=state,
                authority=Authority.REVIEWED if canonical else Authority.UNVERIFIED,
                owner_id=OWNER,
                owner_name="Demo evidence steward",
                freshness=Freshness(
                    created_at=at - timedelta(days=30),
                    effective_at=at - timedelta(days=20),
                    review_at=at + timedelta(days=-2 if expired else 7),
                    expires_at=at + timedelta(days=-1 if expired else 14),
                ),
                evidence_strength="illustrative",
                version=1,
                audit_event_ids=(event.id,),
                consent=Consent(purpose="Local synthetic demonstration", basis="synthetic_demo"),
                retention_basis="Local fictional demonstration; storage-mode retention",
                approval=Approval(
                    approved_by=OWNER,
                    approved_at=at - timedelta(days=20),
                    policy_version="business-1.0",
                )
                if canonical
                else None,
            )
        )
    return DemoIdentity(sessions), InMemoryRegistry(tuple(records)), InMemoryAudit(tuple(events))

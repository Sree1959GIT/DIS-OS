from datetime import timedelta
from uuid import UUID

import pytest
from pydantic import ValidationError

from dis_os.api import Services
from dis_os.contracts import (
    Authority,
    CalculationLineage,
    ContextRecord,
    Freshness,
    Lifecycle,
    SourceKind,
)
from dis_os.policy import supports_authoritative_claim
from tests.conftest import NOW


def sample(services: Services) -> ContextRecord:
    principal = services.identity.authenticate("demo-steward")
    assert principal is not None
    return services.registry.visible(principal)[0]


def test_only_authorized_current_canonical_evidence_is_eligible(services: Services) -> None:
    principal = services.identity.authenticate("demo-viewer")
    other = services.identity.authenticate("demo-other-tenant")
    assert principal is not None and other is not None
    record = sample(services)
    assert supports_authoritative_claim(principal, record, NOW)
    assert supports_authoritative_claim(principal, record, record.freshness.effective_at)
    assert not supports_authoritative_claim(other, record, NOW)
    assert not supports_authoritative_claim(principal, record, record.freshness.review_at)
    assert not supports_authoritative_claim(principal, record, record.freshness.expires_at)
    assert not supports_authoritative_claim(
        principal, record, record.freshness.effective_at - timedelta(seconds=1)
    )
    assert not supports_authoritative_claim(principal, record, NOW + timedelta(days=50))
    for item in services.registry.visible(principal)[1:]:
        assert not supports_authoritative_claim(principal, item, NOW)


def test_future_approval_does_not_authorize_a_claim(services: Services) -> None:
    principal = services.identity.authenticate("demo-viewer")
    assert principal is not None
    payload = sample(services).model_dump()
    payload["approval"]["approved_at"] = NOW + timedelta(days=1)
    record = ContextRecord.model_validate(payload)
    assert not supports_authoritative_claim(principal, record, NOW)


@pytest.mark.parametrize(
    "state",
    [
        Lifecycle.DRAFT,
        Lifecycle.EXTRACTED,
        Lifecycle.VALIDATED,
        Lifecycle.EXPIRED,
        Lifecycle.RETIRED,
    ],
)
def test_noncanonical_cannot_be_authoritative(services: Services, state: Lifecycle) -> None:
    payload = sample(services).model_dump() | {"lifecycle": state}
    with pytest.raises(ValidationError, match="canonical"):
        ContextRecord.model_validate(payload)


@pytest.mark.parametrize("kind", list(SourceKind))
def test_no_source_can_self_promote_without_human_approval(
    services: Services, kind: SourceKind
) -> None:
    payload = sample(services).model_dump()
    payload["source"]["kind"] = kind
    payload["approval"] = None
    with pytest.raises(ValidationError, match="approval"):
        ContextRecord.model_validate(payload)


def test_canonical_reviewed_is_not_authoritative(services: Services) -> None:
    principal = services.identity.authenticate("demo-viewer")
    assert principal is not None
    record = ContextRecord.model_validate(
        sample(services).model_dump() | {"authority": Authority.REVIEWED}
    )
    assert not supports_authoritative_claim(principal, record, NOW)


def test_dates_must_be_aware_and_ordered(services: Services) -> None:
    payload = sample(services).freshness.model_dump() | {"review_at": NOW + timedelta(days=100)}
    with pytest.raises(ValidationError, match="order"):
        Freshness.model_validate(payload)
    with pytest.raises(ValidationError, match="timezone"):
        Freshness.model_validate(payload | {"created_at": NOW.replace(tzinfo=None)})


def test_audit_is_append_only_and_snapshots_cannot_change(services: Services) -> None:
    principal = services.identity.authenticate("demo-auditor")
    assert principal is not None
    snapshot = services.audit.read(principal)
    event = snapshot[0]
    with pytest.raises(ValueError, match="unique"):
        services.audit.append(event)
    assert services.audit.read(principal) == snapshot
    field_name = "outcome"
    with pytest.raises(ValidationError):
        setattr(event, field_name, "denied")


def test_calculation_contract_requires_complete_finite_lineage() -> None:
    payload = dict(
        tenant_id=UUID(int=1),
        workspace_id=UUID(int=10),
        id=UUID(int=42),
        input_record_ids=(UUID(int=1),),
        input_versions=(1,),
        units="INR",
        formula="input * 2",
        model_version="illustrative-1",
        calculated_at=NOW,
        seed=None,
        output=2.0,
    )
    assert CalculationLineage.model_validate(payload).units == "INR"
    for override in (
        {"input_versions": ()},
        {"input_versions": (0,)},
        {"seed": "invalid"},
        {"formula": ""},
        {"output": float("nan")},
        {"input_record_ids": ()},
    ):
        with pytest.raises(ValidationError):
            CalculationLineage.model_validate(payload | override)

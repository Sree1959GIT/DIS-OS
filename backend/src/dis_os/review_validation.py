"""Deterministic structural validation and disclosed risk deltas; no judgments invented."""

import hashlib
import json
import unicodedata
from collections.abc import Iterable
from decimal import ROUND_HALF_EVEN, Decimal, localcontext
from typing import Literal

from dis_os.decision_contracts import ComparisonRecord, MitigationCost, OptionAssessment
from dis_os.review_contracts import RiskDelta, RoadmapData


def decimal_sum(values: Iterable[Decimal], initial: Decimal = Decimal(0)) -> Decimal:
    with localcontext() as arithmetic:
        arithmetic.prec, arithmetic.rounding = 40, ROUND_HALF_EVEN
        return sum(values, initial)


def risk_hash(data: RoadmapData, baseline: OptionAssessment, comparison: ComparisonRecord) -> str:
    value = {
        "plan": data.model_dump(mode="json"),
        "baseline": baseline.model_dump(mode="json"),
        "comparison": str(comparison.id),
        "uncertainty": comparison.data.uncertainty,
    }
    return hashlib.sha256(
        json.dumps(value, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()


def risk_delta(
    data: RoadmapData, baseline: OptionAssessment, comparison: ComparisonRecord
) -> tuple[RiskDelta, ...]:
    fields = (
        "feasibility",
        "feasibility_reason",
        "resources",
        "dependencies",
        "qualitative_risks",
        "mitigation",
        "mitigation_cost",
        "residual_risks",
        "timing",
        "uncertainty",
        "added_risks",
        "removed_risks",
    )
    before = {**baseline.model_dump(mode="json"), "uncertainty": comparison.data.uncertainty}
    after = data.risk.model_dump(mode="json")

    def text(value: object) -> str | None:
        return (
            value
            if isinstance(value, str)
            else json.dumps(value, sort_keys=True)
            if value is not None
            else None
        )

    rows = []

    def cost_text(cost: MitigationCost | None) -> str | None:
        if cost is None:
            return None
        if cost.context is not None and cost.value is not None:
            return (
                f"User estimate {cost.value} {cost.context.currency}, "
                f"{cost.context.horizon_months} months; {cost.explanation}"
            )
        return "Not estimable: " + cost.explanation

    for field in fields:
        a, b = text(before.get(field)), text(after.get(field))
        if field == "mitigation_cost":
            a, b = cost_text(baseline.mitigation_cost), cost_text(data.risk.mitigation_cost)
        change: Literal["unknown", "added", "unchanged", "changed"] = (
            "unknown"
            if b is None or b == "unknown"
            else "added"
            if a is None
            else "unchanged"
            if a == b
            else "changed"
        )
        rows.append(RiskDelta(field=field, before=a, after=b, change=change))
    return tuple(rows)


def missing_plan(data: RoadmapData) -> tuple[str, ...]:
    def unresolved(value: object) -> bool:
        # Whole-field placeholders are honest draft unknowns, never approval data.
        # Narrative uncertainty remains valid; this is not semantic verification.
        return (
            value is None
            or isinstance(value, str)
            and " ".join(unicodedata.normalize("NFKC", value).casefold().split())
            in {"unknown", "tbd", "tbc", "n/a", "unassigned", "not known", "not estimable", "?"}
        )

    missing = []
    if not data.resources:
        missing.append("Declare available plan resources (explicit zero quantities are allowed)")
    if not data.milestones:
        missing.append("Add at least one SMART milestone")
    for field, value in data.risk.model_dump().items():
        if field == "label":
            continue
        if unresolved(value) or value == "infeasible":
            missing.append(f"Risk reassessment: {field} is unresolved")
    if data.risk.mitigation_cost and data.risk.mitigation_cost.status != "user_estimate":
        missing.append("Resolve overall mitigation cost before approval")
    for resource in data.resources:
        if resource.quantity is None:
            missing.append(f"Available resource {resource.name}: quantity is unknown")
        required = [
            r.quantity for m in data.milestones for r in m.resources if r.name == resource.name
        ]
        if any(value is None for value in required):
            missing.append(f"Resource {resource.name}: milestone quantity is unknown")
        if resource.quantity is not None and all(value is not None for value in required):
            if decimal_sum(
                (Decimal(value) for value in required if value is not None), Decimal(0)
            ) > Decimal(resource.quantity):
                missing.append(
                    f"Resource {resource.name}: total requirements exceed declared capacity"
                )
    cost_contexts = []
    if data.risk.mitigation_cost and data.risk.mitigation_cost.context:
        cost_contexts.append(data.risk.mitigation_cost.context)
    for m in data.milestones:
        required_fields = (
            "owner",
            "deliverable",
            "feasibility_reason",
            "relevance",
            "start_at",
            "deadline",
            "timezone",
            "stage_risks",
            "mitigation",
            "residual_risks",
            "warning_indicators",
            "proceed_when",
            "hold_when",
            "revise_when",
            "stop_when",
        )
        missing.extend(
            f"Milestone {m.key}: {field} is missing"
            for field in required_fields
            if unresolved(getattr(m, field))
        )
        if m.feasibility in ("unknown", "infeasible"):
            missing.append(f"Milestone {m.key}: feasibility is unresolved")
        for field in ("metric", "method", "threshold", "unit"):
            if unresolved(getattr(m.acceptance, field)):
                missing.append(f"Milestone {m.key}: acceptance {field} is missing")
        if not m.resources:
            missing.append(f"Milestone {m.key}: declare required resources")
        if m.mitigation_cost is None or m.mitigation_cost.status != "user_estimate":
            missing.append(f"Milestone {m.key}: mitigation cost is unresolved")
        elif m.mitigation_cost.context:
            cost_contexts.append(m.mitigation_cost.context)
    if cost_contexts and any(c != cost_contexts[0] for c in cost_contexts):
        missing.append("Mitigation costs have incompatible currencies or horizons")
    overall = data.risk.mitigation_cost
    if overall and overall.value is not None and overall.context is not None:
        stage_costs = [m.mitigation_cost for m in data.milestones]
        if all(c and c.value is not None and c.context == overall.context for c in stage_costs):
            total = decimal_sum(
                (Decimal(c.value) for c in stage_costs if c and c.value is not None), Decimal(0)
            )
            if total > Decimal(overall.value):
                missing.append("Milestone mitigation costs exceed the declared overall cost")
        if Decimal(overall.value) > 0:
            funding = [
                r
                for r in data.resources
                if r.unit == "currency"
                and (r.currency, r.horizon_months)
                == (overall.context.currency, overall.context.horizon_months)
            ]
            if (
                not funding
                or all(r.quantity is not None for r in funding)
                and decimal_sum(
                    (Decimal(r.quantity) for r in funding if r.quantity is not None), Decimal(0)
                )
                < Decimal(overall.value)
            ):
                missing.append("Declare sufficient compatible funding for mitigation costs")
    for r in data.resources:
        if (
            r.unit == "currency"
            and cost_contexts
            and (r.currency, r.horizon_months)
            != (cost_contexts[0].currency, cost_contexts[0].horizon_months)
        ):
            missing.append("Currency resources and mitigation costs have incompatible dimensions")
    return tuple(missing)

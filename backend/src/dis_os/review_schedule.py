"""Deterministic routing and conservative work validation, never provider estimates."""

import json
from uuid import UUID

from dis_os.contracts import ContextDomain
from dis_os.council_context import calculation_context, require_domains
from dis_os.council_contracts import (
    AdaptiveReview,
    AssumptionContext,
    CaseContext,
    CouncilSnapshot,
    ReviewSchedule,
    RoundFeedback,
    RunLimits,
    ScheduledPhase,
    Specialist,
    SpecialistInput,
    SpecialistOutput,
    TeamMember,
)
from dis_os.specialists import ADAPTIVE_REGISTRY, DEFINITIONS, validate_members


def schedule_review(
    adaptive: AdaptiveReview,
    members: tuple[TeamMember, ...],
    limits: RunLimits,
    snapshot: CouncilSnapshot,
) -> ReviewSchedule:
    validate_members(members, "1.1", adaptive)
    if adaptive.limits != limits:
        raise ValueError("Review limits and team limits must match exactly")
    phases: list[ScheduledPhase] = []
    risk = next(m for m in members if m.specialist == Specialist.RISK)
    verifier = next(m for m in members if m.specialist == Specialist.VERIFIER)
    advisor = next(m for m in members if m.specialist == Specialist.ADVISOR)
    preparation = [
        m
        for m in members
        if m.specialist not in (Specialist.RISK, Specialist.VERIFIER, Specialist.ADVISOR)
    ]
    groups = (
        [[risk]]
        + [
            preparation[i : i + limits.concurrency]
            for i in range(0, len(preparation), limits.concurrency)
        ]
        + [[verifier], [advisor]]
    )
    ms = (
        sum(max(m.limits.timeout_ms * (m.limits.retries + 1) for m in group) for group in groups)
        * adaptive.rounds
    )
    units = sum(m.limits.token_units * (m.limits.retries + 1) for m in members) * adaptive.rounds
    cost = sum(m.limits.cost_microusd * (m.limits.retries + 1) for m in members) * adaptive.rounds
    attempts = sum(m.limits.retries + 1 for m in members) * adaptive.rounds
    maximum_events = 2 * attempts + 4 * adaptive.rounds + 2
    if maximum_events > 128:
        raise ValueError("Infeasible schedule: maximum events exceed the existing 128-event bound")
    if units > limits.token_units or cost > limits.cost_microusd or ms > limits.duration_ms:
        raise ValueError(
            f"Infeasible schedule: needs {units} simulated units, {cost} "
            f"simulated micro USD and {ms} ms of scheduled timeout allowances. "
            f"Explicitly amend limits, roles or rounds; coverage was not "
            f"reduced."
        )
    for m in members:
        if m.limits.cost_microusd < m.limits.token_units:
            raise ValueError("Simulated cost allowance cannot cover the attempt units")
        domains = DEFINITIONS[m.specialist].domains
        context = {
            "case": CaseContext.model_validate(snapshot.case.model_dump()).model_dump(mode="json")
            if ContextDomain.CASE_CONTEXT in domains
            else None,
            "evidence": [e.model_dump(mode="json") for e in snapshot.evidence]
            if ContextDomain.CANONICAL_EVIDENCE in domains
            else [],
            "calculations": [
                calculation_context(c).model_dump(mode="json") for c in snapshot.calculations
            ]
            if ContextDomain.QUANTITATIVE_LINEAGE in domains
            else [],
            "assumptions": [
                AssumptionContext.model_validate(c.model_dump()).model_dump(mode="json")
                for c in snapshot.user_assumptions
            ]
            if ContextDomain.CASE_CONTEXT in domains
            else [],
        }
        predecessors = [
            p for p in members if p.specialist not in (Specialist.VERIFIER, Specialist.ADVISOR)
        ]
        if m.specialist == Specialist.ADVISOR:
            predecessors.append(verifier)
        request = SpecialistInput(
            provider_contract_version="1.2",
            run_id=UUID(int=0),
            member=m,
            attempt=1,
            case=CaseContext.model_validate(context["case"])
            if context["case"] is not None
            else None,
            evidence=snapshot.evidence if ContextDomain.CANONICAL_EVIDENCE in domains else (),
            calculations=tuple(calculation_context(c) for c in snapshot.calculations)
            if ContextDomain.QUANTITATIVE_LINEAGE in domains
            else (),
            user_assumptions=tuple(
                AssumptionContext.model_validate(c.model_dump()) for c in snapshot.user_assumptions
            )
            if ContextDomain.CASE_CONTEXT in domains
            else (),
            peer_outputs=tuple(
                SpecialistOutput(specialist=p.specialist, registry_version="1.1")
                for p in predecessors
            )
            if m.specialist in (Specialist.VERIFIER, Specialist.ADVISOR)
            else (),
            prior_round_feedback=tuple(
                RoundFeedback(
                    round_number=1, specialist=p.specialist, uncertainties=(), counterarguments=()
                )
                for p in members
                if p.specialist != Specialist.ADVISOR
            )
            if m.specialist == Specialist.RISK and adaptive.rounds > 1
            else (),
        )
        require_domains(request.model_dump(mode="json"), domains)
        minimum = (
            len(
                json.dumps(
                    request.model_dump(mode="json"), ensure_ascii=False, sort_keys=True
                ).encode()
            )
            + 3
        ) // 4
        if minimum >= m.limits.token_units:
            raise ValueError(
                f"Infeasible context for {m.specialist}: input alone needs at least "
                f"{minimum} simulated units. Increase that explicit attempt "
                f"allowance or select less context."
            )
    for n in range(1, adaptive.rounds + 1):
        for index, group in enumerate(groups):
            phase = (
                "initial_risk"
                if index == 0
                else "verifier"
                if group == [verifier]
                else "advisor"
                if group == [advisor]
                else "preparation"
            )
            phases.append(
                ScheduledPhase(
                    round_number=n, phase=phase, specialists=tuple(m.specialist for m in group)
                )
            )
    c = adaptive.characteristics
    suggested = (
        "deep"
        if c.impact == "high" or c.reversibility == "hard_to_reverse" or c.uncertainty == "high"
        else "quick"
        if c.impact == "low" and c.reversibility == "reversible" and c.uncertainty == "low"
        else "standard"
    )
    explanation = (
        (
            f"User selected {adaptive.depth} with {adaptive.rounds} actual "
            f"rounds; ceiling "
            f"{ {'quick': 1, 'standard': 2, 'deep': 3}[adaptive.depth] }."
        ),
        (
            f"Subject: {c.subject}. Impact: {c.impact} ({c.impact_reason}); "
            f"reversibility: {c.reversibility}; uncertainty: {c.uncertainty}."
        ),
        (
            f"Available selected context: {len(snapshot.evidence)} excerpts and "
            f"{len(snapshot.calculations)} calculations. Gaps are not filled "
            f"automatically."
        ),
        f"Preferences: {c.preferences}; emphasis: {c.review_emphasis}. "
        f"Constraints: {c.time_cost_constraints}.",
        (
            "High impact, hard-to-reverse choices or high uncertainty merit "
            "considering deeper review; this is a routing suggestion, never an "
            "automatic configuration change."
        ),
        (
            "Standard unknowns and Deep retain preparation coverage. Quick or "
            "explicitly low-impact/reversible/low-uncertainty Standard starts "
            "with business trade-offs; selected evidence, calculations and "
            "review emphasis add relevant roles. Overrides are explicit in saved membership."
        ),
        (
            f"Optional applicability: domain SME {c.domain_sme}; adversarial "
            f"{c.adversarial}; geopolitical {c.geopolitical}. Software roles are "
            f"not qualified professionals."
        ),
        (
            "Provider time and cost estimates are unknown. Scheduled timeout "
            "allowances and simulated reservations are limits, not predictions. "
            "Queue delays may cause a truthful timeout."
        ),
    )
    selected = {m.specialist for m in members}
    omissions = tuple(
        (
            f"{d.name}: omitted from this exact approved team; "
            f"applicability/coverage must be reviewed by the user."
        )
        for d in ADAPTIVE_REGISTRY.definitions
        if d.id not in selected
    )
    return ReviewSchedule(
        phases=tuple(phases),
        suggested_depth=suggested,
        maximum_attempts=attempts,
        maximum_events=maximum_events,
        maximum_simulated_units=units,
        maximum_simulated_cost_microusd=cost,
        scheduled_timeout_ms=ms,
        routing_explanation=explanation,
        omissions=omissions,
    )

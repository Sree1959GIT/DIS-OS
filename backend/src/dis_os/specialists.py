"""Versioned allow-list. No model, shell, network or promotion capability."""

from dis_os.contracts import ContextDomain as D
from dis_os.council_contracts import (
    CouncilRegistry,
    SpecialistDefinition,
    TeamMember,
    Tool,
)
from dis_os.council_contracts import (
    Specialist as S,
)

ASSUMPTION_TEXT = "Option feasibility remains an explicit assumption, not an established fact."
NOTES = {
    "evidence_gap": (
        "Selected material is context only until its pr"
        "ovenance and factual eligibility are verified."
    ),
    "calculation_gap": (
        "No selected calculation establishes a real-worl"
        "d outcome; inspect exact inputs and assumptions."
    ),
    "model_limits": (
        "A result is conditional on the supplied model and inputs; its applicability may fail."
    ),
    "shared_inputs": (
        "Roles share a simulator and inputs. Separate i"
        "nitial dissent is not statistical independence."
    ),
    "review_provenance": (
        "Review the exact source, owner, dates, permissions and version before relying on a claim."
    ),
    "test_assumptions": (
        "Test the stated assumptions and look for evidence that would contradict them."
    ),
    "compare_options": (
        "Compare the case options against the stated constraints before choosing a next step."
    ),
    "team_incomplete": (
        "Part of the approved team failed; this partial view is incomplete and needs human review."
    ),
}

REGISTRY = CouncilRegistry(
    definitions=(
        SpecialistDefinition(
            id=S.LIBRARIAN,
            name="Evidence Librarian",
            purpose="Inspect selected exact-version evidence and identify provenance gaps.",
            required=False,
            domains=(D.CASE_CONTEXT, D.CANONICAL_EVIDENCE),
            tools=(Tool.CASE, Tool.EVIDENCE),
            failure_policy="continue_partial",
        ),
        SpecialistDefinition(
            id=S.QUANTITATIVE,
            name="Quantitative Analyst",
            purpose="Reference selected immutable calculation metrics without inventing numbers.",
            required=False,
            domains=(D.CASE_CONTEXT, D.QUANTITATIVE_LINEAGE),
            tools=(Tool.CASE, Tool.CALCULATIONS),
            failure_policy="continue_partial",
        ),
        SpecialistDefinition(
            id=S.BUSINESS,
            name="Business Analyst",
            purpose="Review case assumptions and trade-offs without turning them into facts.",
            required=False,
            domains=(D.CASE_CONTEXT,),
            tools=(Tool.CASE,),
            failure_policy="continue_partial",
        ),
        SpecialistDefinition(
            id=S.RISK,
            name="Risk / Devil's Advocate",
            purpose="Form initial dissent before seeing any other specialist conclusions.",
            required=True,
            domains=(D.CASE_CONTEXT, D.CANONICAL_EVIDENCE, D.QUANTITATIVE_LINEAGE, D.RISK_DISSENT),
            tools=(Tool.CASE, Tool.EVIDENCE, Tool.CALCULATIONS),
            failure_policy="stop",
        ),
        SpecialistDefinition(
            id=S.PLANNER,
            name="Decision Planner",
            purpose="Propose human-controlled next steps, never execute them.",
            required=False,
            domains=(D.CASE_CONTEXT, D.RISK_DISSENT),
            tools=(Tool.CASE,),
            failure_policy="continue_partial",
        ),
        SpecialistDefinition(
            id=S.VERIFIER,
            name="Verifier",
            purpose="Review outputs; the server enforces factual and lineage verification.",
            required=True,
            domains=(D.CASE_CONTEXT, D.CANONICAL_EVIDENCE, D.QUANTITATIVE_LINEAGE, D.RISK_DISSENT),
            tools=(Tool.CASE, Tool.EVIDENCE, Tool.CALCULATIONS),
            failure_policy="stop",
        ),
        SpecialistDefinition(
            id=S.ADVISOR,
            name="Concise Advisor",
            purpose="Select verified items only; never add claims or authority.",
            required=True,
            domains=(D.RISK_DISSENT,),
            tools=(),
            failure_policy="stop",
        ),
    )
)
DEFINITIONS = {d.id: d for d in REGISTRY.definitions}


def proposed_members() -> tuple[TeamMember, ...]:
    return tuple(TeamMember(specialist=d.id, focus=d.purpose) for d in REGISTRY.definitions)


def validate_members(members: tuple[TeamMember, ...]) -> None:
    ids = {m.specialist for m in members}
    if len(ids) != len(members):
        raise ValueError("A specialist can appear only once")
    if not {d.id for d in REGISTRY.definitions if d.required} <= ids:
        raise ValueError("Risk, Verifier and Advisor are required safety roles")
    for member in members:
        caps = DEFINITIONS[member.specialist].limits
        if any(
            getattr(member.limits, field) > getattr(caps, field)
            for field in ("timeout_ms", "token_units", "cost_microusd", "retries")
        ):
            raise ValueError("Member limits cannot exceed the registered role's caps")

"""Deterministic server boundary, never a specialist's confidence vote.

Facts must be exact quotations of eligible selected excerpts. New free prose is
not semantically certified. Assumptions must be an approved constant or exact
user-labelled claim; numeric results must exactly match retained calculation
metrics. Other sections use finite server-owned text templates.
"""

from typing import Any

from pydantic import ValidationError

from dis_os.case_service import CaseService
from dis_os.contracts import Principal
from dis_os.council_contracts import (
    CouncilRun,
    CouncilSnapshot,
    ExecutionVerificationStatus,
    Specialist,
    SpecialistOutput,
    Tool,
    VerificationIssue,
    VerificationReport,
)
from dis_os.specialists import ASSUMPTION_TEXT, DEFINITIONS, NOTES


def verify_output(
    cases: CaseService,
    actor: Principal,
    snapshot: CouncilSnapshot,
    role: Specialist,
    raw: dict[str, Any],
    approved: tuple[SpecialistOutput, ...] | None = None,
    registry_version: str | None = None,
) -> tuple[SpecialistOutput | None, tuple[VerificationIssue, ...]]:
    issues: list[VerificationIssue] = []

    def reject(code: Any, message: str) -> None:
        issues.append(VerificationIssue(specialist=role, code=code, message=message))

    try:
        output = SpecialistOutput.model_validate(raw)
    except ValidationError:
        assumptions = raw.get("assumptions", [])
        code = (
            "unlabeled_assumption"
            if isinstance(assumptions, list)
            and any(
                isinstance(a, dict) and a.get("label") != "explicit_assumption" for a in assumptions
            )
            else "invalid_contract"
        )
        reject(code, "Provider output failed the strict, labelled data contract")
        return None, tuple(issues)
    if output.specialist != role:
        reject("invalid_contract", "A provider cannot impersonate another specialist")
    if registry_version is not None and output.registry_version != registry_version:
        reject("invalid_contract", "Output registry version differs from the approved team")
    tools = DEFINITIONS[role].tools
    if role != Specialist.ADVISOR:
        if output.claims and Tool.EVIDENCE not in tools:
            reject("invalid_contract", "This role cannot certify evidence-domain content")
        if output.calculations and Tool.CALCULATIONS not in tools:
            reject("invalid_contract", "This role cannot certify quantitative-domain content")
    ids = [
        i.id
        for section in (
            output.claims,
            output.assumptions,
            output.calculations,
            output.uncertainties,
            output.counterarguments,
            output.next_actions,
        )
        for i in section
    ]
    if len(set(ids)) != len(ids):
        reject("invalid_contract", "Output item identities must be unique")
    for claim in output.claims:
        if not claim.citations:
            reject("unsupported_claim", "A factual claim requires exact selected evidence")
        for ref in claim.citations:
            view = next(
                (
                    e
                    for e in snapshot.evidence
                    if e.excerpt.record.id == ref.record_id
                    and e.excerpt.record.version == ref.version
                ),
                None,
            )
            if view is None:
                reject("forged_citation", "Citation is not an exact selected excerpt version")
                continue
            # Checks current ACL/version/lifecycle/approval/freshness and captured source.
            current = cases.store.memory(actor, snapshot.case.id, ref.record_id, ref.version)
            source = cases.store.memory(
                actor,
                snapshot.case.id,
                view.captured_source.record.id,
                view.captured_source.record.version,
            )
            if current is None or source is None:
                reject("forged_citation", "Citation or captured source is not accessible")
            elif not cases.eligible(actor, current) or not cases.eligible(actor, source):
                reject(
                    "ineligible_evidence",
                    "Synthetic, raw, stale, unapproved or superseded evidence cannot support facts",
                )
            if claim.statement != view.excerpt.record.excerpt:
                reject(
                    "unsupported_claim",
                    "Only an exact eligible quotation is supported; no inferred entailment",
                )
    for assumption in output.assumptions:
        if assumption.user_claim is None:
            if assumption.text != ASSUMPTION_TEXT:
                reject(
                    "unlabeled_assumption",
                    "New prose is not a captured user assumption or approved assumption template",
                )
        else:
            ref = assumption.user_claim
            saved = next(
                (
                    c
                    for c in snapshot.user_assumptions
                    if c.id == ref.record_id and c.version == ref.version
                ),
                None,
            )
            if saved is None or saved.kind != "assumption" or saved.text != assumption.text:
                reject(
                    "unlabeled_assumption",
                    "Assumption must match an exact captured explicitly-labelled user record",
                )
    for number in output.calculations:
        calc_ref = number.calculation
        calc = next(
            (
                c
                for c in snapshot.calculations
                if calc_ref and c.id == calc_ref.record_id and c.version == calc_ref.version
            ),
            None,
        )
        if calc is None or not any(
            m.name == number.metric and m.value == number.value and m.unit == number.unit
            for m in calc.output.metrics
        ):
            reject(
                "unlineaged_number",
                "A numeric result must match an exact selected calculation metric and unit",
            )
    for section in (output.uncertainties, output.counterarguments, output.next_actions):
        if any(note.template not in NOTES for note in section):
            reject("invalid_contract", "Only server-owned explanation templates are allowed")
    if approved is not None:
        # Advisor can select/subset verified structured items, never invent or paraphrase them.
        for field in (
            "claims",
            "assumptions",
            "calculations",
            "uncertainties",
            "counterarguments",
            "next_actions",
        ):
            allowed = [item for peer in approved for item in getattr(peer, field)]
            if any(item not in allowed for item in getattr(output, field)):
                reject(
                    "advisor_reintroduction",
                    "Advisor introduced content outside the server-verified allow-list",
                )
    return (None if issues else output), tuple(issues)


def report(cases: CaseService, issues: tuple[VerificationIssue, ...]) -> VerificationReport:
    return VerificationReport(checked_at=cases.clock(), passed=not issues, issues=issues)


def execution_status(record: CouncilRun) -> ExecutionVerificationStatus:
    """Interpret history without changing its original report or legacy version.

    Old early-termination reports could incorrectly say passed. A passed report
    alone is insufficient: require a completed run and all mandatory witnesses.
    """
    witnessed = (
        record.status in ("completed", "partial")
        and record.advisor is not None
        and {a.specialist for a in record.activities if a.status == "completed"}
        >= {Specialist.RISK, Specialist.VERIFIER, Specialist.ADVISOR}
        and record.verification is not None
        and record.verification.passed
    )
    if record.team.adaptive:
        required = {Specialist.RISK, Specialist.VERIFIER, Specialist.ADVISOR}
        witnessed = (
            witnessed
            and len(record.round_results) == record.team.adaptive.rounds
            and all(
                result.round_number == number
                and result.verification.passed
                and result.advisor is not None
                and {
                    a.specialist
                    for a in record.activities
                    if a.round_number == number and a.status == "completed"
                }
                >= required
                for number, result in enumerate(record.round_results, 1)
            )
        )
    if record.verification_status is not None:
        if record.verification_status == "passed" and not witnessed:
            return "unrecorded"
        return record.verification_status
    if witnessed:
        return "passed"
    if record.verification is not None and not record.verification.passed:
        return "failed"
    return "unrecorded"

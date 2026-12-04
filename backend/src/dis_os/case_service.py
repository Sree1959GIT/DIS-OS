"""Governed manual workflows; all writes are versioned, scoped and audited."""

from collections.abc import Callable
from datetime import datetime
from typing import Literal, NoReturn
from uuid import UUID, uuid4

from dis_os.case_contracts import (
    CaseApproval,
    CaseClaim,
    CaseConsent,
    CaseInput,
    CaseMemory,
    CaseUpdate,
    CaseWorkspace,
    ClaimInput,
    ClaimUpdate,
    ClaimView,
    DecisionCase,
    EvidenceReference,
    ExcerptInput,
    LinkedEvidenceView,
    MemoryUpdate,
    MemoryView,
    SourceInput,
    TransitionInput,
)
from dis_os.case_options import option_correction
from dis_os.case_store import CaseRepository
from dis_os.contracts import (
    AccessClass,
    AuditAction,
    AuditEvent,
    Authority,
    ClaimEvidenceChange,
    ContextDomain,
    Freshness,
    Lifecycle,
    Principal,
    Role,
    Source,
)
from dis_os.policy import can_audit, supports_authoritative_claim
from dis_os.ports import AuditStore

CASE_POLICY = "business-1.1"
TRANSITIONS: dict[Lifecycle, tuple[Lifecycle, ...]] = {
    Lifecycle.DRAFT: (Lifecycle.EXTRACTED, Lifecycle.RETIRED),
    Lifecycle.EXTRACTED: (Lifecycle.VALIDATED, Lifecycle.RETIRED),
    Lifecycle.VALIDATED: (Lifecycle.CANONICAL, Lifecycle.RETIRED),
    Lifecycle.CANONICAL: (Lifecycle.EXPIRED, Lifecycle.RETIRED),
    Lifecycle.EXPIRED: (Lifecycle.RETIRED,),
    Lifecycle.RETIRED: (),
}


class WorkflowError(Exception):
    def __init__(self, status: int, detail: str) -> None:
        self.status = status
        self.detail = detail


def roles_for(access: AccessClass) -> tuple[Role, ...]:
    return tuple(r for r in Role if access == AccessClass.INTERNAL or r != Role.VIEWER)


class CaseService:
    def __init__(
        self, store: CaseRepository, audit: AuditStore, clock: Callable[[], datetime]
    ) -> None:
        self.store = store
        self.audit = audit
        self.clock = clock

    def event(
        self,
        actor: Principal,
        action: AuditAction,
        case_id: UUID | None,
        resource_id: UUID | None = None,
        version: int | None = None,
        reason: str = "Manual workspace action",
        previous: CaseMemory | None = None,
        target: Lifecycle | None = None,
        evidence_change: ClaimEvidenceChange | None = None,
        previous_version: int | None = None,
        policy_version: Literal[
            "business-1.1",
            "business-1.2",
            "business-1.3",
            "business-1.4",
            "business-1.5",
            "business-1.6",
        ] = "business-1.1",
    ) -> AuditEvent:
        actor.ensure_current()
        return AuditEvent(
            schema_version="1.1" if actor.auth else "1.0",
            id=uuid4(),
            tenant_id=actor.tenant_id,
            workspace_id=actor.workspace_id,
            actor_id=actor.subject_id,
            actor_context=actor.auth,
            occurred_at=self.clock(),
            action=action,
            resource_id=resource_id,
            resource_version=version,
            case_id=case_id,
            reason=reason,
            outcome="denied" if action == "access_denied" else "allowed",
            policy_version=policy_version,
            previous_version=previous.version if previous else previous_version,
            from_lifecycle=previous.lifecycle if previous else None,
            to_lifecycle=target,
            evidence_change=evidence_change,
        )

    def fail(
        self,
        actor: Principal,
        case_id: UUID | None,
        status: int,
        message: str,
        resource: UUID | None = None,
    ) -> NoReturn:
        self.audit.append(self.event(actor, "access_denied", case_id, resource, reason=message))
        raise WorkflowError(status, message)

    def require_case(self, actor: Principal, case_id: UUID) -> DecisionCase:
        case = self.store.case(actor, case_id)
        if case is None:
            self.fail(actor, None, 404, "Case not found")
        return case

    def require_write(self, actor: Principal, case_id: UUID | None) -> None:
        actor.ensure_current()
        if actor.role not in (Role.ANALYST, Role.STEWARD):
            self.fail(actor, case_id, 403, "Editing requires an analyst or steward demo session")

    def require_memory(
        self, actor: Principal, case_id: UUID, record_id: UUID, version: int | None = None
    ) -> CaseMemory:
        self.require_case(actor, case_id)
        record = self.store.memory(actor, case_id, record_id, version)
        if record is None:
            self.fail(actor, case_id, 404, "Record not found")
        return record

    def check_version(self, actor: Principal, case_id: UUID, expected: int, actual: int) -> None:
        if expected != actual:
            self.fail(actor, case_id, 409, "This item changed. Reload it before saving again")

    def list_cases(self, actor: Principal) -> tuple[DecisionCase, ...]:
        return self.store.cases(actor)

    def create_case(self, actor: Principal, data: CaseInput) -> DecisionCase:
        with self.store.transaction():
            self.require_write(actor, None)
            now = self.clock()
            case_id = uuid4()
            event = self.event(actor, "case_created", case_id, case_id, 1, "Created decision case")
            case = DecisionCase(
                **data.model_dump(),
                id=case_id,
                tenant_id=actor.tenant_id,
                workspace_id=actor.workspace_id,
                owner_id=actor.subject_id,
                allowed_roles=roles_for(data.access_class),
                created_at=now,
                updated_at=now,
                version=1,
                audit_event_ids=(event.id,),
            )
            self.store.save_case(actor, case, event)
            return case

    def update_case(self, actor: Principal, case_id: UUID, data: CaseUpdate) -> DecisionCase:
        with self.store.transaction():
            case = self.require_case(actor, case_id)
            self.require_write(actor, case_id)
            self.check_version(actor, case_id, data.expected_version, case.version)
            # Case access is immutable this sprint: broadening it could disclose existing content.
            if data.access_class != case.access_class:
                self.fail(actor, case_id, 422, "Case access cannot be changed after creation")
            event = self.event(
                actor, "case_updated", case_id, case_id, case.version + 1, data.reason
            )
            updated = DecisionCase.model_validate(
                case.model_dump()
                | data.model_dump(exclude={"expected_version", "reason"})
                | {
                    "intent": data.intent if "intent" in data.model_fields_set else case.intent,
                    "version": case.version + 1,
                    "updated_at": self.clock(),
                    "audit_event_ids": case.audit_event_ids + (event.id,),
                }
            )
            self.store.save_case(actor, updated, event)
            return updated

    def add_source(self, actor: Principal, case_id: UUID, data: SourceInput) -> MemoryView:
        with self.store.transaction():
            self.require_case(actor, case_id)
            self.require_write(actor, case_id)
            now = self.clock()
            if not now < data.review_at <= data.expires_at:
                self.fail(
                    actor, case_id, 422, "Review must be in the future and no later than expiry"
                )
            record_id = uuid4()
            event = self.event(
                actor, "source_added", case_id, record_id, 1, "Manually registered source"
            )
            record = CaseMemory(
                id=record_id,
                case_id=case_id,
                record_type="source",
                tenant_id=actor.tenant_id,
                workspace_id=actor.workspace_id,
                domain=ContextDomain.CANONICAL_EVIDENCE,
                title=data.title,
                source=Source(reference=data.reference, title=data.title, kind=data.kind),
                access_class=data.access_class,
                allowed_roles=roles_for(data.access_class),
                lifecycle=Lifecycle.DRAFT,
                authority=Authority.UNVERIFIED,
                owner_id=actor.subject_id,
                owner_name=f"Demo {actor.role.value}",
                freshness=Freshness(
                    created_at=now,
                    effective_at=now,
                    review_at=data.review_at,
                    expires_at=data.expires_at,
                ),
                evidence_strength="unassessed",
                version=1,
                audit_event_ids=(event.id,),
                consent=CaseConsent(
                    purpose="Local demo case review",
                    basis="synthetic_demo",
                    reference=data.consent_reference,
                    recorded_at=now,
                    actor_id=actor.subject_id,
                ),
                retention_basis="Local fictional demonstration; storage-mode retention",
            )
            self.store.save_memory(actor, record, event)
            return self.view(actor, record)

    def add_excerpt(self, actor: Principal, case_id: UUID, data: ExcerptInput) -> MemoryView:
        with self.store.transaction():
            self.require_case(actor, case_id)
            self.require_write(actor, case_id)
            source = self.require_memory(actor, case_id, data.source_record.record_id)
            self.check_version(actor, case_id, data.source_record.version, source.version)
            if source.record_type != "source" or source.lifecycle in (
                Lifecycle.EXPIRED,
                Lifecycle.RETIRED,
            ):
                self.fail(actor, case_id, 422, "Choose an active source record")
            if not source.freshness.current(self.clock()):
                self.fail(actor, case_id, 422, "Source needs a current review period")
            # Derived data cannot broaden its source's access or erase provenance.
            if (
                source.access_class == AccessClass.RESTRICTED
                and data.access_class != AccessClass.RESTRICTED
            ):
                self.fail(
                    actor, case_id, 422, "An excerpt must retain its source's restricted access"
                )
            record_id = uuid4()
            event = self.event(
                actor, "excerpt_added", case_id, record_id, 1, "Captured excerpt with locator"
            )
            record = CaseMemory.model_validate(
                source.model_dump()
                | {
                    "freshness": Freshness(
                        created_at=self.clock(),
                        effective_at=self.clock(),
                        review_at=source.freshness.review_at,
                        expires_at=source.freshness.expires_at,
                    ),
                    "id": record_id,
                    "record_type": "excerpt",
                    "title": data.title,
                    "source_record": data.source_record.model_dump(),
                    "excerpt": data.excerpt,
                    "locator": data.locator,
                    "access_class": data.access_class,
                    "allowed_roles": roles_for(data.access_class),
                    "lifecycle": Lifecycle.DRAFT,
                    "authority": Authority.UNVERIFIED,
                    "approval": None,
                    "version": 1,
                    "owner_id": actor.subject_id,
                    "owner_name": f"Demo {actor.role.value}",
                    "audit_event_ids": (event.id,),
                    "relationships": (),
                    "related_record_ids": (),
                }
            )
            self.store.save_memory(actor, record, event)
            return self.view(actor, record)

    def update_memory(
        self, actor: Principal, case_id: UUID, record_id: UUID, data: MemoryUpdate
    ) -> MemoryView:
        with self.store.transaction():
            record = self.require_memory(actor, case_id, record_id)
            self.require_write(actor, case_id)
            self.check_version(actor, case_id, data.expected_version, record.version)
            if record.lifecycle not in (Lifecycle.DRAFT, Lifecycle.EXTRACTED):
                self.fail(
                    actor, case_id, 422, "Reviewed records are immutable; register a new correction"
                )
            if record.record_type == "source" and (
                data.excerpt is not None or data.locator is not None
            ):
                self.fail(actor, case_id, 422, "Source records cannot contain excerpt fields")
            if record.record_type == "excerpt" and (data.excerpt is None or data.locator is None):
                self.fail(actor, case_id, 422, "Excerpts require text and a source locator")
            for relation in data.relationships:
                if relation.record_id == record_id:
                    self.fail(actor, case_id, 422, "A record cannot relate to itself")
                target = self.require_memory(actor, case_id, relation.record_id, relation.version)
                if not set(record.allowed_roles).issubset(target.allowed_roles):
                    self.fail(
                        actor, case_id, 422, "A relationship cannot expose a more restricted record"
                    )
            event = self.event(
                actor, "memory_updated", case_id, record_id, record.version + 1, data.reason
            )
            updated = CaseMemory.model_validate(
                record.model_dump()
                | data.model_dump(exclude={"expected_version", "reason"})
                | {
                    "version": record.version + 1,
                    "audit_event_ids": record.audit_event_ids + (event.id,),
                    "related_record_ids": tuple(r.record_id for r in data.relationships),
                }
            )
            self.store.save_memory(actor, updated, event)
            return self.view(actor, updated)

    def transition_problem(
        self, actor: Principal, record: CaseMemory, target: Lifecycle
    ) -> str | None:
        if target not in TRANSITIONS[record.lifecycle]:
            return "This lifecycle transition is not permitted"
        if actor.role != Role.STEWARD and not (
            actor.role == Role.ANALYST
            and record.lifecycle == Lifecycle.DRAFT
            and target == Lifecycle.EXTRACTED
        ):
            return "This review action requires a steward demo session"
        if target == Lifecycle.EXPIRED:
            return (
                None
                if self.clock() >= record.freshness.expires_at
                else "Expiry date has not been reached"
            )
        if target == Lifecycle.RETIRED:
            return None
        if not record.freshness.current(self.clock()):
            return "The record is stale or not yet effective"
        if record.record_type == "excerpt" and target in (Lifecycle.VALIDATED, Lifecycle.CANONICAL):
            assert record.source_record is not None
            parent = self.store.memory(actor, record.case_id, record.source_record.record_id)
            if parent is None or parent.version != record.source_record.version:
                return "The referenced source version changed; register a new excerpt"
            required = (
                (Lifecycle.CANONICAL,)
                if target == Lifecycle.CANONICAL
                else (Lifecycle.VALIDATED, Lifecycle.CANONICAL)
            )
            if parent.lifecycle not in required or not parent.freshness.current(self.clock()):
                return "Review the source before reviewing its excerpt"
        return None

    def transition(
        self, actor: Principal, case_id: UUID, record_id: UUID, data: TransitionInput
    ) -> MemoryView:
        with self.store.transaction():
            record = self.require_memory(actor, case_id, record_id)
            self.require_write(actor, case_id)
            self.check_version(actor, case_id, data.expected_version, record.version)
            problem = self.transition_problem(actor, record, data.target)
            if problem:
                status = 403 if "requires a steward" in problem else 422
                self.fail(actor, case_id, status, problem, record_id)
            event = self.event(
                actor,
                "lifecycle_changed",
                case_id,
                record_id,
                record.version + 1,
                data.reason,
                record,
                data.target,
            )
            approval = (
                CaseApproval(
                    approved_by=actor.subject_id,
                    approved_at=self.clock(),
                    policy_version=CASE_POLICY,
                    case_id=case_id,
                    record_id=record_id,
                    record_version=record.version + 1,
                )
                if data.target == Lifecycle.CANONICAL
                else None
            )
            # Demo approval never creates factual authority. Provenance cannot be edited away.
            updated = CaseMemory.model_validate(
                record.model_dump()
                | {
                    "version": record.version + 1,
                    "lifecycle": data.target,
                    "approval": approval,
                    "authority": Authority.REVIEWED
                    if data.target in (Lifecycle.VALIDATED, Lifecycle.CANONICAL)
                    else Authority.UNVERIFIED,
                    "audit_event_ids": record.audit_event_ids + (event.id,),
                }
            )
            self.store.save_memory(actor, updated, event)
            return self.view(actor, updated)

    def eligible(self, actor: Principal, record: CaseMemory) -> bool:
        current = self.store.memory(actor, record.case_id, record.id)
        if current is None or current.version != record.version:
            return False
        if not supports_authoritative_claim(actor, record, self.clock()):
            return False
        if record.approval is None or record.approval.policy_version != CASE_POLICY:
            return False
        if record.source_record:
            parent = self.store.memory(actor, record.case_id, record.source_record.record_id)
            return (
                parent is not None
                and parent.version == record.source_record.version
                and parent.record_type == "source"
                and self.eligible(actor, parent)
            )
        return True

    def view(self, actor: Principal, record: CaseMemory) -> MemoryView:
        now = self.clock()
        freshness: Literal["not_effective", "current", "review_due", "expired"] = (
            "expired"
            if now >= record.freshness.expires_at
            else (
                "not_effective"
                if now < record.freshness.effective_at
                else ("review_due" if now >= record.freshness.review_at else "current")
            )
        )
        actions = tuple(
            target
            for target in TRANSITIONS[record.lifecycle]
            if self.transition_problem(actor, record, target) is None
        )
        forward = next((t for t in TRANSITIONS[record.lifecycle] if t != Lifecycle.RETIRED), None)
        requirement = self.transition_problem(actor, record, forward) if forward else None
        if actions == (Lifecycle.RETIRED,):
            guidance = "Retirement is available; enter a review reason to retire this record"
            if forward is not None and forward != Lifecycle.EXPIRED and requirement:
                guidance = f"To mark {forward.value}: {requirement}. {guidance}"
        elif actions:
            guidance = "Choose an available lifecycle action and enter a review reason"
        elif record.lifecycle == Lifecycle.RETIRED:
            guidance = "Record is retired; corrections require a new source or excerpt"
        elif actor.role in (Role.VIEWER, Role.AUDITOR):
            guidance = "Read access; lifecycle changes require an authorized analyst or steward"
        else:
            guidance = requirement or "No lifecycle actions are available to this demo session"
        return MemoryView(
            record=record,
            factual_support_eligible=self.eligible(actor, record),
            freshness=freshness,
            expiry_status="due" if now >= record.freshness.expires_at else "not_due",
            available_transitions=actions,
            next_action=guidance,
        )

    def record_view(
        self, actor: Principal, case_id: UUID, record_id: UUID, version: int | None = None
    ) -> MemoryView:
        with self.store.transaction():
            record = self.require_memory(actor, case_id, record_id, version)
            self.audit.append(self.event(actor, "record_read", case_id, record_id, record.version))
            view = self.view(actor, record)
            if version is not None:
                return MemoryView.model_validate(
                    view.model_dump()
                    | {
                        "available_transitions": (),
                        "next_action": "Historical version; open current record for actions",
                    }
                )
            return view

    def references(
        self, actor: Principal, case_id: UUID, refs: tuple[EvidenceReference, ...]
    ) -> tuple[CaseMemory, ...]:
        records = tuple(
            self.require_memory(actor, case_id, ref.record_id, ref.version) for ref in refs
        )
        if any(record.record_type != "excerpt" for record in records):
            self.fail(
                actor, case_id, 422, "Claims must link to excerpts with locators, not raw sources"
            )
        return records

    def inspect_linked_evidence(
        self, actor: Principal, case_id: UUID, claim_id: UUID, record_id: UUID, version: int
    ) -> LinkedEvidenceView:
        with self.store.transaction():
            self.require_case(actor, case_id)
            claim = self.store.claim(actor, case_id, claim_id)
            reference = EvidenceReference(record_id=record_id, version=version)
            if claim is None or reference not in claim.evidence:
                self.fail(actor, case_id, 404, "Linked evidence not found")
            return self.inspect_reference(actor, case_id, reference)

    def inspect_reference(
        self, actor: Principal, case_id: UUID, reference: EvidenceReference
    ) -> LinkedEvidenceView:
        with self.store.transaction():
            record_id, version = reference.record_id, reference.version
            excerpt = self.require_memory(actor, case_id, record_id, version)
            if excerpt.record_type != "excerpt" or excerpt.source_record is None:
                self.fail(actor, case_id, 404, "Linked evidence not found")
            captured = self.require_memory(
                actor, case_id, excerpt.source_record.record_id, excerpt.source_record.version
            )
            if captured.record_type != "source":
                self.fail(actor, case_id, 404, "Linked evidence not found")
            # Authorize BOTH exact snapshots and their current ACLs before returning either.
            current_excerpt = self.require_memory(actor, case_id, record_id)
            current_source = self.require_memory(actor, case_id, captured.id)
            return LinkedEvidenceView(
                excerpt=self.record_view(actor, case_id, record_id, version),
                captured_source=self.record_view(actor, case_id, captured.id, captured.version),
                current_excerpt_version=current_excerpt.version,
                current_source_version=current_source.version,
            )

    def supported(
        self, actor: Principal, case_id: UUID, refs: tuple[EvidenceReference, ...]
    ) -> bool:
        if not refs:
            return False
        for ref in refs:
            current = self.store.memory(actor, case_id, ref.record_id)
            if (
                current is None
                or current.version != ref.version
                or not self.eligible(actor, current)
            ):
                return False
        return True

    def add_claim(
        self,
        actor: Principal,
        case_id: UUID,
        data: ClaimInput,
        claim_id: UUID | None = None,
        expected: int | None = None,
        reason: str = "Recorded explicitly classified claim",
    ) -> ClaimView:
        with self.store.transaction():
            self.require_case(actor, case_id)
            self.require_write(actor, case_id)
            old = self.store.claim(actor, case_id, claim_id) if claim_id else None
            if claim_id and old is None:
                self.fail(actor, case_id, 404, "Claim not found")
            if old:
                self.check_version(actor, case_id, expected or 0, old.version)
            self.references(actor, case_id, data.evidence)
            if data.kind == "factual" and not self.supported(actor, case_id, data.evidence):
                self.fail(
                    actor,
                    case_id,
                    422,
                    "Evidence is not eligible for a factual claim. "
                    "Save an explicitly labelled assumption instead",
                )
            new_id = old.id if old else uuid4()
            version = old.version + 1 if old else 1
            event = self.event(
                actor,
                "claim_updated" if old else "claim_added",
                case_id,
                new_id,
                version,
                reason,
                previous_version=old.version if old else None,
                evidence_change=ClaimEvidenceChange(
                    previous=old.evidence, replacement=data.evidence
                )
                if old and old.evidence != data.evidence
                else None,
            )
            claim = CaseClaim(
                **data.model_dump(),
                id=new_id,
                case_id=case_id,
                tenant_id=actor.tenant_id,
                workspace_id=actor.workspace_id,
                owner_id=old.owner_id if old else actor.subject_id,
                version=version,
                created_at=old.created_at if old else self.clock(),
                audit_event_ids=(old.audit_event_ids if old else ()) + (event.id,),
            )
            self.store.save_claim(actor, claim, event)
            return self.claim_view(actor, claim)

    def update_claim(
        self, actor: Principal, case_id: UUID, claim_id: UUID, data: ClaimUpdate
    ) -> ClaimView:
        with self.store.transaction():
            self.require_case(actor, case_id)
            self.require_write(actor, case_id)
            old = self.store.claim(actor, case_id, claim_id)
            if old is None:
                self.fail(actor, case_id, 404, "Claim not found")
            self.check_version(actor, case_id, data.expected_version, old.version)
            evidence = old.evidence
            if data.evidence_change is not None:
                if data.evidence_change.previous != old.evidence:
                    self.fail(
                        actor, case_id, 409, "Evidence links changed. Reload before replacing them"
                    )
                evidence = data.evidence_change.replacement
            return self.add_claim(
                actor,
                case_id,
                ClaimInput(text=data.text, kind=data.kind, evidence=evidence),
                claim_id,
                data.expected_version,
                data.reason,
            )

    def claim_view(self, actor: Principal, claim: CaseClaim) -> ClaimView:
        supported = claim.kind == "factual" and self.supported(actor, claim.case_id, claim.evidence)
        return ClaimView(
            claim=claim,
            factual_support_eligible=supported,
            display_label="Evidence-supported claim"
            if supported
            else "Assumption — not an established fact",
        )

    def get_claim(self, actor: Principal, case_id: UUID, claim_id: UUID) -> ClaimView:
        with self.store.transaction():
            self.require_case(actor, case_id)
            claim = self.store.claim(actor, case_id, claim_id)
            if claim is None:
                self.fail(actor, case_id, 404, "Claim not found")
            self.audit.append(self.event(actor, "record_read", case_id, claim_id, claim.version))
            return self.claim_view(actor, claim)

    def workspace(self, actor: Principal, case_id: UUID) -> CaseWorkspace:
        with self.store.transaction():
            case = self.require_case(actor, case_id)
            records = self.store.memories(actor, case_id)
            claims = self.store.claims(actor, case_id)
            missing: list[str] = []
            if len(case.options) < 2:
                missing.append("Define at least two options to compare")
            if correction := option_correction(case.options):
                missing.append(correction)
            if not case.constraints:
                missing.append("Record the limits or constraints on this decision")
            if not any(r.record_type == "excerpt" for r in records):
                missing.append("Capture an excerpt with its source and locator")
            if not claims:
                missing.append("Record a claim or explicitly labelled assumption")
            self.audit.append(self.event(actor, "case_read", case_id, case_id, case.version))
            return CaseWorkspace(
                case=case,
                memory=tuple(self.view(actor, r) for r in records),
                claims=tuple(self.claim_view(actor, c) for c in claims),
                missing_information=tuple(missing),
                can_edit=actor.role in (Role.ANALYST, Role.STEWARD),
                can_audit=can_audit(actor),
            )

    def case_audit(self, actor: Principal, case_id: UUID) -> tuple[AuditEvent, ...]:
        with self.store.transaction():
            self.require_case(actor, case_id)
            if not can_audit(actor):
                self.fail(actor, case_id, 403, "Audit access requires an auditor or steward")
            self.audit.append(self.event(actor, "audit_read", case_id))
            return tuple(e for e in self.audit.read(actor) if e.case_id == case_id)

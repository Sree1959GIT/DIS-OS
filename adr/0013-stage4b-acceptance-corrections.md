# Stage 4B acceptance corrections

Date 25 November 2026. Scope is the five confirmed Stage 4B findings and the two bounded integrity concerns from the independent review at 0ae2f0f50adc974f77c611bd8c4e78bf34c167df.

Completion events must be at or after the latest completed prerequisite event. Equal instants are allowed. A correction or new progress entry for a prerequisite cannot invalidate an existing completed dependent. The user first appends a revision to dependent progress, then corrects the prerequisite, then records consistent completion. All prior entries remain immutable. Late entries retain event, availability and server entry times.

Known and authorized plan validation denials bind plan ID and version in audit. Unknown or inaccessible targets retain sparse denial metadata. The target is supplied only after server authorization.

Selection inspection returns the existing authorized roadmap when present. The browser offers inspection instead of a second draft, including during reconsideration. A new explicit selection is still required to resume paused planning. Existing request ownership, denial/outage clearing and same-context validation retention remain in force.

Historical action status describes the selected immutable confirmation, approval or reconsideration event. Current status and current approval are derived independently from the latest plan actions, case, selection, freshness and eligibility. A closed window with an earlier not-yet-due entry has current state overdue_missing. Its original observation remains not_yet_due. Numerical scoring and formula version are unchanged.

Reconsideration rejects approval-only fields before append, revision update or idempotency reservation. Its denial is audited. Each observation in a correction chain reauthorizes its own linked check-in and the check-in's historical predecessors, plan and selection before releasing content or including the pair in an aggregate. No fallback to an older visible outcome occurs.

Regressions cover time inversion, equality, reverse correction, explicit denial binding, malformed reconsideration atomicity/key reuse, older linked check-in and plan revocation, paused selection reopening, overdue heading and original approval inspection. The complete required local gate and hosted Windows/Linux results are recorded with the evidence and completion report. Existing simulations, in-memory reset, request-based release, human accessibility and real longitudinal limits continue. Stage 4C requires a new request.


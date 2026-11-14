# ADR 0001: Local modular monolith and governed memory

Date: 2026-11-13. Accepted for Sprint 0 local foundation only.

## Context

A Windows-first Business foundation is needed before cases, engines or agents. Decision Memory must be one governed tenant-isolated model; retrieval material cannot establish authority.

## Decision

Use React 19/TypeScript/Vite and FastAPI/Pydantic. Separate immutable contracts, policy, scoped ports, fake adapters and HTTP composition. Two synthetic tenants and server-resolved demo principals make isolation testable. Audit and record reads authorize first. A separate policy checks authority/freshness. Canonical metadata requires human approval. Read-only routes avoid Sprint 1 workflows.

Use Python 3.14 and Node 24 LTS in CI, locked dependencies, Windows-first PowerShell scripts, desktop/mobile Chromium and axe. Runtime/tests need no cloud/model accounts.

## Alternatives and consequences

Durable SQL/identity now would require extra deployment/retention decisions. Independent domain stores would fragment policy. Vector/graph-first architecture is out of scope. Trusting client role/tenant headers would allow escalation.

Memory resets on restart, public sessions are not production authentication, and approval objects cannot authenticate approvers. No multi-worker, production, tunnel or reverse-proxy use. Sprint 1 must enforce transitions/approvers/references before writes. Persistence/auth require later ADRs. Future historical decisions/outcomes must append events.

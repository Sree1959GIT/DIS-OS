# ADR0020: bounded test resource ownership

Date: 2 December 2026. Scope: isolated test harness only.

## Problem

Root-process exit and closed root stdio do not prove descendant termination. Rediscovering an exited tree by PID can lose detached children and introduces reuse ambiguity. Partial browser setup and sequential teardown can also strand resources or conceal the original failure.

## Decision

Windows fixtures launch through a standard-library Python/ctypes supervisor. It creates the target suspended, assigns it to a new unnamed Job Object, then resumes it. Descendants cannot break away. The supervisor retains kernel ownership after target exit. Shutdown terminates the job, verifies zero active processes, and reports confirmation before the supervisor's handles/stdio close. Missing confirmation is an error. Kill-on-job-close contains supervisor failure. No process-name, port or PID tree lookup is used. Existing Linux non-detaching fixtures retain isolated process-group shutdown; this does not promise Windows job semantics for arbitrary POSIX daemons.

Browser setup owns each acquired context until successful handoff. Configuration callbacks register acquired forwarding/services immediately. Failure attempts all registered cleanup and reports original plus cleanup errors. Authentication teardown attempts every independent context/browser/process cleanup even when another fails. Database-directory removal depends on verified process cleanup and is withheld on uncertainty.

## Alternatives and consequences

Rejected: parent-exit shortcuts, polling by executable/port, ignoring taskkill errors, increasing deadlines and retrying tests. No new dependency, provider or production behavior is needed. Windows job assignment must be permitted; failure is explicit. Profiles/evidence files are retained intentionally. Original EBUSY lock-holder and cold-start uncertainty remain unknown; successful checks do not establish a reliability guarantee. Required regressions cover real surviving children, unrelated siblings, actual browser resource counts and combined cleanup faults.


Linux follow-up: [ADR0021](0021-linux-fixture-session-ownership.md) supersedes numeric process-group shutdown with a private control channel and live session anchor; Windows Job behavior remains unchanged.

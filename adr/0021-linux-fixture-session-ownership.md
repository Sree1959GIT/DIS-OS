# ADR0021: Linux fixture ownership through a live session anchor

Date: 2 December 2026. Test harness only; no authentication or production change.

## Decision

Replace caller-side numeric process-group signalling with a Linux Python supervisor, using the existing standard-library runtime. A forked anchor creates a private session before launching the fixture. Both anchor and outer supervisor establish Linux child-subreaper status before acquiring descendants. The anchor reaps target/adopted descendants and stays alive while any remain. Natural target exit alone never confirms closure.

Cleanup travels through a private pipe to the anchor, which signals its own live process group. The outer supervisor never signals a remembered PID/group. It reaps the anchor and adopted descendants before emitting the closure confirmation. A natural all-descendant exit can finish before delayed cleanup; later cleanup then observes the retained confirmation and sends nothing. The JS helper retains one cleanup promise for concurrent, repeated and failed calls. A failure remains a failure, with ownership state retained; there is no unsafe numeric fallback.

The Windows Job Object implementation is unchanged. Both platforms require confirmation plus supervisor closure. Target setup failure is explicit. Linux subreaper/session setup failure fails before target execution. No dependency, system security change, process enumeration or port/name termination is used.

## Guarantees and limits

Supported Linux fixtures and descendants remain in the private session/process group (no daemonization, setsid, setpgid or deliberate supervisor sabotage). Kernel session membership prevents unrelated outside processes joining it; the live anchor prevents group-ID reuse at signal time. Adopted children are reaped before success. A descendant escaping the group or an externally killed supervisor is outside supported fixture behavior: cleanup must fail without confirmation, never chase numeric IDs. Such an exceptional failure may require investigation of retained owned resources; it does not promise automatic containment of arbitrary hostile executables. No production process sandbox is claimed. Other POSIX platforms fail explicitly; macOS support is not implied.

The existing five-second cleanup bound remains. A failure does not become success on a repeated call; the same rejected result is returned. Browser startup deadlines, workers, retries and assertions are unchanged. Mandatory Node harness tests execute real owned fixtures on Windows locally and Linux in the existing CI matrix; deterministic mocked signal-selection probes are separate from kernel execution.

## Alternatives

A cached stopped flag alone leaves delayed first cleanup unsafe. Numeric group polling, executable/port matching and rediscovery cannot retain identity. Cgroups require deployment/system setup not authorized here. The private live anchor and subreaping use the existing Linux runner and require no installations or privileges beyond ordinary child processes.

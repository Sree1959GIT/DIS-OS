"""Actual process termination/restart, HTTP workflow, exact lineage and replay."""

import json
import os
import socket
import subprocess
import sys
import time
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import timedelta
from pathlib import Path
from typing import cast
from uuid import uuid4

from fastapi.testclient import TestClient
from httpx2 import Client

from dis_os.contracts import AuditEvent, Role
from dis_os.sqlite_adapters import SQLiteBundle
from tests.conftest import NOW
from tests.test_case_workflows import canonical, headers, new_case, new_excerpt, new_source
from tests.test_council import edit, finished, propose, start
from tests.test_quant_workflows import calculate_input, create_input, input_payload
from tests.test_stage4a import adaptive, choose, freeze
from tests.test_stage4b import approved, forecast, mutation, observation, observe
from tests.test_stage4c import artifacts, release


@contextmanager
def server(directory: Path, number: int) -> Iterator[TestClient]:
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]
    env = {
        **os.environ,
        "DIS_OS_TEST_DB": str(directory / "journey.sqlite3"),
        "DIS_OS_TEST_CLOCK": str(directory / "clock.txt"),
    }
    log_path = directory / f"server-{number}.log"
    with log_path.open("w") as log:
        process = subprocess.Popen(
            [
                sys.executable,
                "-m",
                "uvicorn",
                "tests.sqlite_server:make_app",
                "--factory",
                "--host",
                "127.0.0.1",
                "--port",
                str(port),
            ],
            cwd=Path(__file__).resolve().parents[1],
            env=env,
            stdout=log,
            stderr=subprocess.STDOUT,
        )
        try:
            with Client(base_url=f"http://127.0.0.1:{port}", timeout=10) as http:
                deadline = time.monotonic() + 15
                while True:
                    try:
                        if http.get("/api/health").status_code == 200:
                            break
                    except OSError:
                        pass
                    except Exception:
                        if process.poll() is not None:
                            raise AssertionError(log_path.read_text()) from None
                    if time.monotonic() > deadline:
                        raise AssertionError(
                            "Isolated API startup timed out: " + log_path.read_text()
                        )
                    time.sleep(0.05)
                yield cast(TestClient, http)
        finally:
            # Windows venv python.exe can be a launcher owning an interpreter child.
            # Stop this exact owned tree, not merely the launcher's handle.
            if sys.platform == "win32" and process.poll() is None:
                subprocess.run(
                    ["taskkill", "/PID", str(process.pid), "/T", "/F"],
                    check=True,
                    capture_output=True,
                    timeout=5,
                )
            elif process.poll() is None:
                process.kill()
            try:
                process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)
            with socket.socket() as probe:
                assert probe.connect_ex(("127.0.0.1", port)) != 0, "Owned API survived teardown"


def test_actual_process_restart_complete_journey(tmp_path: Path) -> None:
    clock = tmp_path / "clock.txt"
    clock.write_text(NOW.isoformat())
    with server(tmp_path, 1) as c:
        case = new_case(c)
        source = canonical(c, case, new_source(c, case))
        excerpt = new_excerpt(c, case, source)
        base = f"/api/cases/{case.id}"
        evidence = [{"record_id": str(excerpt.record.id), "version": 1}]
        assumption = c.post(
            base + "/claims",
            headers=headers(),
            json={
                "kind": "assumption",
                "text": "Explicit fictional capacity assumption",
                "evidence": evidence,
            },
        ).json()["claim"]
        payload = input_payload()
        payload["evidence"] = evidence
        quantitative = create_input(c, str(case.id), payload)
        calculation = calculate_input(c, str(case.id), quantitative)
        assert {m.name: m.value for m in calculation.output.metrics} == {
            "A": "68.000000",
            "B": "72.000000",
        }
        team = propose(
            c,
            case.id,
            adaptive=adaptive(
                "quick", preparation_units=4096, risk_units=4096, verification_units=4096
            ),
            evidence=evidence,
            calculations=[{"record_id": str(calculation.id), "version": 1}],
        )
        run_key = str(uuid4())
        run = finished(c, case.id, start(c, case.id, team, idempotency_key=run_key)["run"]["id"])
        canonical(c, case, excerpt)
        comparison, comparison_body = freeze(c, case, run)
        selection = choose(c, case, comparison)["record"]
        approval = approved(c, base, selection)
        plan = approval["plan"]
        f = forecast(c, base, selection)
        check = {
            "milestone": "pilot",
            "status": "completed",
            "decision": "proceed",
            "measurement": "1",
            "measurement_unit": "reports",
            "event_time": (NOW + timedelta(hours=2)).isoformat(),
            "available_at": (NOW + timedelta(hours=2)).isoformat(),
            "note": "Explicit fictional completion",
            "warnings": "None asserted",
            "deviations": "None asserted",
        }
        clock.write_text((NOW + timedelta(hours=2)).isoformat())
        checkin = c.post(
            base + f"/roadmaps/{plan['id']}/check-ins",
            headers=headers(),
            json=mutation(c, base, data=check),
        )
        assert checkin.status_code == 201, checkin.text
        clock.write_text(NOW.isoformat())
        ep = base + "/evaluations"
        *_, config, report = artifacts(c, ep, "quick")
        activation = release(c, ep, config, report)
        clock.write_text((NOW + timedelta(days=40)).isoformat())
        first = observe(c, base, observation(f, "85"))
        second = observe(
            c,
            base,
            observation(f, "90", supersedes={"record_id": first["record"]["id"], "version": 1}),
        )
        paths = [
            base,
            base + f"/calculations/{calculation.id}",
            base + f"/council/runs/{run['run']['id']}",
            base + f"/claims/{assumption['id']}/evidence/{excerpt.record.id}?version=1",
            base + f"/review/records/{approval['record']['id']}",
            base + f"/review/records/{checkin.json()['record']['id']}",
            base + f"/review/records/{second['record']['id']}",
            ep + f"/records/{activation['summary']['id']}",
        ]
        retained = {p: c.get(p, headers=headers("demo-steward")).json() for p in paths}
        audits = c.get(base + "/audit", headers=headers("demo-steward")).json()
        interrupted_case = new_case(c)
        interrupted_team = propose(c, interrupted_case.id)
        interrupted_team = edit(
            c, interrupted_case.id, interrupted_team, "risk_advocate", "timeout"
        )
        interrupted_key = str(uuid4())
        pending = start(c, interrupted_case.id, interrupted_team, idempotency_key=interrupted_key)
        pending_path = f"/api/cases/{interrupted_case.id}/council/runs/{pending['run']['id']}"
        deadline = time.monotonic() + 2
        while True:
            pending = c.get(pending_path, headers=headers()).json()
            if pending["run"]["token_units"] > 0:
                break
            assert time.monotonic() < deadline
            time.sleep(0.01)
    # The child process has actually terminated; no Python store object is reused.
    with server(tmp_path, 2) as c:
        interrupted = c.get(pending_path, headers=headers()).json()["run"]
        assert interrupted["status"] == "failed"
        assert interrupted["verification_status"] == "interrupted"
        assert interrupted["token_units"] == pending["run"]["token_units"]
        assert not interrupted["outputs"] and interrupted["advisor"] is None
        assert (
            start(c, interrupted_case.id, interrupted_team, idempotency_key=interrupted_key)["run"]
            == interrupted
        )
        for path, expected in retained.items():
            assert c.get(path, headers=headers("demo-steward")).json() == expected
        assert (
            c.post(base + "/comparisons", headers=headers(), json=comparison_body).json()["record"]
            == comparison["record"]
        )
        assert start(c, case.id, team, idempotency_key=run_key)["run"]["id"] == run["run"]["id"]
        assert all(
            e in c.get(base + "/audit", headers=headers("demo-steward")).json() for e in audits
        )
        assert c.get(base, headers=headers("demo-other-tenant")).status_code == 404
    # Simulate authorized current access revocation via a trusted adapter revision,
    # never editing immutable stored history or adding an application ACL endpoint.
    bundle = SQLiteBundle(tmp_path / "journey.sqlite3")
    actor = bundle.identity.authenticate("demo-steward")
    assert actor
    old = bundle.cases._cases[case.id][-1]
    event = AuditEvent(
        id=uuid4(),
        tenant_id=old.tenant_id,
        workspace_id=old.workspace_id,
        actor_id=actor.subject_id,
        occurred_at=NOW + timedelta(days=41),
        action="case_updated",
        resource_id=case.id,
        resource_version=2,
        previous_version=1,
        case_id=case.id,
        reason="Trusted fictional ACL revocation fixture",
        outcome="allowed",
        policy_version="business-1.1",
    )
    revised = old.model_copy(
        update={
            "version": 2,
            "allowed_roles": (Role.ANALYST, Role.STEWARD, Role.AUDITOR),
            "updated_at": event.occurred_at,
            "audit_event_ids": old.audit_event_ids + (event.id,),
        }
    )
    bundle.cases.save_case(actor, revised, event)
    bundle.close()
    with server(tmp_path, 3) as c:
        hidden = c.get(
            base + f"/review/records/{second['record']['id']}", headers=headers("demo-viewer")
        )
        assert hidden.status_code == 404 and first["record"]["id"] not in hidden.text
        assert (
            c.get(
                base + f"/calculations/{calculation.id}", headers=headers("demo-viewer")
            ).status_code
            == 404
        )
        assert (
            c.get(
                base + f"/review/records/{first['record']['id']}", headers=headers("demo-steward")
            ).json()["record"]
            == first["record"]
        )
    evidence_dir = os.environ.get("DIS_OS_RESTART_EVIDENCE")
    if evidence_dir:
        destination = Path(evidence_dir)
        destination.mkdir(parents=True, exist_ok=True)
        (destination / "process-restart.json").write_text(
            json.dumps(
                {
                    "processes": 3,
                    "case": str(case.id),
                    "checked_paths": paths,
                    "original_audit_events": len(audits),
                    "calculation_expected": {"A": "68.000000", "B": "72.000000"},
                    "old_correction_reference_withheld_after_restart": True,
                    "unfinished_run_interrupted_without_reexecution": True,
                },
                indent=2,
            )
        )

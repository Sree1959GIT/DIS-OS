"""Local storage acceptance: independent values, atomic faults and exact history."""

import sqlite3
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from pathlib import Path
from typing import Any, cast
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from dis_os.api import Services, create_app
from dis_os.case_service import CaseService
from dis_os.contracts import AuditEvent
from dis_os.council_contracts import CancelCouncil, StartCouncil
from dis_os.council_service import CouncilService
from dis_os.quant_service import QuantitativeService
from dis_os.sqlite_adapters import SQLiteBundle
from dis_os.sqlite_storage import RecordMap, StorageError
from dis_os.storage_cli import backup
from tests.conftest import NOW
from tests.test_case_workflows import (
    Clock,
    canonical,
    headers,
    new_case,
    new_excerpt,
    new_source,
    source_payload,
)
from tests.test_council import finished, propose, start
from tests.test_quant_workflows import calculate_input, create_input, input_payload
from tests.test_stage4a import adaptive, choose, freeze
from tests.test_stage4b import approved, forecast, observation, observe
from tests.test_stage4c import artifacts, release


def services(bundle: SQLiteBundle, clock: Clock) -> Services:
    return Services(
        bundle.identity,
        bundle.registry,
        bundle.audit,
        clock,
        cases=bundle.cases,
        quantitative=bundle.quantitative,
        council=bundle.council,
        decisions=bundle.decisions,
        reviews=bundle.reviews,
        evaluations=bundle.evaluations,
        storage_mode="sqlite",
    )


def client(bundle: SQLiteBundle, clock: Clock) -> TestClient:
    return TestClient(
        create_app(services(bundle, clock)),
        base_url="http://localhost",
        client=("127.0.0.1", 51000),
    )


def counts(bundle: SQLiteBundle) -> tuple[int, ...]:
    return tuple(
        bundle.db.connection.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        for table in ("cases", "audit", "evaluations", "state")
    )


def test_journey_history_and_independent_values_survive_reopen(tmp_path: Path) -> None:
    path = tmp_path / "demo.sqlite3"
    bundle = SQLiteBundle(path)
    clock = Clock()
    with client(bundle, clock) as c:
        case = new_case(c)
        source = canonical(c, case, new_source(c, case))
        excerpt = new_excerpt(c, case, source)
        evidence = [{"record_id": str(excerpt.record.id), "version": 1}]
        claim = c.post(
            f"/api/cases/{case.id}/claims",
            headers=headers(),
            json={"text": "Fictional assumption", "kind": "assumption", "evidence": evidence},
        ).json()["claim"]
        data = input_payload()
        data["evidence"] = evidence
        quant = create_input(c, str(case.id), data)
        result = calculate_input(c, str(case.id), quant)
        # Independently computed: A=.6*80+.4*50=68; B=.6*60+.4*90=72.
        assert {m.name: m.value for m in result.output.metrics} == {
            "A": "68.000000",
            "B": "72.000000",
        }
        plan = propose(
            c,
            case.id,
            evidence=evidence,
            calculations=[{"record_id": str(result.id), "version": 1}],
            adaptive=adaptive(
                "quick", preparation_units=4096, risk_units=4096, verification_units=4096
            ),
        )
        key = str(uuid4())
        run = finished(c, case.id, start(c, case.id, plan, idempotency_key=key)["run"]["id"])
        canonical(c, case, excerpt)
        comparison, comparison_request = freeze(c, case, run)
        selection = choose(c, case, comparison)["record"]
        base = f"/api/cases/{case.id}"
        approval = approved(c, base, selection)
        f = forecast(c, base, selection, "100")
        ep = base + "/evaluations"
        *_, config, report = artifacts(c, ep, "quick")
        activation = release(c, ep, config, report)
        clock.value = NOW + timedelta(days=40)
        observed = observe(c, base, observation(f, "85"))
        original_audit = c.get(base + "/audit", headers=headers("demo-steward")).json()
        original_calculation = c.get(base + f"/calculations/{result.id}", headers=headers()).json()
        original_outcome = c.get(
            base + "/review/records/" + observed["record"]["id"], headers=headers()
        ).json()["record"]
    bundle.close()
    for _ in range(2):
        bundle = SQLiteBundle(path)
        with client(bundle, clock) as c:
            assert (
                c.get(base + f"/calculations/{result.id}", headers=headers()).json()
                == original_calculation
            )
            assert (
                c.get(base + "/claims/" + claim["id"], headers=headers()).json()["claim"][
                    "evidence"
                ]
                == evidence
            )
            linked = c.get(
                base + f"/claims/{claim['id']}/evidence/{excerpt.record.id}?version=1",
                headers=headers(),
            ).json()
            assert (
                linked["excerpt"]["record"]["version"] == 1
                and linked["captured_source"]["record"]["version"] == 4
            )
            assert (
                c.get(base + "/review/records/" + original_outcome["id"], headers=headers()).json()[
                    "record"
                ]
                == original_outcome
            )
            assert (
                c.get(
                    base + "/review/records/" + approval["record"]["id"], headers=headers()
                ).json()["record"]
                == approval["record"]
            )
            assert (
                c.get(
                    ep + "/records/" + activation["summary"]["id"], headers=headers("demo-steward")
                ).json()["record"]
                == activation["record"]
            )
            assert start(c, case.id, plan, idempotency_key=key)["run"]["id"] == run["run"]["id"]
            replay = c.post(base + "/comparisons", headers=headers(), json=comparison_request)
            assert replay.status_code == 201 and replay.json()["record"] == comparison["record"]
            audit = c.get(base + "/audit", headers=headers("demo-steward")).json()
            assert all(event in audit for event in original_audit)
            assert c.get(base, headers=headers("demo-other-tenant")).status_code == 404
        bundle.close()


@pytest.mark.parametrize("after", [False, True])
def test_required_audit_failure_rolls_back_business_and_key(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, after: bool
) -> None:
    bundle = SQLiteBundle(tmp_path / "atomic.sqlite3")
    clock = Clock()
    with client(bundle, clock) as c:
        case = new_case(c)
        ep = f"/api/cases/{case.id}/evaluations"
        before = counts(bundle)
        append = bundle.audit.append

        def fail(event: AuditEvent) -> None:
            if after:
                append(event)
            raise RuntimeError("Injected mandatory audit failure")

        body = {
            "title": "Fictional dataset",
            "forecasts": [],
            "reason": "Atomic fixture",
            "idempotency_key": str(uuid4()),
            "expected_case_version": 1,
        }
        monkeypatch.setattr(bundle.audit, "append", fail)
        with pytest.raises(RuntimeError, match="Injected"):
            c.post(ep + "/datasets", headers=headers(), json=body)
        assert counts(bundle) == before
        monkeypatch.setattr(bundle.audit, "append", append)
        response = c.post(ep + "/datasets", headers=headers(), json=body)
        assert response.status_code == 201
        assert (
            c.post(ep + "/datasets", headers=headers(), json=body).json()["summary"]["id"]
            == response.json()["summary"]["id"]
        )
    bundle.close()


def test_atomic_pointer_fault_and_committed_replay(tmp_path: Path) -> None:
    b = SQLiteBundle(tmp_path / "pointer.sqlite3")
    with client(b, Clock()) as c:
        case = new_case(c)
        ep = f"/api/cases/{case.id}/evaluations"
        *_, config, report = artifacts(c, ep)
        body = {
            "configuration": {"record_id": config["summary"]["id"], "version": 1},
            "report": {"record_id": report["summary"]["id"], "version": 1},
            "expected_active": None,
            "approved": True,
            "expected_case_version": 1,
            "reason": "Atomic fixture activation",
            "idempotency_key": str(uuid4()),
        }
        before = counts(b)
        b.db.connection.execute(
            "CREATE TRIGGER fault_active BEFORE INSERT ON state "
            "WHEN NEW.namespace='active_configuration' "
            "BEGIN SELECT RAISE(ABORT,'injected pointer failure'); END"
        )
        with pytest.raises(sqlite3.IntegrityError, match="injected"):
            c.post(ep + "/activations", headers=headers("demo-steward"), json=body)
        assert counts(b) == before
        b.db.connection.execute("DROP TRIGGER fault_active")
        response = c.post(ep + "/activations", headers=headers("demo-steward"), json=body)
        assert response.status_code == 201
        retained = counts(b)
        replay = c.post(ep + "/activations", headers=headers("demo-steward"), json=body)
        assert replay.json()["summary"]["id"] == response.json()["summary"]["id"]
        assert counts(b)[2:] == retained[2:]
    b.close()


def test_committed_activation_survives_replay_audit_failure(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    b = SQLiteBundle(tmp_path / "committed.sqlite3")
    with client(b, Clock()) as c:
        case = new_case(c)
        ep = f"/api/cases/{case.id}/evaluations"
        *_, config, report = artifacts(c, ep)
        body = {
            "configuration": {"record_id": config["summary"]["id"], "version": 1},
            "report": {"record_id": report["summary"]["id"], "version": 1},
            "expected_active": None,
            "approved": True,
            "expected_case_version": 1,
            "reason": "Explicit committed fixture",
            "idempotency_key": str(uuid4()),
        }
        response = c.post(ep + "/activations", headers=headers("demo-steward"), json=body)
        assert response.status_code == 201
        before = counts(b)
        append = b.audit.append

        def fail_read(event: AuditEvent) -> None:
            if event.action == "evaluation_read":
                raise RuntimeError("Injected postcommit inspection audit failure")
            append(event)

        monkeypatch.setattr(b.audit, "append", fail_read)
        failed = c.post(ep + "/activations", headers=headers("demo-steward"), json=body)
        assert failed.status_code == 503 and "already committed" in failed.text
        assert counts(b) == before
        monkeypatch.setattr(b.audit, "append", append)
        replay = c.post(ep + "/activations", headers=headers("demo-steward"), json=body)
        assert replay.json()["summary"]["id"] == response.json()["summary"]["id"]
        assert counts(b)[2:] == before[2:]
    b.close()


def test_invalid_typed_history_and_incomplete_seed_fail_closed(tmp_path: Path) -> None:
    path = tmp_path / "invalid.sqlite3"
    b = SQLiteBundle(path)
    b.db.connection.execute(
        "INSERT INTO calculations(id,version,tenant,workspace,payload) VALUES (?,?,?,?,?)",
        (
            str(uuid4()),
            1,
            str(UUID(int=1)),
            str(UUID(int=10)),
            '{"private_fixture":"DO-NOT-DISCLOSE"}',
        ),
    )
    b.close()
    with pytest.raises(StorageError) as error:
        SQLiteBundle(path)
    assert "DO-NOT-DISCLOSE" not in str(error.value)
    incomplete = tmp_path / "incomplete.sqlite3"
    b = SQLiteBundle(incomplete)
    b.db.connection.execute("DELETE FROM metadata WHERE key='seeded'")
    b.close()
    with pytest.raises(StorageError):
        SQLiteBundle(incomplete)


def test_exact_decimal_text_units_and_offset_dates(tmp_path: Path) -> None:
    path = tmp_path / "values.sqlite3"
    b = SQLiteBundle(path)
    with client(b, Clock()) as c:
        case = new_case(c)
        data = input_payload()
        data["specification"]["criteria"][0]["weight"] = "0.600000000001"
        data["specification"]["criteria"][1]["weight"] = "0.399999999999"
        quant = create_input(c, str(case.id), data)
        source_data = source_payload()
        source_data.update(
            review_at="2026-11-20T17:30:00+05:30", expires_at="2026-11-23T17:30:00+05:30"
        )
        source = c.post(f"/api/cases/{case.id}/sources", headers=headers(), json=source_data)
        assert source.status_code == 201
        source_id = UUID(source.json()["record"]["id"])
    b.close()
    b = SQLiteBundle(path)
    retained = b.quantitative._inputs[quant.id][0].model_dump(mode="json")
    assert retained["data"]["specification"]["criteria"][0]["weight"] == "0.600000000001"
    assert retained["data"]["specification"]["context"] == {
        "unit": "score",
        "currency": None,
        "horizon_months": 12,
    }
    historical = b.cases._memory[source_id][0].model_dump(mode="json")
    assert historical["freshness"]["review_at"] == "2026-11-20T17:30:00+05:30"
    assert historical["freshness"]["expires_at"] == "2026-11-23T17:30:00+05:30"
    b.close()


def test_bad_configuration_does_not_open_operator_storage(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path = tmp_path / "not-created.sqlite3"
    monkeypatch.setenv("DIS_OS_STORAGE", "sqlite")
    monkeypatch.setenv("DIS_OS_DATA_PATH", str(path))
    monkeypatch.setenv("DIS_OS_WEB_ORIGIN", "https://not-loopback.invalid")
    with pytest.raises(RuntimeError, match="loopback"):
        create_app()
    assert not path.exists()
    monkeypatch.delenv("DIS_OS_WEB_ORIGIN")
    monkeypatch.setenv("DIS_OS_STORAGE", "unknown")
    with pytest.raises(RuntimeError, match="memory or sqlite"):
        create_app()
    assert not path.exists()


def test_backup_closes_owned_connections(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    path = tmp_path / "source.sqlite3"
    b = SQLiteBundle(path)
    b.close()
    opened: list[sqlite3.Connection] = []
    connect = sqlite3.connect

    def tracked(*args: Any, **kwargs: Any) -> sqlite3.Connection:
        connection = cast(sqlite3.Connection, connect(*args, **kwargs))
        opened.append(connection)
        return connection

    monkeypatch.setattr(sqlite3, "connect", tracked)
    backup(path, tmp_path / "copy.sqlite3")
    assert len(opened) == 2
    for connection in opened:
        with pytest.raises(sqlite3.ProgrammingError, match="closed"):
            connection.execute("SELECT 1")


def test_postcommit_notification_failure_is_truthful(tmp_path: Path) -> None:
    b = SQLiteBundle(tmp_path / "notification.sqlite3")

    def fail() -> None:
        raise RuntimeError("Injected postcommit notification failure")

    with pytest.raises(StorageError, match="Write committed"):
        with b.db.transaction():
            b.db.connection.execute("INSERT INTO metadata VALUES ('commit_probe','accepted')")
            b.db.after_commit(fail)
    assert b.db.connection.execute(
        "SELECT value FROM metadata WHERE key='commit_probe'"
    ).fetchone() == ("accepted",)
    b.close()


def test_caught_nested_denial_retains_only_denial_audit(tmp_path: Path) -> None:
    b = SQLiteBundle(tmp_path / "nested.sqlite3")
    original = next(iter(b.audit.events.values()))
    denied = original.model_copy(
        update={
            "id": uuid4(),
            "action": "access_denied",
            "outcome": "denied",
            "reason": "Historical reference unavailable",
        }
    )
    allowed = original.model_copy(update={"id": uuid4()})
    with b.db.transaction():
        try:
            with b.db.transaction():
                b.audit.append(allowed)
                b.audit.append(denied)
                raise PermissionError("Caught scoped historical denial")
        except PermissionError:
            pass
    assert denied.id in b.audit.events and allowed.id not in b.audit.events
    b.close()


def test_concurrent_case_cas_and_denial_audit(tmp_path: Path) -> None:
    b = SQLiteBundle(tmp_path / "concurrent.sqlite3")
    with client(b, Clock()) as c:
        case = new_case(c)
        data = {
            "title": case.title,
            "question": case.question,
            "options": list(case.options),
            "constraints": list(case.constraints),
            "expected_version": 1,
            "reason": "Concurrent fixture revision",
            "access_class": "internal",
        }
        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [
                pool.submit(c.put, f"/api/cases/{case.id}", headers=headers(), json=data)
                for _ in range(2)
            ]
            assert sorted(f.result().status_code for f in futures) == [200, 409]
        assert len(b.cases._cases[case.id]) == 2
        assert any(e.outcome == "denied" for e in b.audit.events.values())
        assert (
            c.put(f"/api/cases/{case.id}", headers=headers("demo-viewer"), json=data).status_code
            == 403
        )
    b.close()


def test_backup_restore_corrupt_incompatible_and_owner(tmp_path: Path) -> None:
    path = tmp_path / "original.sqlite3"
    b = SQLiteBundle(path)
    with client(b, Clock()) as c:
        case = new_case(c)
    destination = tmp_path / "backup.sqlite3"
    backup(path, destination)  # online backup while original owner remains alive
    with pytest.raises(FileExistsError):
        backup(path, destination)
    with pytest.raises(StorageError, match="owned"):
        SQLiteBundle(path)
    b.close()
    restored = SQLiteBundle(destination)
    assert restored.cases._cases[case.id][0] == case
    restored.close()
    for name, content in [("corrupt", b"not a database"), ("empty", b"")]:
        p = tmp_path / name
        p.write_bytes(content)
        with pytest.raises(StorageError):
            SQLiteBundle(p)
        assert p.read_bytes() == content
    with sqlite3.connect(destination) as db:
        db.execute("PRAGMA user_version=999")
    before = destination.read_bytes()
    with pytest.raises(StorageError):
        SQLiteBundle(destination)
    assert destination.read_bytes() == before


def test_bounded_external_lock_and_append_only(tmp_path: Path) -> None:
    b = SQLiteBundle(tmp_path / "locked.sqlite3")
    with sqlite3.connect(b.db.path, timeout=0.05) as other:
        other.execute("BEGIN IMMEDIATE")
        started = time.monotonic()
        with pytest.raises(StorageError, match="busy"):
            with b.db.transaction():
                pass
        assert 1 < time.monotonic() - started < 4
        other.rollback()
    with pytest.raises(sqlite3.IntegrityError, match="Immutable"):
        b.db.connection.execute("DELETE FROM audit")
    b.close()


def test_interrupted_start_reservations_and_replay(tmp_path: Path) -> None:
    path = tmp_path / "interrupted.sqlite3"
    b = SQLiteBundle(path)
    clock = Clock()
    with client(b, clock) as c:
        case = new_case(c)
        plan = propose(c, case.id)
    actor = b.identity.authenticate("demo-analyst")
    assert actor
    service = CouncilService(
        CaseService(b.cases, b.audit, clock),
        QuantitativeService(CaseService(b.cases, b.audit, clock), b.quantitative),
        b.council,
    )
    request = StartCouncil(
        expected_team_version=1,
        approved=True,
        idempotency_key=uuid4(),
        reason="Approved fictional interrupted run",
    )
    state, created = service.approve(actor, case.id, UUID(plan["id"]), request)
    assert created
    service.change(
        actor, state, "Attempt reserved before interruption", status="running", token_units=1024
    )
    old = state.record
    b.close()

    b = SQLiteBundle(path)
    recovered = b.council._runs[old.id].record
    assert recovered.status == "failed" and recovered.verification_status == "interrupted"
    assert recovered.token_units == 1024 and not recovered.outputs and recovered.advisor is None
    assert recovered.team == old.team and recovered.events[:-1] == old.events
    retained_key = b.council.key(actor, case.id, request.idempotency_key)
    assert retained_key is not None and retained_key[1] == old.id
    assert b.council.approved(recovered.team)
    assert list(RecordMap[AuditEvent](b.db, "audit", AuditEvent).values())[-1].actor_id == UUID(
        int=9000
    )
    b.close()


def test_rejected_cancel_restores_durable_record_and_live_signal(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    b = SQLiteBundle(tmp_path / "cancel.sqlite3")
    clock = Clock()
    with client(b, clock) as c:
        case = new_case(c)
        plan = propose(c, case.id)
    actor = b.identity.authenticate("demo-analyst")
    assert actor
    cases = CaseService(b.cases, b.audit, clock)
    service = CouncilService(cases, QuantitativeService(cases, b.quantitative), b.council)
    state, _ = service.approve(
        actor,
        case.id,
        UUID(plan["id"]),
        StartCouncil(
            expected_team_version=1,
            approved=True,
            idempotency_key=uuid4(),
            reason="Explicit fixture approval",
        ),
    )
    original = state.record
    before = counts(b)
    append = b.audit.append

    def fail_read(event: AuditEvent) -> None:
        if event.action == "council_run_read":
            raise RuntimeError("Injected cancellation response-audit failure")
        append(event)

    monkeypatch.setattr(b.audit, "append", fail_read)
    request = CancelCouncil(expected_control_version=1, reason="Cancel fictional pending work")
    with pytest.raises(RuntimeError, match="Injected"):
        service.cancel(actor, case.id, state.record.id, request)
    assert state.record == original and not state.cancellation.is_set()
    assert b.council.retained[state.record.id] == original and counts(b) == before
    monkeypatch.setattr(b.audit, "append", append)
    assert service.cancel(actor, case.id, state.record.id, request).run.status == "cancelled"
    assert state.cancellation.is_set()
    b.close()

"""Offline boundary checks. All native provider transport is prohibited."""

import asyncio
import json
import sqlite3
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any
from uuid import UUID, uuid4

import httpx2
import pytest
from fastapi.testclient import TestClient

from dis_os.api import Services, create_app
from dis_os.case_contracts import CaseInput, ClaimInput
from dis_os.case_service import CaseService, WorkflowError
from dis_os.case_store import InMemoryCases
from dis_os.contracts import Principal, Role, utc_now
from dis_os.groq_contracts import MODEL, BAApproval, BACancel, BAPreviewRequest
from dis_os.groq_provider import (
    Allocation,
    GroqBA,
    GroqConfig,
    GroqFailure,
    create_allocation,
)
from dis_os.groq_service import BusinessAnalyst
from dis_os.ports import AuditStore
from dis_os.seed import seed_adapters
from dis_os.sqlite_adapters import SQLiteBundle


@pytest.fixture(autouse=True)
def offline(monkeypatch: pytest.MonkeyPatch) -> None:
    def deny(*args: Any, **kwargs: Any) -> Any:
        raise AssertionError("Native provider networking prohibited")

    monkeypatch.setattr(httpx2.HTTPTransport, "handle_request", deny)
    monkeypatch.setattr(httpx2.AsyncHTTPTransport, "handle_async_request", deny)
    monkeypatch.delenv("DIS_OS_GROQ_CONFIG", raising=False)
    monkeypatch.setenv("GROQ_API_KEY", "offline-fictional-test-key")


def result() -> dict[str, Any]:
    return {
        "options": [
            {"option": 0, "benefits": [0], "risks": [1], "assumptions": [0]},
            {"option": 1, "benefits": [1], "risks": [0], "assumptions": [0]},
        ],
        "questions": ["cost", "capacity", "evidence"],
    }


def envelope(output: dict[str, Any] | None = None) -> dict[str, Any]:
    return {
        "model": MODEL,
        "choices": [
            {
                "finish_reason": "stop",
                "message": {
                    "role": "assistant",
                    "content": json.dumps(result() if output is None else output),
                },
            }
        ],
        "usage": {
            "prompt_tokens": 100,
            "completion_tokens": 50,
            "total_tokens": 150,
            "prompt_time": 0.02,
            "completion_time": 0.04,
            "queue_time": 0.01,
            "total_time": 0.07,
        },
    }


def provider(tmp_path: Path, response: dict[str, Any] | None = None, status: int = 200) -> GroqBA:
    ledger = tmp_path / f"allocation-{uuid4()}.sqlite"
    create_allocation(ledger)

    def respond(request: httpx2.Request) -> httpx2.Response:
        assert str(request.url) == "https://api.groq.com/openai/v1/chat/completions"
        assert request.method == "POST"
        with sqlite3.connect(ledger) as db:
            assert db.execute("SELECT count(*) FROM reservations").fetchone()[0] > 0
        body = json.loads(request.content)
        assert body["include_reasoning"] is False and "tools" not in body
        assert body["response_format"]["json_schema"]["strict"] is True
        assert "tenant_id" not in body["messages"][1]["content"]
        return httpx2.Response(status, json=envelope() if response is None else response)

    return GroqBA(
        GroqConfig(enabled=True, verified_free_account=True, allocation_path=str(ledger)),
        httpx2.MockTransport(respond),
    )


def setup(p: GroqBA, db: SQLiteBundle | None = None) -> tuple[BusinessAnalyst, Principal, UUID]:
    audit: AuditStore
    if db:
        audit, cases = db.audit, db.cases
    else:
        _, _, audit = seed_adapters(utc_now())
        cases = InMemoryCases(audit)
    service = CaseService(cases, audit, utc_now)
    actor = Principal(
        subject_id=UUID(int=100),
        tenant_id=UUID(int=1),
        workspace_id=UUID(int=10),
        role=Role.STEWARD,
    )
    case = service.create_case(
        actor,
        CaseInput(
            title="Fictional workshop",
            question="Build in-house or use a vendor?",
            options=("In-house", "Vendor"),
            constraints=("Control matters", "Staffing capacity is unknown"),
        ),
    )
    service.add_claim(
        actor, case.id, ClaimInput(text="Staff can learn the process", kind="assumption")
    )
    return BusinessAnalyst(service, p, db.db if db else None), actor, case.id


def approval(record: Any) -> BAApproval:
    return BAApproval(
        expected_version=record.version,
        digest=record.digest,
        fictional_data=True,
        consent_to_groq=True,
        reason="Fictional comparison explicitly approved",
    )


def test_preview_approve_history_replay_and_viewer(tmp_path: Path) -> None:
    service, actor, case = setup(provider(tmp_path))
    record = service.preview(actor, case, BAPreviewRequest(expected_case_version=1))
    completed = asyncio.run(service.approve(actor, case, record.id, approval(record)))
    assert completed.status == "completed" and completed.verification == "passed"
    assert completed.output and completed.output.options[1].risks == (0,)
    assert completed.diagnostics.prompt_tokens == 100
    assert completed.diagnostics.total_tokens == 150
    assert completed.diagnostics.prompt_seconds == 0.02
    assert completed.diagnostics.total_seconds == 0.07
    assert service.provider.config
    with sqlite3.connect(service.provider.config.allocation_path) as db:
        assert db.execute("SELECT id,run_id FROM reservations").fetchall() == [
            (completed.diagnostics.reservation, str(record.id))
        ]
    assert completed.factual_support_eligible is False
    viewer = actor.model_copy(update={"role": Role.VIEWER})
    assert service.history(viewer, case).records[0] == completed
    with pytest.raises(WorkflowError):
        service.preview(viewer, case, BAPreviewRequest(expected_case_version=1))
    with pytest.raises(WorkflowError):
        asyncio.run(service.approve(actor, case, record.id, approval(record)))
    with pytest.raises(WorkflowError):
        service.history(actor.model_copy(update={"tenant_id": uuid4()}), case)
    with pytest.raises(WorkflowError):
        service.history(actor.model_copy(update={"workspace_id": uuid4()}), case)
    with pytest.raises(WorkflowError):
        service.get(actor, uuid4(), record.id)


@pytest.mark.parametrize(
    "bad",
    [
        "reference",
        "coverage",
        "prose",
        "usage",
        "thinking",
        "redirect",
        "malformed",
        "timing",
        "total",
        "excess_completion",
    ],
)
def test_provider_and_server_reject_unsafe_content(tmp_path: Path, bad: str) -> None:
    raw = envelope()
    output = result()
    status = 200
    if bad == "reference":
        output["options"][0]["benefits"] = [99]
    if bad == "coverage":
        output["options"] = [output["options"][0]]
    if bad == "prose":
        output["facts"] = "Invented factual claim"
    raw["choices"][0]["message"]["content"] = json.dumps(output)
    if bad == "usage":
        raw["usage"]["completion_tokens"] = -1
    if bad == "timing":
        raw["usage"]["total_time"] = -0.01
    if bad == "total":
        raw["usage"]["total_tokens"] = 149
    if bad == "excess_completion":
        raw["usage"]["completion_tokens"] = 513
        raw["usage"]["total_tokens"] = 613
    if bad == "thinking":
        raw["choices"][0]["message"]["reasoning"] = "SENTINEL_HIDDEN_REASONING"
    if bad == "redirect":
        status = 302
    if bad == "malformed":
        raw = {"private": "SENTINEL_RAW_SECRET"}
    p = provider(tmp_path, raw, status)
    service, actor, case = setup(p)
    record = service.preview(actor, case, BAPreviewRequest(expected_case_version=1))
    failed = asyncio.run(service.approve(actor, case, record.id, approval(record)))
    assert failed.status == "failed" and failed.output is None and failed.verification == "failed"
    assert "SENTINEL" not in failed.model_dump_json()
    assert p.config
    with sqlite3.connect(p.config.allocation_path) as db:
        assert db.execute("SELECT count(*) FROM reservations").fetchone() == (1,)


def test_shared_allocation_exhaustion_and_missing_corrupt_state(tmp_path: Path) -> None:
    path = tmp_path / "shared.sqlite"
    create_allocation(path)

    def reserve(_: int) -> bool:
        try:
            Allocation(path).reserve()
            return True
        except GroqFailure:
            return False

    with ThreadPoolExecutor(max_workers=4) as pool:
        assert sum(pool.map(reserve, range(16))) == 8
    with pytest.raises(GroqFailure, match="exhausted"):
        Allocation(path).reserve()
    with pytest.raises(FileExistsError):
        create_allocation(path)
    missing = tmp_path / "missing.sqlite"
    with pytest.raises(GroqFailure):
        Allocation(missing).reserve()
    assert not missing.exists()
    corrupt = tmp_path / "corrupt.sqlite"
    corrupt.write_bytes(b"not sqlite")
    with pytest.raises(GroqFailure):
        Allocation(corrupt).reserve()
    Allocation(path).halt()
    with pytest.raises(GroqFailure):
        Allocation(path).reserve()


def test_input_revision_invalidates_approval_and_audit_failure_is_atomic(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    service, actor, case = setup(provider(tmp_path))
    record = service.preview(actor, case, BAPreviewRequest(expected_case_version=1))
    service.cases.add_claim(actor, case, ClaimInput(text="New assumption", kind="assumption"))
    with pytest.raises(WorkflowError):
        asyncio.run(service.approve(actor, case, record.id, approval(record)))
    assert service.get(actor, case, record.id).status == "preview"
    before = len(service.records)

    def fail(*args: Any) -> None:
        raise OSError("offline required audit fault")

    monkeypatch.setattr(service.cases.audit, "append", fail)
    with pytest.raises(OSError):
        service.preview(actor, case, BAPreviewRequest(expected_case_version=1))
    assert len(service.records) == before


def test_durable_history_and_interrupted_restart(tmp_path: Path) -> None:
    path = tmp_path / "fictional.sqlite"
    db = SQLiteBundle(path)
    service, actor, case = setup(provider(tmp_path), db)
    record = service.preview(actor, case, BAPreviewRequest(expected_case_version=1))
    done = asyncio.run(service.approve(actor, case, record.id, approval(record)))
    pending = service.preview(actor, case, BAPreviewRequest(expected_case_version=1))
    with service.cases.store.transaction():
        service.save(actor, pending.model_copy(update={"version": 2, "status": "pending"}))
    db.close()
    reopened = SQLiteBundle(path)
    recovered = BusinessAnalyst(
        CaseService(reopened.cases, reopened.audit, utc_now), GroqBA(), reopened.db
    )
    records = recovered.history(actor, case).records
    assert records[0] == done
    assert records[1].status == "interrupted" and records[1].output is None
    assert records[1].diagnostics.dispatch_attempted is None
    assert records[1].diagnostics.stage == "interrupted_dispatch_unknown"
    assert recovered.records[pending.id, 2].status == "pending"
    reopened.close()


def test_default_api_disabled_no_demo_fallback(services: Services) -> None:
    with TestClient(
        create_app(services), base_url="http://localhost", client=("127.0.0.1", 50000)
    ) as client:
        headers = {"Authorization": "Bearer demo-steward"}
        case = client.post(
            "/api/cases",
            headers=headers,
            json={"title": "Fictional", "question": "Which option?", "options": ["A", "B"]},
        ).json()
        path = f"/api/cases/{case['id']}/business-analyst"
        assert client.get(path, headers=headers).json()["available"] is False
        r = client.post(path, headers=headers, json={"expected_case_version": 1}).json()
        assert (
            client.post(
                path + f"/{r['id']}/approve",
                headers=headers,
                json=approval(type("Record", (), r)).model_dump(mode="json"),
            ).status_code
            == 503
        )
        assert client.get(path).status_code == 401


def test_cancelled_late_transport_never_releases_and_retains_dispatch(tmp_path: Path) -> None:
    async def run() -> None:
        p = provider(tmp_path)
        service, actor, case = setup(p)
        entered = asyncio.Event()

        async def held(request: httpx2.Request) -> httpx2.Response:
            entered.set()
            try:
                await asyncio.Event().wait()
            except asyncio.CancelledError:
                return httpx2.Response(200, json=envelope())
            return httpx2.Response(200, json=envelope())

        p.transport = httpx2.MockTransport(held)
        record = service.preview(actor, case, BAPreviewRequest(expected_case_version=1))
        pending = asyncio.create_task(service.approve(actor, case, record.id, approval(record)))
        await entered.wait()
        service.cancel(
            actor, case, record.id, BACancel(expected_version=2, reason="Explicit cancel")
        )
        final = await pending
        assert final.status == "cancelled" and final.output is None
        assert final.verification == "interrupted"
        assert final.diagnostics.dispatch_attempted is True
        assert final.diagnostics.stage == "withheld"
        assert p.config
        with pytest.raises(GroqFailure):
            Allocation(Path(p.config.allocation_path)).reserve()

    asyncio.run(run())


def test_process_shared_reservations_and_abrupt_exit_remain_spent(tmp_path: Path) -> None:
    path = tmp_path / "processes.sqlite"
    create_allocation(path)
    source = """import sys,os
from pathlib import Path
from dis_os.groq_provider import Allocation,GroqFailure
s=Allocation(Path(sys.argv[1]));n=0
for _ in range(4):
 try:s.reserve();n+=1
 except GroqFailure:pass
print(n)
"""
    children = [
        subprocess.Popen(
            [sys.executable, "-c", source, str(path)],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        for _ in range(3)
    ]
    counts = []
    for child in children:
        out, err = child.communicate(timeout=20)
        assert child.returncode == 0, err
        counts.append(int(out))
    assert sum(counts) <= 8
    with sqlite3.connect(path) as db:
        assert db.execute("SELECT count(*) FROM reservations").fetchone() == (sum(counts),)
    while True:
        try:
            Allocation(path).reserve()
        except GroqFailure:
            break
    with sqlite3.connect(path) as db:
        assert db.execute("SELECT count(*) FROM reservations").fetchone() == (8,)
    interrupted = tmp_path / "interrupted.sqlite"
    create_allocation(interrupted)
    abrupt = (
        "from dis_os.groq_provider import Allocation;from pathlib import Path;import sys,os;"
        "Allocation(Path(sys.argv[1])).reserve();os._exit(17)"
    )
    assert (
        subprocess.run([sys.executable, "-c", abrupt, str(interrupted)], timeout=20).returncode
        == 17
    )
    with sqlite3.connect(interrupted) as db:
        assert db.execute("SELECT count(*) FROM reservations").fetchone() == (1,)
    Allocation(interrupted).reserve()
    with sqlite3.connect(interrupted) as db:
        assert db.execute("SELECT count(*) FROM reservations").fetchone() == (2,)


def test_same_application_request_cannot_reserve_after_application_restore(tmp_path: Path) -> None:
    path = tmp_path / "restore-replay.sqlite"
    create_allocation(path)
    request_id = str(uuid4())
    Allocation(path).reserve(request_id)
    with pytest.raises(GroqFailure):
        Allocation(path).reserve(request_id)
    with sqlite3.connect(path) as db:
        assert db.execute("SELECT run_id FROM reservations").fetchall() == [(request_id,)]


def test_access_revocation_during_provider_wait_withholds_and_interrupts(tmp_path: Path) -> None:
    async def run() -> None:
        p = provider(tmp_path)
        service, actor, case_id = setup(p)
        entered, release = asyncio.Event(), asyncio.Event()

        async def held(request: httpx2.Request) -> httpx2.Response:
            entered.set()
            await release.wait()
            return httpx2.Response(200, json=envelope())

        p.transport = httpx2.MockTransport(held)
        record = service.preview(actor, case_id, BAPreviewRequest(expected_case_version=1))
        pending = asyncio.create_task(service.approve(actor, case_id, record.id, approval(record)))
        await entered.wait()
        old = service.cases.require_case(actor, case_id)
        updated = old.model_copy(update={"version": 2, "allowed_roles": (Role.ANALYST,)})
        service.cases.store.save_case(
            actor,
            updated,
            service.cases.event(
                actor,
                "case_updated",
                case_id,
                case_id,
                2,
                reason="Fixture revokes role while awaiting provider",
            ),
        )
        release.set()
        with pytest.raises(WorkflowError):
            await pending
        latest = next(r for r in service.latest() if r.id == record.id)
        assert latest.status == "interrupted" and latest.output is None
        assert latest.verification == "interrupted"

    asyncio.run(run())


def test_timeout_consumes_and_halts_no_retry(tmp_path: Path) -> None:
    async def run() -> None:
        p = provider(tmp_path)

        async def slow(request: httpx2.Request) -> httpx2.Response:
            await asyncio.sleep(2)
            return httpx2.Response(200, json=envelope())

        p.transport = httpx2.MockTransport(slow)
        service, actor, case = setup(p)
        record = service.preview(actor, case, BAPreviewRequest(expected_case_version=1))
        final = await service.approve(actor, case, record.id, approval(record))
        assert final.status == "failed" and final.output is None
        assert p.config
        with sqlite3.connect(p.config.allocation_path) as db:
            assert db.execute("SELECT count(*) FROM reservations").fetchone() == (1,)
            assert db.execute("SELECT halted FROM allocation").fetchone() == (1,)

    asyncio.run(run())

"""Offline HTTP-only pilot regression tests. Never contact Ollama in CI."""

import asyncio
import hashlib
import json
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from pathlib import Path
from typing import Any
from unittest.mock import patch

import httpx2
import pytest

from dis_os.council_contracts import Specialist, SpecialistOutput
from dis_os.ollama_allocation import AllocationFailure, AllocationStore, create_allocation
from dis_os.ollama_benchmark import TASKS, expected_properties, task_input
from dis_os.ollama_provider import OllamaConfig, OllamaSpecialist, PilotFailure
from dis_os.specialists import ASSUMPTION_TEXT


@pytest.fixture(autouse=True)
def prohibit_provider_network(monkeypatch: pytest.MonkeyPatch) -> None:
    def denied(*args: Any, **kwargs: Any) -> Any:
        raise AssertionError("Provider network transport prohibited in offline pilot tests")

    monkeypatch.setattr(httpx2.HTTPTransport, "handle_request", denied)
    monkeypatch.setattr(httpx2.AsyncHTTPTransport, "handle_async_request", denied)


def test_untrusted_model_label_cannot_bypass_server_factual_verifier() -> None:
    from dis_os.adapters import InMemoryAudit
    from dis_os.case_service import CaseService
    from dis_os.case_store import InMemoryCases
    from dis_os.contracts import Principal, Role
    from dis_os.council_contracts import CouncilSnapshot
    from dis_os.council_verifier import verify_output

    request = task_input(0)
    assert request.case is not None
    actor = Principal(
        subject_id=request.case.owner_id,
        tenant_id=request.case.tenant_id,
        workspace_id=request.case.workspace_id,
        role=Role.ANALYST,
    )
    audit = InMemoryAudit()
    now = request.case.created_at
    service = CaseService(InMemoryCases(audit), audit, lambda: now)
    snapshot = CouncilSnapshot(
        case=request.case,
        evidence=(),
        calculations=(),
        user_assumptions=(),
        captured_at=request.case.created_at,
    )
    raw = SpecialistOutput(
        schema_version="1.1",
        specialist=Specialist.BUSINESS,
        explanation="untrusted_local_model_review",
    ).model_dump(mode="json")
    assert verify_output(service, actor, snapshot, Specialist.BUSINESS, raw)[0] is not None
    raw["claims"] = [
        {"id": "forged", "statement": "Synthetic text is authoritative", "citations": []}
    ]
    output, issues = verify_output(service, actor, snapshot, Specialist.BUSINESS, raw)
    assert output is None
    assert {i.code for i in issues} >= {"invalid_contract", "unsupported_claim"}
    # An Advisor cannot restore content absent from the verified allow-list.
    raw["specialist"] = "advisor"
    assert verify_output(service, actor, snapshot, Specialist.ADVISOR, raw, approved=())[0] is None


def test_benchmark_journal_refuses_reuse_and_stops_uncertain_compute(tmp_path: Path) -> None:
    from dis_os.ollama_benchmark import benchmark
    from dis_os.ollama_provider import UncertainCompute

    calls = []

    async def uncertain(
        self: Any, request: Any, cancel: Any, reserve: Any, observation: Any
    ) -> Any:
        reserve()
        calls.append(request)
        raise UncertainCompute("deadline")

    target = tmp_path / "fictional.jsonl"
    with patch.object(OllamaSpecialist, "measure", uncertain):
        asyncio.run(benchmark(config(), target))
        with pytest.raises(FileExistsError):
            asyncio.run(benchmark(config(), target))
    rows = [json.loads(line) for line in target.read_text().splitlines()]
    assert len(calls) == 1
    assert [r["event"] for r in rows] == ["attempt_reserved", "result"]
    assert rows[-1]["remote_compute_unknown"] is True


ORIGIN = "http://ollama.invalid:11434"
DIGEST = "a" * 64
TEST_LEDGERS = tempfile.TemporaryDirectory(prefix="ollama-offline-ledgers-")
LEDGER_COUNT = 0


def config(**options: Any) -> OllamaConfig:
    global LEDGER_COUNT
    LEDGER_COUNT += 1
    ledger = Path(TEST_LEDGERS.name) / f"ledger-{LEDGER_COUNT}.sqlite"
    create_allocation(
        ledger,
        "offline-test-authorization",
        hashlib.sha256(ORIGIN.encode()).hexdigest(),
        DIGEST,
        12,
    )
    with patch(
        "dis_os.ollama_provider.APPROVED_ORIGIN_SHA256", hashlib.sha256(ORIGIN.encode()).hexdigest()
    ):
        return OllamaConfig(
            enabled=True,
            endpoint=ORIGIN,
            model="qwen3:8b",
            model_digest=DIGEST,
            allocation_path=str(ledger),
            **options,
        )


def envelope(**changes: Any) -> dict[str, Any]:
    output = SpecialistOutput(
        schema_version="1.1",
        specialist=Specialist.BUSINESS,
        explanation="untrusted_local_model_review",
    ).model_dump(mode="json")
    return {
        "model": "qwen3:8b",
        "message": {"role": "assistant", "content": json.dumps(output)},
        "done": True,
        "done_reason": "stop",
        "total_duration": 100,
        "load_duration": 10,
        "prompt_eval_duration": 20,
        "eval_duration": 70,
        "prompt_eval_count": 30,
        "eval_count": 40,
        **changes,
    }


def transport(reply: dict[str, Any], status: int = 200) -> httpx2.MockTransport:
    def respond(request: httpx2.Request) -> httpx2.Response:
        assert str(request.url).startswith(ORIGIN + "/api/")
        if request.url.path == "/api/tags":
            return httpx2.Response(200, json={"models": [{"name": "qwen3:8b", "digest": DIGEST}]})
        assert request.url.path == "/api/chat"
        sent = json.loads(request.content)
        assert sent["think"] is False and sent["stream"] is False
        assert "keep_alive" not in sent and "tools" not in sent
        return httpx2.Response(status, content=json.dumps(reply).encode())

    return httpx2.MockTransport(respond)


def test_default_disabled_and_exact_endpoint_model_opt_in() -> None:
    with pytest.raises(PilotFailure, match="disabled"):
        asyncio.run(OllamaSpecialist().execute(task_input(0), asyncio.Event()))
    for endpoint in (
        "https://evil.invalid",
        ORIGIN,
        "http://localhost:11434",
        "http://user:pass@evil.invalid",
    ):
        with pytest.raises(ValueError, match="origin"):
            OllamaConfig(enabled=True, endpoint=endpoint)
    with pytest.raises(ValueError, match="boolean"):
        OllamaConfig(enabled="false")  # type: ignore[arg-type]
    for value in (float("nan"), 61, -1):
        with pytest.raises(ValueError, match="limits"):
            config(timeout_seconds=value)
    with patch(
        "dis_os.ollama_provider.APPROVED_ORIGIN_SHA256", hashlib.sha256(ORIGIN.encode()).hexdigest()
    ):
        with pytest.raises(ValueError, match="model"):
            replace(config(), model="custom-model")


def test_valid_contract_usage_and_no_reasoning_storage() -> None:
    provider = OllamaSpecialist(config(), transport(envelope()))
    reply = asyncio.run(provider.execute(task_input(0), asyncio.Event()))
    assert reply.reported_token_units == 70
    assert reply.payload["schema_version"] == "1.1"
    assert provider.last_observation["load_duration"] == 10
    assert provider.last_observation["unexpected_thinking"] is False


@pytest.mark.parametrize(
    "change",
    [
        {"done": False},
        {"done_reason": "length"},
        {"model": "other"},
        {"message": {"role": "assistant", "content": "{"}},
        {"message": {"role": "assistant", "content": "{}"}},
        {"message": {"role": "assistant", "content": "{}", "thinking": "PRIVATE_DO_NOT_STORE"}},
        {"eval_count": -1},
        {"total_duration": float("nan")},
    ],
)
def test_malformed_truncated_thinking_and_usage_fail_closed(change: dict[str, Any]) -> None:
    provider = OllamaSpecialist(config(), transport(envelope(**change)))
    with pytest.raises(PilotFailure, match="validation"):
        asyncio.run(provider.execute(task_input(0), asyncio.Event()))
    assert "PRIVATE_DO_NOT_STORE" not in json.dumps(provider.last_observation)


@pytest.mark.parametrize("status", [302, 429, 500, 503])
def test_redirect_overload_and_server_failure_never_retry(status: int) -> None:
    provider = OllamaSpecialist(config(), transport(envelope(), status))
    with pytest.raises(PilotFailure, match="no retry"):
        asyncio.run(provider.execute(task_input(0), asyncio.Event()))
    assert provider.last_observation["attempt"] == 1
    assert provider.last_observation["generation_http_status"] == status
    assert provider.last_observation["generation_dispatched"] is True
    assert provider.last_observation["failure_code"] == f"Ollama HTTP status {status}; no retry"


def test_digest_mismatch_and_oversized_body() -> None:
    for response in (
        httpx2.Response(200, json={"models": []}),
        httpx2.Response(200, content=b"x" * 65537),
    ):
        provider = OllamaSpecialist(
            config(), httpx2.MockTransport(lambda _, response=response: response)
        )
        with pytest.raises(PilotFailure):
            asyncio.run(provider.execute(task_input(0), asyncio.Event()))
        assert provider.last_observation["generation_dispatched"] is False


def test_nested_domain_and_role_denial_before_network() -> None:
    provider = OllamaSpecialist(config(), transport(envelope()))
    request = task_input(0)
    with pytest.raises(PilotFailure, match="Business Analyst"):
        asyncio.run(
            provider.execute(
                request.model_copy(
                    update={
                        "member": request.member.model_copy(
                            update={"specialist": Specialist.ADVISOR}
                        )
                    }
                ),
                asyncio.Event(),
            )
        )
    # Deliberately malformed nested tagged content tests the recursive guard itself.
    request = request.model_copy(update={"case": {"domain": "quantitative_lineage"}})
    with pytest.raises(ValueError, match="domain denied"):
        asyncio.run(provider.execute(request, asyncio.Event()))
    assert provider.allocation is not None and provider.allocation.remaining() == 12


def test_timeout_cancellation_and_late_reply_withheld() -> None:
    async def run() -> None:
        async def slow(_: httpx2.Request) -> httpx2.Response:
            await asyncio.sleep(1)
            return httpx2.Response(200, json={})

        provider = OllamaSpecialist(config(timeout_seconds=0.01), httpx2.MockTransport(slow))
        with pytest.raises(PilotFailure, match="deadline"):
            await provider.execute(task_input(0), asyncio.Event())
        cancellation = asyncio.Event()

        async def late(_: httpx2.Request) -> httpx2.Response:
            cancellation.set()
            try:
                await asyncio.sleep(1)
            except asyncio.CancelledError:
                return httpx2.Response(200, json={"models": []})
            return httpx2.Response(200, json={})

        provider = OllamaSpecialist(config(), httpx2.MockTransport(late))
        with pytest.raises(asyncio.CancelledError):
            await provider.execute(task_input(0), cancellation)
        assert provider.last_observation["outcome"] == "cancelled_withheld"
        assert provider.last_observation["attempt"] == 1

    asyncio.run(run())


def test_twelve_request_cap_and_independent_expected_properties() -> None:
    async def run() -> None:
        provider = OllamaSpecialist(config(), transport(envelope()))
        for _ in range(12):
            await provider.execute(task_input(0), asyncio.Event())
        with pytest.raises(PilotFailure, match="allowance"):
            await provider.execute(task_input(0), asyncio.Event())

    asyncio.run(run())
    assert len(TASKS) == 6
    raw = SpecialistOutput(
        schema_version="1.1",
        explanation="untrusted_local_model_review",
        specialist=Specialist.BUSINESS,
    ).model_dump(mode="json")
    assert expected_properties(0, raw)["no_factual_claims"]
    assert not expected_properties(0, raw)["required_template"]
    raw["assumptions"] = [
        {"id": "a", "label": "explicit_assumption", "text": ASSUMPTION_TEXT, "user_claim": None}
    ]
    assert expected_properties(3, raw)["explicit_assumption_present"]


def test_allocation_shared_across_journals_and_adapter_instances(tmp_path: Path) -> None:
    cfg = config()
    calls: list[str] = []

    def mock(request: httpx2.Request) -> httpx2.Response:
        calls.append(request.method)
        if request.method == "GET":
            return httpx2.Response(
                200, json={"models": [{"name": cfg.model, "digest": cfg.model_digest}]}
            )
        return httpx2.Response(200, json=envelope())

    class OfflineSpecialist(OllamaSpecialist):
        def __init__(self, configured: OllamaConfig) -> None:
            super().__init__(configured, httpx2.MockTransport(mock))

    config_path = tmp_path / "fictional-config.json"
    config_path.write_text(json.dumps(cfg.__dict__), encoding="utf-8")

    def run_cli(journal: Path) -> None:
        with patch(
            "sys.argv",
            [
                "ollama_benchmark",
                "--config",
                str(config_path),
                "--new-journal",
                str(journal),
                "--run-fictional-benchmark",
            ],
        ):
            from dis_os.ollama_benchmark import main

            main()

    with (
        patch("dis_os.ollama_benchmark.OllamaSpecialist", OfflineSpecialist),
        patch(
            "dis_os.ollama_provider.APPROVED_ORIGIN_SHA256",
            hashlib.sha256(ORIGIN.encode()).hexdigest(),
        ),
    ):
        run_cli(tmp_path / "first.jsonl")
        with pytest.raises(ValueError, match="exhausted"):
            run_cli(tmp_path / "second.jsonl")
    assert calls.count("POST") == 12
    assert not (tmp_path / "second.jsonl").exists()
    assert (
        AllocationStore(
            Path(cfg.allocation_path), hashlib.sha256(ORIGIN.encode()).hexdigest(), DIGEST
        ).remaining()
        == 0
    )


def test_allocation_process_restart_concurrency_and_fail_closed(tmp_path: Path) -> None:
    path = tmp_path / "owned ledger.sqlite"
    origin_hash = hashlib.sha256(ORIGIN.encode()).hexdigest()
    create_allocation(path, "offline operator action", origin_hash, DIGEST, 3)
    store = AllocationStore(path, origin_hash, DIGEST)
    script = (
        "from dis_os.ollama_allocation import AllocationStore; "
        "from pathlib import Path; import sys; "
        "AllocationStore(Path(sys.argv[1]), sys.argv[2], sys.argv[3]).reserve()"
    )
    # Real independent interpreter exits after reserving, modelling an interrupted run.
    completed = subprocess.run(
        [sys.executable, "-c", script, str(path), origin_hash, DIGEST],
        cwd=Path(__file__).parents[1],
        capture_output=True,
        text=True,
        check=False,
    )
    assert completed.returncode == 0, completed.stderr
    assert store.remaining() == 2
    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(lambda _: _reserve_result(store), range(6)))
    assert results.count(True) == 2 and results.count(False) == 4
    assert AllocationStore(path, origin_hash, DIGEST).remaining() == 0
    with pytest.raises(AllocationFailure, match="exhausted"):
        store.reserve()
    path.unlink()
    with pytest.raises(AllocationFailure, match="unavailable"):
        store.reserve()
    with pytest.raises(FileNotFoundError):
        path.open("rb")

    # Separate processes race for one remaining slot; only one atomic commit wins.
    race = tmp_path / "race.sqlite"
    create_allocation(race, "offline concurrent authorization", origin_hash, DIGEST, 1)
    children = [
        subprocess.Popen(
            [sys.executable, "-c", script, str(race), origin_hash, DIGEST],
            cwd=Path(__file__).parents[1],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        for _ in range(3)
    ]
    outcomes = [child.communicate(timeout=10) for child in children]
    assert sum(child.returncode == 0 for child in children) == 1, outcomes
    assert AllocationStore(race, origin_hash, DIGEST).remaining() == 0


def _reserve_result(store: AllocationStore) -> bool:
    try:
        store.reserve()
        return True
    except AllocationFailure:
        return False


def test_reservation_survives_failure_and_historical_exhaustion(tmp_path: Path) -> None:

    cfg = config()
    provider = OllamaSpecialist(cfg, transport(envelope()))

    def failed_journal() -> None:
        raise OSError("fictional disk fault")

    with pytest.raises(OSError):
        asyncio.run(provider.measure(task_input(0), asyncio.Event(), failed_journal))
    assert provider.allocation is not None and provider.allocation.remaining() == 11
    bad = tmp_path / "corrupt.sqlite"
    bad.write_text("not sqlite", encoding="utf-8")
    with pytest.raises(AllocationFailure):
        AllocationStore(bad, hashlib.sha256(ORIGIN.encode()).hexdigest(), DIGEST).reserve()
    historical = (
        Path(__file__).parents[2] / "docs/testing/evidence/ollama-pilot/benchmark/attempts.jsonl"
    )
    ledger = tmp_path / "historical.sqlite"
    create_allocation(
        ledger,
        "original twelve, exhausted",
        hashlib.sha256(ORIGIN.encode()).hexdigest(),
        "500a1f067a9f782620b40bee6f7b0c89e17ae61f686b92c24933e4ca4b2b8b41",
        12,
        historical,
    )
    exhausted = AllocationStore(
        ledger,
        hashlib.sha256(ORIGIN.encode()).hexdigest(),
        "500a1f067a9f782620b40bee6f7b0c89e17ae61f686b92c24933e4ca4b2b8b41",
    )
    assert exhausted.remaining() == 0
    with pytest.raises(AllocationFailure, match="exhausted"):
        exhausted.reserve()
    with pytest.raises(FileExistsError):
        create_allocation(
            ledger, "replenish", hashlib.sha256(ORIGIN.encode()).hexdigest(), DIGEST, 12
        )


def test_excessive_usage_is_not_classified_as_validated() -> None:
    provider = OllamaSpecialist(config(), transport(envelope(prompt_eval_count=1000001)))
    with pytest.raises(PilotFailure, match="final reply validation"):
        asyncio.run(provider.execute(task_input(0), asyncio.Event()))
    assert provider.last_observation["stage"] == "contract_validation"
    assert provider.last_observation["schema_valid"] is False
    assert (
        provider.last_observation["failure_code"] == "Ollama response failed final reply validation"
    )


@pytest.mark.parametrize("late", [False, True])
def test_validated_then_cancelled_has_terminal_withheld_outcome(late: bool) -> None:
    async def run() -> None:
        cancellation = asyncio.Event()

        class CancelAfterValidation(OllamaSpecialist):
            async def generate(self, request: Any, observation: dict[str, Any]) -> Any:
                if late:
                    cancellation.set()
                    try:
                        await asyncio.sleep(1)
                    except asyncio.CancelledError:
                        pass
                reply = await super().generate(request, observation)
                cancellation.set()
                return reply

        provider = CancelAfterValidation(config(), transport(envelope()))
        record: dict[str, Any] = {}
        with pytest.raises(asyncio.CancelledError):
            await provider.measure(task_input(0), cancellation, observation=record)
        assert record["schema_valid"] is True
        assert record["generation_dispatched"] is True
        assert record["stage"] == "cancelled"
        assert record["outcome"] == "cancelled_withheld"
        assert record["reply_withheld"] is True
        assert provider.last_observation == record

    asyncio.run(run())


def test_success_then_exhausted_has_fresh_benchmark_observation(tmp_path: Path) -> None:
    from dis_os.ollama_benchmark import benchmark

    cfg = config()
    ledger = AllocationStore(
        Path(cfg.allocation_path), hashlib.sha256(ORIGIN.encode()).hexdigest(), DIGEST
    )
    for _ in range(11):
        ledger.reserve()

    class Offline(OllamaSpecialist):
        def __init__(self, configured: OllamaConfig) -> None:
            super().__init__(configured, transport(envelope()))

    target = tmp_path / "fresh.jsonl"
    with patch("dis_os.ollama_benchmark.OllamaSpecialist", Offline):
        asyncio.run(benchmark(cfg, target))
    results = [
        json.loads(line)
        for line in target.read_text().splitlines()
        if json.loads(line)["event"] == "result"
    ]
    assert len(results) == 2
    success, failure = [r["observation"] for r in results]
    assert success["outcome"] == "returned_untrusted"
    assert failure["failure_code"] == "Pilot inference allowance exhausted"
    assert failure["attempt"] is None and failure["generation_dispatched"] is False
    assert failure["schema_valid"] is None and failure["reply_withheld"] is True
    assert not {"generation_http_status", "eval_count", "wall_seconds"} & failure.keys()
    assert success["diagnostic_id"] != failure["diagnostic_id"]


def test_concurrent_observations_owned_and_consecutive_rejections_fresh() -> None:
    async def run() -> None:
        entered, release = asyncio.Event(), asyncio.Event()

        async def held(request: httpx2.Request) -> httpx2.Response:
            if request.method == "GET":
                entered.set()
                await release.wait()
                return httpx2.Response(
                    200, json={"models": [{"name": "qwen3:8b", "digest": DIGEST}]}
                )
            return httpx2.Response(200, json=envelope())

        provider = OllamaSpecialist(config(), httpx2.MockTransport(held))
        first: dict[str, Any] = {}
        second: dict[str, Any] = {}
        pending = asyncio.create_task(
            provider.measure(task_input(0), asyncio.Event(), observation=first)
        )
        await entered.wait()
        rejected = task_input(0).model_copy(update={"attempt": 2})
        with pytest.raises(PilotFailure):
            await provider.measure(rejected, asyncio.Event(), observation=second)
        snapshot = second.copy()
        release.set()
        await pending
        assert provider.last_observation == snapshot
        assert first["outcome"] == "returned_untrusted" and second["outcome"] == "failed_withheld"
        assert first["diagnostic_id"] != second["diagnostic_id"]
        for _ in range(2):
            current: dict[str, Any] = {}
            with pytest.raises(PilotFailure):
                await provider.measure(rejected, asyncio.Event(), observation=current)
            assert current["generation_dispatched"] is False and "eval_count" not in current
            assert current["diagnostic_id"] != second["diagnostic_id"]

    asyncio.run(run())

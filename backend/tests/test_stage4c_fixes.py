"""Regressions for the independent Stage4C acceptance findings."""

from datetime import timedelta
from typing import Any
from uuid import UUID

import pytest

from dis_os.contracts import Role
from dis_os.evaluation_contracts import DatasetData, SplitData
from dis_os.evaluation_math import cohort_scores, rolling_backtest
from tests.conftest import NOW
from tests.test_case_workflows import headers
from tests.test_stage4c import (
    Evaluation,
    artifacts,
    body,
    create_case,
    post,
    ref,
    release,
)
from tests.test_stage4c import (
    configured as configured,
)
from tests.test_stage4c import (
    environment as environment,
)
from tests.test_stage4c import (
    evaluation as evaluation,
)


def test_pair_uses_entered_case_version_at_cutoff(evaluation: Evaluation) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    ds, rubric, _, config, report = artifacts(c, path)
    base = path.removesuffix("/evaluations")
    old = c.get(base, headers=headers()).json()["case"]
    clock.value += timedelta(days=1)
    changed = {k: old[k] for k in ("title", "question", "options", "constraints", "access_class")}
    changed.update(question="LATER SECRET RESULT", expected_version=1, reason="Later entry")
    assert c.put(base, headers=headers(), json=changed).status_code == 200
    late_dataset = post(
        c, path + "/datasets", {"title": "Later captured case", "expected_case_version": 2}
    )
    split = post(
        c,
        path + "/splits",
        {
            "dataset": ref(late_dataset),
            "development_end": (NOW - timedelta(days=60)).isoformat(),
            "final_start": (NOW - timedelta(days=30)).isoformat(),
            "as_of": NOW.isoformat(),
            "baseline": "last_observed",
            "expected_case_version": 2,
        },
    )
    report = post(
        c,
        path + "/reports",
        {
            "dataset": ref(late_dataset),
            "rubric": ref(rubric),
            "split": ref(split),
            "configuration": ref(config),
            "expected_case_version": 2,
        },
    )
    pair = post(
        c,
        path + "/pairs",
        {"report": ref(report), "seed": 8, "expected_case_version": 2},
        "demo-steward",
    )
    assert "LATER SECRET" not in str(pair)
    saved = store._records[UUID(pair["summary"]["id"])]
    assert (
        saved.data.kind == "pair"
        and saved.data.case_snapshot
        == DatasetData.model_validate(ds["record"]["data"]).case_snapshot
    )
    assert saved.data.information_cutoff == NOW
    assert saved.data.input_snapshot is not None
    assert saved.data.input_snapshot.case == saved.data.case_snapshot
    assert set(saved.data.input_snapshot.model_dump()) == {
        "case",
        "snapshot_hash",
        "cutoff",
        "configuration_hash",
        "token_budget",
    }
    assert pair["pair"]["case_version"] == 1
    assert "assignment_nonce" not in str(pair)
    from dis_os.case_store import InMemoryCases

    assert isinstance(services.cases, InMemoryCases)
    case_id = UUID(base.split("/")[-1])
    versions = services.cases._cases[case_id]
    services.cases._cases[case_id] = (
        versions[0].model_copy(update={"allowed_roles": (Role.ANALYST,)}),
        versions[1],
    )
    assert (
        c.get(
            path + "/records/" + pair["summary"]["id"], headers=headers("demo-steward")
        ).status_code
        == 404
    )
    assert c.get(path + "/records/" + pair["summary"]["id"], headers=headers()).status_code == 200


@pytest.mark.parametrize(
    "unsupported,valid,expected", [(18, 20, "failed"), (17, 21, "passed"), (16, 22, "passed")]
)
def test_exact_inclusive_count_thresholds(
    evaluation: Evaluation, unsupported: int, valid: int, expected: str
) -> None:
    c, store, _, _ = evaluation
    path = create_case(c)
    *_, report = artifacts(c, path)
    pair = post(c, path + "/pairs", {"report": ref(report), "seed": 9}, "demo-steward")
    record = store._records[UUID(pair["summary"]["id"])]
    assert record.data.kind == "pair"
    for response, arm in zip(pair["pair"]["responses"], record.data.arms, strict=True):
        baseline = arm == "retrieval_first_fixture"
        post(
            c,
            path + "/ratings",
            dict(
                pair=ref(pair),
                response_id=response["id"],
                material_claims=31,
                unsupported_claims=20 if baseline else unsupported,
                citations=11 if baseline else 110,
                valid_citations=1 if baseline else valid,
                claims_needing_citations=0,
                cited_claims=0,
                freshness_checks=0,
                fresh_citations=0,
                context_relevance=3,
                abstained=False,
                note="Explicit fictional counts",
            ),
        )
    result = post(c, path + "/unblindings", {"pair": ref(pair)}, "demo-auditor")["record"]["data"]
    assert [g["state"] for g in result["gates"]] == [expected, expected, "blocked"]


def test_revoked_active_cursor_supports_explicit_recovery(evaluation: Evaluation) -> None:
    c, store, _, _ = evaluation
    path = create_case(c)
    ds, _, _, cf, rp = artifacts(c, path)
    first = release(c, path, cf, rp)
    *_, cf2, rp2 = artifacts(c, path)
    saved = store._records[UUID(ds["summary"]["id"])]
    store._records[saved.id] = saved.model_copy(update={"allowed_roles": (Role.ANALYST,)})
    workspace = c.get(path, headers=headers("demo-steward")).json()
    assert workspace["active"] is None
    assert workspace["activation_cursor"] == ref(first)
    assert (
        c.get(
            path + "/records/" + first["summary"]["id"], headers=headers("demo-steward")
        ).status_code
        == 404
    )
    post(
        c,
        path + "/activations",
        dict(configuration=ref(cf2), report=ref(rp2), approved=True, expected_active=None),
        "demo-steward",
        409,
    )
    recovered = release(c, path, cf2, rp2, workspace["activation_cursor"]["record_id"])
    assert recovered["record"]["data"]["previous_activation"] == ref(first)
    assert c.get(path, headers=headers("demo-viewer")).json()["activation_cursor"] is None


@pytest.mark.parametrize("action", ["evaluation_read", "evaluation_written"])
def test_response_and_mutation_audit_fail_before_commit(
    evaluation: Evaluation, monkeypatch: pytest.MonkeyPatch, action: str
) -> None:
    c, store, services, _ = evaluation
    path = create_case(c)
    *_, cf, rp = artifacts(c, path)
    request = body(configuration=ref(cf), report=ref(rp), approved=True, expected_active=None)
    before = (dict(store._records), dict(store._keys), dict(store._active))
    original = services.audit.append

    def refuse(event: Any) -> None:
        if event.action == action:
            raise RuntimeError("Fictional audit fault")
        original(event)

    monkeypatch.setattr(services.audit, "append", refuse)
    with pytest.raises(RuntimeError, match="Fictional audit fault"):
        c.post(path + "/activations", headers=headers("demo-steward"), json=request)
    assert before == (store._records, store._keys, store._active)
    actor = services.identity.authenticate("demo-auditor")
    assert actor is not None
    assert not any(
        e.action == "evaluation_written" and e.resource_id not in store._records
        for e in services.audit.read(actor)
    )
    monkeypatch.setattr(services.audit, "append", original)
    one = c.post(path + "/activations", headers=headers("demo-steward"), json=request)
    two = c.post(path + "/activations", headers=headers("demo-steward"), json=request)
    assert one.status_code == two.status_code == 201
    assert one.json()["summary"] == two.json()["summary"]
    committed = (dict(store._records), dict(store._keys), dict(store._active))
    monkeypatch.setattr(services.audit, "append", refuse)
    if action == "evaluation_read":
        replay = c.post(path + "/activations", headers=headers("demo-steward"), json=request)
        assert replay.status_code == 503
        assert "already committed" in replay.json()["detail"]
        assert committed == (store._records, store._keys, store._active)
    monkeypatch.setattr(services.audit, "append", original)


def test_future_origins_omitted_and_baseline_candidates_reconcile(evaluation: Evaluation) -> None:
    from tests.test_stage4b import forecast, observation, observe, reference, setup

    c, _, _, clock = evaluation
    base, selection, _ = setup(c)
    f = forecast(c, base, selection)
    clock.value = NOW + timedelta(days=40)
    observe(c, base, observation(f, "90"))
    path = base + "/evaluations"
    ds = post(c, path + "/datasets", {"title": "Frozen cohort", "forecasts": [reference(f)]})
    dataset = DatasetData.model_validate(ds["record"]["data"])
    split = SplitData(
        dataset=ref(ds),
        development_end=NOW - timedelta(days=2),
        final_start=NOW - timedelta(days=1),
        as_of=clock(),
        embargo_hours=0,
        baseline="last_observed",
        constant=None,
    )
    actual, baseline, origins = rolling_backtest(dataset, split)
    assert actual.scored == 1 and baseline.scored == 0
    assert baseline.total_visible_forecasts == baseline.scored + baseline.excluded == 1
    assert baseline.rows[0].state == "baseline_unavailable"
    final = cohort_scores(dataset, split, origins, "final", True)
    assert final.scored == 0 and final.excluded == final.total_visible_forecasts == 1
    future = dataset.model_copy(
        update={
            "entries": (
                dataset.entries[0].model_copy(
                    update={
                        "forecast": dataset.entries[0].forecast.model_copy(
                            update={"issued_at": clock() + timedelta(days=1)}
                        )
                    }
                ),
            )
        }
    )
    assert rolling_backtest(future, split)[2] == ()


def test_cutoff_history_denies_inaccessible_version_without_fallback(
    evaluation: Evaluation,
) -> None:
    c, _, services, clock = evaluation
    path = create_case(c)
    case_id = UUID(path.split("/")[-2])
    base = path.removesuffix("/evaluations")
    old = c.get(base, headers=headers()).json()["case"]
    clock.value += timedelta(days=1)
    changed = {k: old[k] for k in ("title", "question", "options", "constraints", "access_class")}
    changed.update(question="Authorized later wording", expected_version=1, reason="Later entry")
    assert c.put(base, headers=headers(), json=changed).status_code == 200
    actor = services.identity.authenticate("demo-steward")
    assert actor is not None
    # Disposable adapter ACL change models revocation of the exact historical version.
    from dis_os.case_store import InMemoryCases

    assert isinstance(services.cases, InMemoryCases)
    versions = services.cases._cases[case_id]
    services.cases._cases[case_id] = (
        versions[0].model_copy(update={"allowed_roles": (Role.ANALYST,)}),
        versions[1],
    )
    assert services.cases.case_at(actor, case_id, NOW) is None
    assert services.cases.case_at(actor, case_id, NOW - timedelta(seconds=1)) is None
    assert services.cases.case_at(actor, case_id, clock()) == versions[1]

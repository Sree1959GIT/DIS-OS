"""Independent Stage4C identities, chronology, blinding and atomic release checks."""

from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from datetime import datetime, timedelta
from decimal import localcontext
from typing import Any, cast
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from dis_os.api import Services, create_app
from dis_os.case_contracts import DecisionCase
from dis_os.contracts import Role
from dis_os.decision_contracts import ForecastRecord
from dis_os.evaluation_contracts import DatasetData, EvaluationEntry, Ref, SplitData
from dis_os.evaluation_math import rolling_backtest
from dis_os.evaluation_store import InMemoryEvaluations
from dis_os.review_contracts import OutcomeObservation
from dis_os.review_store import InMemoryReviews
from tests.conftest import NOW
from tests.test_case_workflows import Clock, headers
from tests.test_case_workflows import environment as environment
from tests.test_council import finished, propose, start
from tests.test_stage4a import adaptive, choose, comparison_data, freeze
from tests.test_stage4b import configured as configured
from tests.test_stage4b import forecast, observation, observe, reference, setup

Evaluation = tuple[TestClient, InMemoryEvaluations, Services, Clock]


@pytest.fixture
def evaluation(configured: tuple[Services, Clock]) -> Iterator[Evaluation]:
    services, clock = configured
    assert services.reviews
    store = InMemoryEvaluations(services.reviews, services.audit)
    with TestClient(
        create_app(replace(services, evaluations=store)),
        base_url="http://localhost",
        client=("127.0.0.1", 51001),
    ) as client:
        yield client, store, services, clock


def create_case(c: TestClient) -> str:
    r = c.post(
        "/api/cases",
        headers=headers(),
        json={
            "title": "Fictional evaluation",
            "question": "Which synthetic workshop option?",
            "options": ["A", "B"],
            "constraints": ["No real data"],
        },
    )
    assert r.status_code == 201
    return "/api/cases/" + str(r.json()["id"]) + "/evaluations"


def body(**extra: Any) -> dict[str, Any]:
    return {
        "expected_case_version": 1,
        "reason": "Independent explicit fixture intent",
        "idempotency_key": str(uuid4()),
        **extra,
    }


def post(
    c: TestClient, path: str, extra: dict[str, Any], token: str = "demo-analyst", status: int = 201
) -> dict[str, Any]:
    r = c.post(path, headers=headers(token), json=body(**extra))
    assert r.status_code == status, r.text
    return cast(dict[str, Any], r.json())


def ref(view: dict[str, Any]) -> dict[str, Any]:
    return {"record_id": view["summary"]["id"], "version": 1}


def artifacts(c: TestClient, path: str, depth: str = "standard") -> tuple[dict[str, Any], ...]:
    dataset = post(
        c, path + "/datasets", {"title": "Frozen empty fixture dataset", "forecasts": []}
    )
    rubric = post(
        c,
        path + "/rubrics",
        {
            "title": "Preregistered fixture rubric",
            "adequacy_statement": "Harness mechanics only; real adequacy is unverified",
        },
    )
    split = post(
        c,
        path + "/splits",
        {
            "dataset": ref(dataset),
            "development_end": (NOW - timedelta(days=60)).isoformat(),
            "final_start": (NOW - timedelta(days=30)).isoformat(),
            "as_of": NOW.isoformat(),
            "baseline": "last_observed",
        },
    )
    config = post(c, path + "/configurations", {"title": "Demo candidate", "default_depth": depth})
    report = post(
        c,
        path + "/reports",
        {
            "dataset": ref(dataset),
            "rubric": ref(rubric),
            "split": ref(split),
            "configuration": ref(config),
        },
    )
    return dataset, rubric, split, config, report


def test_fixture_report_and_separate_blind_adjudication(evaluation: Evaluation) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    dataset, rubric, split, config, report = artifacts(c, path)
    d = report["record"]["data"]
    assert d["demo_gate"] == "passed" and d["default_path_gate"] == "blocked"
    assert d["forecast_scores"]["abstained"] and d["forecast_scores"]["groups"] == []
    goldens = {g["name"]: g for g in d["goldens"]}
    assert goldens["binary-known-answer"]["actual"] == "0.065000"
    assert goldens["continuous-known-answer"]["actual"] == "15.000000/15.811388"
    pair = post(c, path + "/pairs", {"report": ref(report), "seed": 17}, "demo-steward")
    assert pair["record"] is None and pair["pair"]
    raw = str(pair)
    assert (
        "retrieval_first_fixture" not in raw
        and "assignment_nonce" not in raw
        and "'seed'" not in raw
    )
    post(c, path + "/unblindings", {"pair": ref(pair)}, "demo-steward", 422)
    for response in pair["pair"]["responses"]:
        post(
            c,
            path + "/ratings",
            {
                "pair": ref(pair),
                "response_id": response["id"],
                "material_claims": 0,
                "unsupported_claims": 0,
                "citations": 0,
                "valid_citations": 0,
                "claims_needing_citations": 0,
                "cited_claims": 0,
                "freshness_checks": 0,
                "fresh_citations": 0,
                "context_relevance": 3,
                "abstained": True,
                "note": "Fictional manual assessment",
            },
        )
    unblinded = post(c, path + "/unblindings", {"pair": ref(pair)}, "demo-auditor")
    assert set(unblinded["record"]["data"]["mapping"]) == {
        "retrieval_first_fixture",
        "decision_memory_fixture",
    }
    assert all(g["state"] == "blocked" for g in unblinded["record"]["data"]["gates"])
    assert (
        c.get(path + "/records/" + unblinded["summary"]["id"], headers=headers()).status_code == 404
    )


def test_activation_is_demo_only_report_bound_and_pins_new_team(evaluation: Evaluation) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    _, _, _, config, report = artifacts(c, path, "quick")
    activation = post(
        c,
        path + "/activations",
        {
            "configuration": ref(config),
            "report": ref(report),
            "expected_active": None,
            "approved": True,
        },
        "demo-steward",
    )
    post(
        c,
        path + "/activations",
        {
            "configuration": ref(config),
            "report": ref(report),
            "expected_active": None,
            "approved": True,
        },
        "demo-steward",
        409,
    )
    post(
        c,
        path + "/activations",
        {
            "configuration": ref(config),
            "report": ref(report),
            "expected_active": activation["summary"]["id"],
            "approved": True,
            "target": "real_default",
        },
        "demo-steward",
        422,
    )
    base = path.removesuffix("/evaluations")
    response = c.post(
        base + "/council/teams",
        headers=headers(),
        json={"reason": "New team uses explicit active demo default", "expected_case_version": 1},
    )
    assert response.status_code == 201, response.text
    team = response.json()
    assert team["adaptive"]["depth"] == "quick" and team["adaptive"]["rounds"] == 1
    assert team["producing_configuration"]["configuration"] == ref(config)


def release(
    c: TestClient,
    path: str,
    config: dict[str, Any],
    report: dict[str, Any],
    active: str | None = None,
    **changes: Any,
) -> dict[str, Any]:
    return post(
        c,
        path + "/activations",
        {
            "configuration": ref(config),
            "report": ref(report),
            "expected_active": active,
            "approved": True,
            **changes,
        },
        "demo-steward",
    )


def test_rolling_origins_exclude_late_corrections_and_never_train_on_heldout(
    evaluation: Evaluation,
) -> None:
    c, store, services, clock = evaluation
    base, selection, _ = setup(c)

    def f(day: int, point: str) -> dict[str, Any]:
        nonlocal selection
        clock.value = NOW + timedelta(days=day)
        if day:
            case = DecisionCase.model_validate(c.get(base, headers=headers()).json()["case"])
            team = propose(c, case.id, adaptive=adaptive("quick"))
            run = finished(c, case.id, start(c, case.id, team)["run"]["id"])
            data = comparison_data(case.options)
            data["review_at"] = (clock() + timedelta(days=7)).isoformat()
            comparison, _ = freeze(c, case, run, data=data)
            selection = choose(c, case, comparison)["record"]
        return forecast(
            c,
            base,
            selection,
            point,
            target_start=(clock() + timedelta(days=1)).isoformat(),
            baseline_as_of=clock().isoformat(),
            review_at=(clock() + timedelta(days=6)).isoformat(),
        )

    dev = f(0, "80")
    clock.value = NOW + timedelta(days=35)
    original = observe(c, base, observation(dev, "90"))["record"]
    validation = f(40, "100")
    clock.value = NOW + timedelta(days=75)
    observe(c, base, observation(validation, "110"))
    final = f(80, "120")
    clock.value = NOW + timedelta(days=90)
    correction = observe(c, base, observation(dev, "95", supersedes=reference(original)))["record"]
    clock.value = NOW + timedelta(days=115)
    observe(c, base, observation(final, "130"))
    path = base + "/evaluations"
    dataset = post(
        c,
        path + "/datasets",
        {
            "title": "Three chronological fictional origins",
            "forecasts": [reference(x) for x in (dev, validation, final)],
        },
    )
    rubric = post(
        c,
        path + "/rubrics",
        {
            "title": "Frozen numeric rubric",
            "adequacy_statement": "Three fixtures cannot establish sample adequacy",
        },
    )
    split = post(
        c,
        path + "/splits",
        {
            "dataset": ref(dataset),
            "development_end": (NOW + timedelta(days=39)).isoformat(),
            "final_start": (NOW + timedelta(days=80)).isoformat(),
            "as_of": clock().isoformat(),
            "baseline": "last_observed",
        },
    )
    config = post(c, path + "/configurations", {"title": "Original producing config"})
    report = post(
        c,
        path + "/reports",
        {
            "dataset": ref(dataset),
            "rubric": ref(rubric),
            "split": ref(split),
            "configuration": ref(config),
        },
    )
    d = report["record"]["data"]
    # Independent arithmetic: heldout errors10,10 ->MAE/RMSE10.
    # Baseline errors20,40 ->MAE30, sqrt1000.
    assert d["forecast_scores"]["scored"] == 2
    assert d["forecast_scores"]["groups"][0]["mae"] == "10.000000"
    assert d["baseline_scores"]["groups"][0]["mae"] == "30.000000"
    assert d["baseline_scores"]["groups"][0]["rmse"] == "31.622777"
    assert d["validation_scores"]["scored"] == d["final_scores"]["scored"] == 1
    assert d["final_baseline_scores"]["groups"][0]["mae"] == "40.000000"
    assert [o["cohort"] for o in d["origins"]] == ["development", "validation", "final"]
    for o in d["origins"][1:]:
        assert o["point"] == "90" and o["training_observations"] == [reference(original)]
        assert o["training_forecasts"] == [reference(dev)]
        assert reference(correction) not in o["training_observations"]
    # New observations cannot rewrite an already captured dataset/report.
    observe(
        c,
        base,
        observation(
            final,
            "131",
            supersedes=d["forecast_scores"]["rows"][-1]["observation"],
        ),
    )
    assert c.get(path + "/records/" + report["summary"]["id"], headers=headers()).json() == report
    assert c.get(path + "/records/" + dataset["summary"]["id"], headers=headers()).json() == dataset


@pytest.mark.parametrize(
    "token", ["demo-viewer", "demo-auditor", "foreign-analyst", "elsewhere-analyst"]
)
def test_role_and_scope_denials_leave_no_records_or_keys(
    evaluation: Evaluation, token: str
) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    r = c.post(path + "/datasets", headers=headers(token), json=body(title="Denied dataset"))
    assert r.status_code in (403, 404)
    assert store._records == {} and store._keys == {}
    if token.startswith(("foreign", "elsewhere")):
        assert c.get(path, headers=headers(token)).status_code == 404


def test_parent_revocation_filters_history_aggregates_release_and_exact_replay(
    evaluation: Evaluation,
) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    dataset, rubric, split, config, report = artifacts(c, path)
    release(c, path, config, report)
    pair = post(c, path + "/pairs", {"report": ref(report), "seed": 7}, "demo-steward")
    other = create_case(c)
    assert (
        c.get(other + "/records/" + report["summary"]["id"], headers=headers()).status_code == 404
    )
    frozen = store._records[UUID(dataset["summary"]["id"])]
    store._records[frozen.id] = frozen.model_copy(update={"allowed_roles": (Role.ANALYST,)})
    for view in (dataset, split, report, pair):
        r = c.get(path + "/records/" + view["summary"]["id"], headers=headers("demo-steward"))
        assert r.status_code == 404 and "Frozen empty" not in r.text
    visible = c.get(path, headers=headers("demo-steward")).json()
    assert visible["active"] is None
    assert not any(
        x["kind"] in ("dataset", "split", "report", "pair", "activation")
        for x in visible["records"]
    )
    assert (
        c.post(
            path.removesuffix("/evaluations") + "/council/teams",
            headers=headers("demo-steward"),
            json={"expected_case_version": 1, "reason": "Cannot use revoked release"},
        ).status_code
        == 404
    )
    assert c.get(path + "/records/" + report["summary"]["id"], headers=headers()).status_code == 200


def test_dataset_rechecks_old_observation_acl_and_correction_history(
    evaluation: Evaluation,
) -> None:
    c, store, services, clock = evaluation
    base, selection, _ = setup(c)
    f = forecast(c, base, selection)
    clock.value = datetime.fromisoformat(f["target_end"]) + timedelta(days=2)
    old = observe(c, base, observation(f, "90"))["record"]
    observe(c, base, observation(f, "91", supersedes=reference(old)))
    path = base + "/evaluations"
    frozen = post(
        c, path + "/datasets", {"title": "Exact correction history", "forecasts": [reference(f)]}
    )
    assert len(frozen["record"]["data"]["entries"][0]["observations"]) == 2
    assert isinstance(services.reviews, InMemoryReviews)
    saved = services.reviews._records[UUID(old["id"])]
    services.reviews._records[saved.id] = saved.model_copy(
        update={"allowed_roles": (Role.ANALYST, Role.STEWARD)}
    )
    assert (
        c.get(
            path + "/records/" + frozen["summary"]["id"], headers=headers("demo-viewer")
        ).status_code
        == 404
    )
    assert c.get(path, headers=headers("demo-viewer")).json()["records"] == []
    assert (
        c.get(path + "/records/" + frozen["summary"]["id"], headers=headers()).json()["record"]
        == frozen["record"]
    )


def test_concurrent_activation_duplicate_requests_rollback_and_pinned_history(
    evaluation: Evaluation,
) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    _, _, _, quick, qr = artifacts(c, path, "quick")
    _, _, _, standard, sr = artifacts(c, path, "standard")
    payload = body(configuration=ref(quick), report=ref(qr), expected_active=None, approved=True)

    def submit(_: int) -> Any:
        return c.post(path + "/activations", headers=headers("demo-steward"), json=payload)

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(submit, range(2)))
    assert [r.status_code for r in results] == [201, 201]
    assert results[0].json() == results[1].json()
    first = results[0].json()
    base = path.removesuffix("/evaluations")
    team = c.post(
        base + "/council/teams",
        headers=headers(),
        json={"expected_case_version": 1, "reason": "Pin quick config"},
    ).json()
    executed = finished(
        c, UUID(base.split("/")[-1]), start(c, UUID(base.split("/")[-1]), team)["run"]["id"]
    )
    assert executed["run"]["team"]["producing_configuration"] == team["producing_configuration"]
    second = release(c, path, standard, sr, first["summary"]["id"])
    # Prior configuration/report is incompatible with a different report identity.
    post(
        c,
        path + "/activations",
        {
            "configuration": ref(quick),
            "report": ref(sr),
            "expected_active": second["summary"]["id"],
            "approved": True,
        },
        "demo-steward",
        422,
    )
    rollback = release(c, path, quick, qr, second["summary"]["id"], rollback_to=ref(first))
    assert rollback["record"]["data"]["previous_activation"] == ref(second)
    assert rollback["record"]["data"]["rollback_to"] == ref(first)
    history = c.get(base + "/council/teams", headers=headers()).json()
    assert (
        next(t for t in history if t["id"] == team["id"])["producing_configuration"]
        == team["producing_configuration"]
    )
    oldactive = rollback["summary"]["id"]

    def race(n: int) -> int:
        return c.post(
            path + "/activations",
            headers=headers("demo-steward"),
            json=body(
                configuration=ref(quick), report=ref(qr), expected_active=oldactive, approved=True
            ),
        ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(race, range(2))) == [201, 409]
    writes = [
        e
        for e in c.get(base + "/audit", headers=headers("demo-steward")).json()
        if e["action"] == "evaluation_written"
    ]
    assert all(e["resource_id"] and e["resource_version"] == 1 and e["reason"] for e in writes)
    assert len(writes) == len(store._records)


def test_failed_audit_has_no_activation_or_poisoned_key(
    evaluation: Evaluation, monkeypatch: pytest.MonkeyPatch
) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    _, _, _, config, report = artifacts(c, path)
    payload = body(
        configuration=ref(config), report=ref(report), expected_active=None, approved=True
    )
    before = (dict(store._records), dict(store._keys), dict(store._active))
    original = services.audit.append

    def rejected(event: Any) -> None:
        raise RuntimeError("Injected audit failure")

    monkeypatch.setattr(services.audit, "append", rejected)
    with pytest.raises(RuntimeError, match="Injected audit"):
        c.post(path + "/activations", headers=headers("demo-steward"), json=payload)
    assert (store._records, store._keys, store._active) == before
    monkeypatch.setattr(services.audit, "append", original)
    assert (
        c.post(path + "/activations", headers=headers("demo-steward"), json=payload).status_code
        == 201
    )


@pytest.mark.parametrize(
    "problem",
    [
        "schema",
        "negative_margin",
        "split_order",
        "future_asof",
        "wrong_parent",
        "stale_case",
        "wrong_version",
    ],
)
def test_invalid_setup_is_rejected_without_accepted_write(
    evaluation: Evaluation, problem: str
) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    dataset, rubric, split, config, report = artifacts(c, path)
    action = "configurations"
    payload = body(title="Invalid configuration", model_reference="live-model")
    if problem == "negative_margin":
        action = "rubrics"
        payload = body(
            title="Invalid rubric", adequacy_statement="No inferred margins", timing_margin="-1"
        )
    elif problem in ("split_order", "future_asof"):
        action = "splits"
        payload = body(
            dataset=ref(dataset),
            development_end=NOW.isoformat()
            if problem == "split_order"
            else (NOW - timedelta(days=2)).isoformat(),
            final_start=(NOW - timedelta(days=1)).isoformat(),
            as_of=(NOW + timedelta(days=1)).isoformat()
            if problem == "future_asof"
            else NOW.isoformat(),
        )
    elif problem == "wrong_parent":
        action = "reports"
        payload = body(
            dataset=ref(config), rubric=ref(rubric), split=ref(split), configuration=ref(config)
        )
    elif problem == "stale_case":
        payload = body(title="Stale", expected_case_version=2)
    elif problem == "wrong_version":
        action = "reports"
        payload = body(
            dataset={**ref(dataset), "version": 2},
            rubric=ref(rubric),
            split=ref(split),
            configuration=ref(config),
        )
    before = (dict(store._records), dict(store._keys), dict(store._active))
    r = c.post(path + "/" + action, headers=headers(), json=payload)
    assert r.status_code in (404, 409, 422), r.text
    assert (store._records, store._keys, store._active) == before


def test_stale_release_and_invalid_rollback_leave_active_unchanged(evaluation: Evaluation) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    _, _, _, config, report = artifacts(c, path)
    activation = release(c, path, config, report)
    before = dict(store._active)
    post(
        c,
        path + "/activations",
        {
            "configuration": ref(config),
            "report": ref(report),
            "expected_active": activation["summary"]["id"],
            "approved": True,
            "rollback_to": ref(config),
        },
        "demo-steward",
        422,
    )
    clock.value += timedelta(days=8)
    post(
        c,
        path + "/activations",
        {
            "configuration": ref(config),
            "report": ref(report),
            "expected_active": activation["summary"]["id"],
            "approved": True,
        },
        "demo-steward",
        422,
    )
    assert store._active == before
    assert (
        c.post(
            path.removesuffix("/evaluations") + "/council/teams",
            headers=headers(),
            json={"expected_case_version": 1, "reason": "No stale default"},
        ).status_code
        == 422
    )


@pytest.mark.parametrize(
    "mode",
    [
        "last",
        "embargo",
        "late_entry",
        "future_correction",
        "constant",
        "binary",
        "missing",
        "censored",
        "incompatible",
        "unchosen",
    ],
)
def test_independent_baseline_and_availability_oracles(evaluation: Evaluation, mode: str) -> None:
    c, store, services, clock = evaluation
    base, selection, _ = setup(c)
    f = forecast(c, base, selection)
    clock.value = datetime.fromisoformat(f["target_end"]) + timedelta(days=2)
    o = observe(c, base, observation(f, "90"))["record"]

    def forecast_at(day: int, point: str) -> ForecastRecord:
        result = {
            **f,
            "id": uuid4(),
            "issued_at": NOW + timedelta(days=day),
            "target_end": NOW + timedelta(days=day + 31),
            "data": {**f["data"], "target_start": NOW + timedelta(days=day + 1), "point": point},
        }
        if mode == "binary":
            result["data"] = {
                **result["data"],
                "context": {"unit": "probability", "horizon_months": 1},
                "outcome_type": "binary_event",
            }
        return ForecastRecord.model_validate(result)

    dev = forecast_at(0, "0.8" if mode == "binary" else "80")
    final = forecast_at(40, "0.3" if mode == "binary" else "100")

    def observed(record: ForecastRecord, value: str, entered: int) -> OutcomeObservation:
        return OutcomeObservation.model_validate(
            {
                **o,
                "id": uuid4(),
                "freshness": {
                    **o["freshness"],
                    "created_at": NOW + timedelta(days=entered),
                    "effective_at": NOW + timedelta(days=entered),
                    "review_at": NOW + timedelta(days=entered + 7),
                    "expires_at": NOW + timedelta(days=entered + 365),
                },
                "data": {
                    **o["data"],
                    "forecast": {"record_id": record.id, "version": 1},
                    "target_start": record.data.target_start,
                    "target_end": record.target_end,
                    "event_time": record.target_end,
                    "available_at": record.target_end,
                    "context": record.data.context,
                    "value": value,
                },
            }
        )

    prior = observed(dev, "1" if mode == "binary" else "90", 45 if mode == "late_entry" else 35)
    target = observed(final, "0" if mode == "binary" else "110", 75)
    history: tuple[OutcomeObservation, ...] = (prior,)
    if mode == "future_correction":
        history += (observed(dev, "999", 60),)
    if mode == "incompatible":
        dev = dev.model_copy(
            update={
                "data": dev.data.model_copy(
                    update={"context": dev.data.context.model_copy(update={"horizon_months": 2})}
                )
            }
        )
    if mode == "unchosen":
        final = final.model_copy(update={"selected_option": False})
    if mode == "censored":
        target = target.model_copy(
            update={"data": target.data.model_copy(update={"state": "censored", "value": None})}
        )
    case = DecisionCase.model_validate(c.get(base, headers=headers()).json()["case"])
    data = DatasetData(
        case_snapshot=case,
        entries=(
            EvaluationEntry(forecast=dev, observations=history),
            EvaluationEntry(forecast=final, observations=() if mode == "missing" else (target,)),
        ),
    )
    split = SplitData(
        dataset=Ref(record_id=uuid4(), version=1),
        development_end=NOW + timedelta(days=39),
        final_start=NOW + timedelta(days=40),
        as_of=NOW + timedelta(days=80),
        embargo_hours=300 if mode == "embargo" else 0,
        baseline="constant"
        if mode == "constant"
        else "past_base_rate"
        if mode == "binary"
        else "last_observed",
        constant="105" if mode == "constant" else None,
    )
    with localcontext() as hostile:
        hostile.prec = 3
        actual, baseline, origins = rolling_backtest(data, split)
    origin = origins[-1]
    if mode in ("late_entry", "embargo", "incompatible", "unchosen"):
        assert origin.point is None and baseline.scored == 0
        if mode == "embargo":
            assert origin.purged == (Ref(record_id=dev.id, version=1),)
    elif mode in ("missing", "censored"):
        assert actual.scored == baseline.scored == 0 and actual.excluded == baseline.excluded == 1
    elif mode == "binary":
        assert origin.point == "1.000000000000" and baseline.groups[0].brier == "1.000000"
        assert actual.groups[0].brier == "0.090000"
    else:
        assert origin.point == ("105" if mode == "constant" else "90")
        assert actual.groups[0].mae == "10.000000"
        assert baseline.groups[0].mae == ("5.000000" if mode == "constant" else "20.000000")
        assert origin.training_observations == (Ref(record_id=prior.id, version=1),)


@pytest.mark.parametrize("baseline,constant", [("past_base_rate", None), ("constant", "1.1")])
def test_inapplicable_split_is_rejected_for_declared_outcome_type(
    evaluation: Evaluation, baseline: str, constant: str | None
) -> None:
    c, store, services, clock = evaluation
    base, selection, _ = setup(c)
    f = (
        forecast(c, base, selection, "0.8", "probability")
        if constant
        else forecast(c, base, selection)
    )
    path = base + "/evaluations"
    dataset = post(
        c, path + "/datasets", {"title": "Explicit typed inputs", "forecasts": [reference(f)]}
    )
    post(
        c,
        path + "/splits",
        {
            "dataset": ref(dataset),
            "development_end": (NOW - timedelta(days=3)).isoformat(),
            "final_start": (NOW - timedelta(days=1)).isoformat(),
            "as_of": NOW.isoformat(),
            "baseline": baseline,
            "constant": constant,
        },
        status=422,
    )


def test_real_advancing_clock_binds_exact_audit_timestamp(
    evaluation: Evaluation, monkeypatch: pytest.MonkeyPatch
) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)

    def ticking(self: Clock) -> datetime:
        self.value += timedelta(microseconds=1)
        return self.value

    monkeypatch.setattr(Clock, "__call__", ticking)
    saved = post(c, path + "/datasets", {"title": "Real clock binding", "forecasts": []})
    event = next(
        e
        for e in c.get(
            path.removesuffix("/evaluations") + "/audit", headers=headers("demo-steward")
        ).json()
        if e["id"] == saved["record"]["audit_event_ids"][0]
    )
    assert event["occurred_at"] == saved["record"]["freshness"]["created_at"]


@pytest.mark.parametrize(
    "base_bad,new_bad,base_valid,new_valid,expected",
    [
        (4, 3, 8, 9, "passed"),
        (4, 4, 8, 9, "failed"),
        (0, 0, 8, 9, "blocked"),
        (4, 3, 10, 10, "passed"),
    ],
)
def test_fixture_threshold_arithmetic_never_passes_real_release(
    evaluation: Evaluation,
    base_bad: int,
    new_bad: int,
    base_valid: int,
    new_valid: int,
    expected: str,
) -> None:
    from dis_os.evaluation_contracts import PairData

    c, store, services, clock = evaluation
    path = create_case(c)
    *_, report = artifacts(c, path)
    pair = post(c, path + "/pairs", {"report": ref(report), "seed": 17}, "demo-steward")
    private = store._records[UUID(pair["summary"]["id"])].data
    assert isinstance(private, PairData)
    for response, arm in zip(private.responses, private.arms, strict=True):
        baseline = arm == "retrieval_first_fixture"
        post(
            c,
            path + "/ratings",
            {
                "pair": ref(pair),
                "response_id": str(response.id),
                "material_claims": 20,
                "unsupported_claims": base_bad if baseline else new_bad,
                "citations": 10,
                "valid_citations": base_valid if baseline else new_valid,
                "claims_needing_citations": 20,
                "cited_claims": 10,
                "freshness_checks": 10,
                "fresh_citations": 10,
                "context_relevance": 3,
                "abstained": False,
                "note": "Explicit fictional annotations only",
            },
        )
    # Independent expectations:4/20 ->3/20 gives25%;8/10 ->9/10 is10pp.
    # Zero unsupported baseline or citation precision1.0 cannot establish improvement.
    with localcontext() as hostile:
        hostile.prec = 3
        result = post(c, path + "/unblindings", {"pair": ref(pair)}, "demo-auditor")["record"][
            "data"
        ]
    assert result["gates"][0]["state"] == expected
    assert result["gates"][1]["state"] == ("blocked" if base_valid == 10 else "passed")
    assert result["gates"][-1]["state"] == "blocked"
    duplicate = c.post(
        path + "/ratings",
        headers=headers(),
        json=body(
            pair=ref(pair),
            response_id=str(private.responses[0].id),
            material_claims=1,
            unsupported_claims=0,
            citations=0,
            valid_citations=0,
            claims_needing_citations=0,
            cited_claims=0,
            freshness_checks=0,
            fresh_citations=0,
            context_relevance=0,
            abstained=True,
            note="Duplicate",
        ),
    )
    assert duplicate.status_code == 409


@pytest.mark.parametrize("cause", ["revoked", "stale"])
def test_saved_team_cannot_start_from_revoked_or_stale_producing_report(
    evaluation: Evaluation, cause: str
) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    dataset, rubric, split, config, report = artifacts(c, path, "quick")
    release(c, path, config, report)
    base = path.removesuffix("/evaluations")
    team = propose(c, UUID(base.split("/")[-1]))
    assert team["producing_configuration"]["configuration"] == ref(config)
    if cause == "revoked":
        record = store._records[UUID(dataset["summary"]["id"])]
        store._records[record.id] = record.model_copy(update={"allowed_roles": (Role.STEWARD,)})
    else:
        clock.value += timedelta(days=8)
    r = c.post(
        base + "/council/teams/" + team["id"] + "/runs",
        headers=headers(),
        json={
            "expected_team_version": 1,
            "approved": True,
            "reason": "Cannot execute withheld config",
            "idempotency_key": str(uuid4()),
        },
    )
    assert r.status_code == (404 if cause == "revoked" else 422)
    assert c.get(base + "/council/runs", headers=headers()).json() == []


@pytest.mark.parametrize(
    "depth,duration,rounds", [("quick", 10000, 1), ("standard", 10000, 2), ("deep", 15000, 3)]
)
def test_every_admitted_configuration_default_has_feasible_pinned_work_limits(
    evaluation: Evaluation, depth: str, duration: int, rounds: int
) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    dataset, rubric, split, _, _ = artifacts(c, path)
    limits = {
        "duration_ms": duration,
        "token_units": 32768,
        "cost_microusd": 40000,
        "concurrency": 2,
    }
    config = post(
        c,
        path + "/configurations",
        {"title": "Explicit " + depth + " limits", "default_depth": depth, "limits": limits},
    )
    report = post(
        c,
        path + "/reports",
        {
            "dataset": ref(dataset),
            "rubric": ref(rubric),
            "split": ref(split),
            "configuration": ref(config),
        },
    )
    release(c, path, config, report)
    case_id = UUID(path.removesuffix("/evaluations").split("/")[-1])
    team = propose(c, case_id)
    assert team["adaptive"]["depth"] == depth and team["adaptive"]["rounds"] == rounds
    assert (
        team["limits"]
        == team["adaptive"]["limits"]
        == team["producing_configuration"]["limits"]
        == limits
    )
    assert team["schedule"]["scheduled_timeout_ms"] <= duration
    run = finished(c, case_id, start(c, case_id, team)["run"]["id"])
    assert run["run"]["status"] == "completed" and len(run["run"]["round_results"]) == rounds
    assert run["run"]["team"]["producing_configuration"]["limits"] == limits
    assert (
        c.get(path + "/records/" + config["summary"]["id"], headers=headers()).json()["record"]
        == config["record"]
    )


def test_infeasible_deep_configuration_rejects_before_write_and_corrected_key_is_usable(
    evaluation: Evaluation,
) -> None:
    c, store, services, clock = evaluation
    path = create_case(c)
    request = body(title="Deep explicit bounds", default_depth="deep")
    before = (dict(store._records), dict(store._keys), dict(store._active))
    r = c.post(path + "/configurations", headers=headers(), json=request)
    assert r.status_code == 422 and "15000" in r.text and "infeasible" in r.text.lower()
    assert (store._records, store._keys, store._active) == before
    request["limits"] = {
        "duration_ms": 15000,
        "token_units": 32768,
        "cost_microusd": 40000,
        "concurrency": 2,
    }
    corrected = c.post(path + "/configurations", headers=headers(), json=request)
    assert (
        corrected.status_code == 201
        and corrected.json()["record"]["data"]["limits"] == request["limits"]
    )
    assert corrected.json()["record"]["data"]["contract_version"] == "4c-1.1"

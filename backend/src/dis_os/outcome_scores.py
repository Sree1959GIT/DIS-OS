"""Descriptive, matched-pair scores; no imputation, clipping or calibration claim."""

from collections.abc import Sequence
from datetime import datetime
from decimal import ROUND_HALF_EVEN, Decimal, localcontext
from typing import Literal

from dis_os.contracts import EvidenceReference
from dis_os.decision_contracts import ForecastRecord
from dis_os.review_contracts import OutcomeObservation, OutcomeReview, ScoreGroup, ScoreRow

LIMITS = (
    "Fictional within-session matching/arithmetic only; not real-world calibration "
    "or decision accuracy.",
    "Denominators count matched forecast/outcome pairs, not independent people/events; "
    "tiny or selected samples cannot establish adequacy.",
    "Original and revised forecasts are separate cohorts; each forecast uses only "
    "its latest authorized observation/correction.",
    "No imputation, probability clipping, FX/horizon conversion, causal attribution "
    "or unchosen counterfactual outcomes.",
    "Interval/quantile metrics abstain: no interval/quantile forecast contract is supported. "
    "Real sample adequacy/reliability/backtests are not established.",
)


def ref(record: ForecastRecord | OutcomeObservation) -> EvidenceReference:
    return EvidenceReference(record_id=record.id, version=record.version)


def matched_pair_metrics(
    pairs: Sequence[tuple[Decimal, Decimal]], binary: bool
) -> dict[str, str | None]:
    """Shared six-place arithmetic. Empty samples abstain without dividing."""
    if not pairs:
        return {"brier": None, "mae": None, "rmse": None}
    with localcontext() as arithmetic:
        arithmetic.prec, arithmetic.rounding = 40, ROUND_HALF_EVEN
        n = len(pairs)
        mse = sum(((p - y) ** 2 for p, y in pairs), Decimal(0)) / n

        def number(value: Decimal) -> str:
            rounded = value.quantize(Decimal("0.000001"))
            return format(abs(rounded) if rounded == 0 else rounded, ".6f")

        return {
            "brier": number(mse) if binary else None,
            "mae": None if binary else number(sum((abs(p - y) for p, y in pairs), Decimal(0)) / n),
            "rmse": None if binary else number(mse.sqrt()),
        }


def score_outcomes(
    entries: Sequence[tuple[ForecastRecord, OutcomeObservation | None, bool]], now: datetime
) -> OutcomeReview:
    rows: list[ScoreRow] = []
    batches: dict[tuple[str, ...], list[tuple[ForecastRecord, Decimal, Decimal]]] = {}
    for forecast, observation, permitted in entries:
        if not permitted:
            rows.append(
                ScoreRow(
                    forecast=ref(forecast),
                    state="withheld",
                    exclusion="Current content eligibility/access cannot be established",
                )
            )
            continue
        d = forecast.data
        excluded = None
        state: str = (
            observation.data.state
            if observation
            else "not_yet_due"
            if now < forecast.target_end
            else "missing"
        )
        if observation and state == "not_yet_due" and now >= forecast.target_end:
            state = "overdue_missing"
        if not forecast.selected_option:
            state, excluded = (
                "unobserved_alternative",
                "Unchosen option: no observed counterfactual is inferred",
            )
        elif now < forecast.target_end:
            excluded = "Target window has not closed"
        elif observation is None:
            excluded = "No matched outcome has been entered"
        elif observation.data.state != "observed":
            excluded = "Outcome is " + (
                "overdue_missing (earlier not_yet_due check-in)"
                if observation.data.state == "not_yet_due"
                else observation.data.state
            )
        elif observation.data.value is None:
            excluded = "Observed value is missing; no imputation"
        elif (
            observation.data.metric,
            observation.data.population,
            observation.data.context,
            observation.data.target_start,
            observation.data.target_end,
        ) != (d.metric, d.population, d.context, d.target_start, forecast.target_end):
            excluded = "Incompatible metric/population/unit/currency/horizon/window"
        elif (
            observation.data.event_time < d.target_start
            or observation.data.event_time > forecast.target_end
            or observation.data.available_at > now
            or observation.freshness.created_at > now
            or observation.data.available_at < observation.data.event_time
        ):
            excluded = "Outcome event/availability/entry time is incompatible"
        elif d.status != "estimable" or d.point is None:
            excluded = "Forecast was not estimable; no numeric prediction is invented"
        elif d.outcome_type is None or d.resolution_rule is None:
            excluded = (
                "No explicit frozen outcome type/resolution rule; "
                "legacy/unclassified forecast abstains"
            )
        elif d.outcome_type == "binary_event" and (
            d.context.unit != "probability"
            or not Decimal(0) <= Decimal(d.point) <= Decimal(1)
            or Decimal(observation.data.value) not in (Decimal(0), Decimal(1))
        ):
            excluded = "Binary scoring needs p in[0,1] and a resolved outcome exactly0 or1"
        elif d.outcome_type == "continuous_point" and d.context.unit not in ("count", "currency"):
            excluded = "Continuous point scoring does not support these units"
        if (
            excluded is None
            and observation is not None
            and d.point is not None
            and d.resolution_rule is not None
            and observation.data.value is not None
        ):
            group_key = (
                d.metric,
                d.population,
                d.context.model_dump_json(),
                d.resolution_rule,
                d.outcome_type or "",
                "revised" if forecast.previous_forecast else "original",
            )
            batches.setdefault(group_key, []).append(
                (forecast, Decimal(d.point), Decimal(observation.data.value))
            )
        rows.append(
            ScoreRow(
                forecast=ref(forecast),
                selection=forecast.selection,
                metric=d.metric,
                population=d.population,
                context=d.context,
                target_start=d.target_start,
                target_end=forecast.target_end,
                issued_at=forecast.issued_at,
                point=d.point,
                observation=ref(observation) if observation else None,
                outcome=observation.data.value if observation else None,
                event_time=observation.data.event_time if observation else None,
                available_at=observation.data.available_at if observation else None,
                entered_at=observation.freshness.created_at if observation else None,
                external_changes=observation.data.external_changes if observation else None,
                implementation_deviations=observation.data.implementation_deviations
                if observation
                else None,
                state=state,
                exclusion=excluded,
                scored=excluded is None,
            )
        )
    groups = []
    with localcontext() as arithmetic:
        arithmetic.prec, arithmetic.rounding = 40, ROUND_HALF_EVEN

        for batch_key, pairs in batches.items():
            f = pairs[0][0]
            n = len(pairs)
            method: Literal["brier", "mae_rmse"] = (
                "brier" if f.data.outcome_type == "binary_event" else "mae_rmse"
            )
            groups.append(
                ScoreGroup(
                    metric=f.data.metric,
                    population=f.data.population,
                    context=f.data.context,
                    resolution_rule=f.data.resolution_rule or "",
                    method=method,
                    cohort="revised" if batch_key[-1] == "revised" else "original",
                    n=n,
                    denominator=n,
                    **matched_pair_metrics([(p, y) for _, p, y in pairs], method == "brier"),
                )
            )
    scored = sum(r.scored for r in rows)
    return OutcomeReview(
        rows=tuple(rows),
        groups=tuple(groups),
        total_visible_forecasts=len(rows),
        scored=scored,
        excluded=len(rows) - scored,
        abstained=scored == 0,
        limitations=LIMITS,
        checked_at=now,
    )

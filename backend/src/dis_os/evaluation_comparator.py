"""Typed offline boundary. Registered fixtures exercise harness mechanics only."""

from typing import Protocol

from pydantic import AwareDatetime

from dis_os.case_contracts import DecisionCase
from dis_os.contracts import Contract


class ComparatorContext(Contract):
    case: DecisionCase
    snapshot_hash: str
    cutoff: AwareDatetime
    configuration_hash: str
    token_budget: int


class ComparatorReply(Contract):
    text: str


class OfflineComparator(Protocol):
    def execute(self, context: ComparatorContext) -> ComparatorReply: ...


class FixtureComparator:
    """The same finite neutral output in both arms cannot establish architecture quality."""

    def execute(self, context: ComparatorContext) -> ComparatorReply:
        text = (
            "Fictional harness response. Objective: "
            + context.case.question
            + (
                " Explicit assumption: supplied inputs are illustrative. Missing "
                "professional/live evidence requires user review."
            )
        )
        if len(text.encode()) > context.token_budget * 4:
            raise ValueError("Declared fixture budget cannot fit the common authorized context")
        return ComparatorReply(text=text)

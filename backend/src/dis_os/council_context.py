"""Server-owned projection and recursive domain guard, independent of the provider."""

from collections.abc import Mapping

from dis_os.contracts import ContextDomain
from dis_os.council_contracts import CalculationContext
from dis_os.quant_contracts import CalculationResult


def calculation_context(record: CalculationResult) -> CalculationContext:
    return CalculationContext(
        id=record.id,
        input_reference=record.input_reference,
        case_reference=record.case_reference,
        evidence_references=record.input_snapshot.data.evidence,
        assumption_statement=record.input_snapshot.data.assumption_statement,
        specification=record.input_snapshot.data.specification,
        created_at=record.created_at,
        reproducibility=record.reproducibility,
        output=record.output,
    )


def require_domains(value: object, allowed: tuple[ContextDomain, ...]) -> None:
    """Check all tagged records, including metadata reached through nested containers.

    Untagged free text is data within its explicitly typed parent domain, never a
    capability. Typed projections do not carry arbitrary maps or repository objects.
    """
    if isinstance(value, Mapping):
        if "domain" in value and value["domain"] not in allowed:
            raise ValueError("Specialist context domain denied")
        for nested in value.values():
            require_domains(nested, allowed)
    elif isinstance(value, (tuple, list)):
        for nested in value:
            require_domains(nested, allowed)

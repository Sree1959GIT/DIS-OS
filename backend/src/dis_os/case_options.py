"""Write-time option identity policy; saved display labels are never rewritten."""

import unicodedata
from collections.abc import Sequence

MAX_CASE_OPTIONS = 30


def duplicate_option_error(options: Sequence[str]) -> str | None:
    seen: dict[str, int] = {}
    for position, label in enumerate(options, start=1):
        key = " ".join(unicodedata.normalize("NFKC", label).casefold().split())
        if key in seen:
            return (
                "Option labels must be unique after Unicode NFKC normalization, "
                "case folding and whitespace folding. Correct labels at positions "
                f"{seen[key]} and {position}."
            )
        seen[key] = position
    return None


def option_correction(options: Sequence[str]) -> str | None:
    error = duplicate_option_error(options)
    return (
        error + " Open Edit question, options and constraints, correct the labels "
        "and save a new case version. Earlier snapshots and selections remain unchanged."
        if error
        else None
    )

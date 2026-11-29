"""Publish this application's OpenAPI contract, or fail on unreviewed drift."""

import argparse
import json
from pathlib import Path

from dis_os.api import Services, create_app
from dis_os.contracts import utc_now
from dis_os.seed import seed_adapters


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    target = Path(__file__).resolve().parents[1] / "backend/tests/openapi.json"
    # Schema generation must never open the operator's configured local database.
    identity, registry, audit = seed_adapters(utc_now())
    content = (
        json.dumps(
            create_app(Services(identity, registry, audit)).openapi(), indent=2, sort_keys=True
        )
        + "\n"
    )
    if args.check:
        if target.read_text(encoding="utf-8") != content:
            raise SystemExit(
                "OpenAPI drift: review schema/version changes, then export the contract"
            )
        print("PASS: live OpenAPI matches committed schema.")
    else:
        target.write_text(content, encoding="utf-8")


if __name__ == "__main__":
    main()

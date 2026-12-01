"""Phase-only diagnostics around the real API; disposable storage fixtures only."""

import json
import os
import tempfile
import time
from pathlib import Path

started = time.perf_counter()


def phase(name: str) -> None:
    print(
        json.dumps({"fixture_phase": name, "milliseconds": (time.perf_counter() - started) * 1000}),
        flush=True,
    )


phase("uvicorn imported fixture module")


def make_app() -> object:
    path = Path(os.environ["DIS_OS_DATA_PATH"]).resolve()
    if path.parent.parent != Path(
        tempfile.gettempdir()
    ).resolve() or not path.parent.name.startswith("dis-os-sqlite-browser-"):
        raise RuntimeError("Owned disposable storage fixture path required")
    phase("before actual API import")
    from dis_os.api import create_app

    phase("actual API import complete")
    app = create_app()
    phase("actual API composition complete")
    return app

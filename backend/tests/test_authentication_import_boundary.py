"""Optional identity libraries do not burden the retained demo startup path."""

import json
import os
import subprocess
import sys
from pathlib import Path


def test_fresh_demo_composition_and_schema_do_not_import_oidc_or_crypto() -> None:
    code = """
import json,sys,time
start=time.perf_counter()
from dis_os.api import Services,create_app
from dis_os.seed import seed_adapters
from dis_os.contracts import utc_now
app=create_app(Services(*seed_adapters(utc_now())))
assert app.openapi()['paths']['/api/auth/session']['get']['security']==[]
optional=('authlib','cryptography','dis_os.oidc_client','dis_os.auth_storage')
blocked=[name for name in optional if name in sys.modules]
print(json.dumps({'blocked_imports':blocked,'seconds':time.perf_counter()-start}))
"""
    result = subprocess.run(
        [sys.executable, "-c", code],
        cwd=Path(__file__).resolve().parents[1],
        env=os.environ | {"DIS_OS_MODE": "local_demo"},
        capture_output=True,
        text=True,
        timeout=15,
        check=True,
    )
    assert json.loads(result.stdout)["blocked_imports"] == []

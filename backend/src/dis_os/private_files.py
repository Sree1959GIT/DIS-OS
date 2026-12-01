"""Restrict newly created fixture secrets without changing system-wide permissions."""

import csv
import io
import re
import subprocess
import sys
from pathlib import Path

from dis_os.sqlite_storage import StorageError


def restrict_private_file(path: Path) -> None:
    if path.is_symlink() or not path.is_file():
        raise StorageError("Secret file must be a newly created regular file")
    restrict(path, directory=False)


def restrict_private_directory(path: Path) -> None:
    if path.is_symlink() or not path.is_dir():
        raise StorageError("Fixture directory must be newly created and regular")
    restrict(path, directory=True)


def restrict(path: Path, *, directory: bool) -> None:
    if sys.platform != "win32":
        path.chmod(0o700 if directory else 0o600)
        return
    # chmod(0600) does not establish a Windows DACL. Use the actual process SID,
    # never a caller-supplied account/name, and only this explicitly created file.
    try:
        result = subprocess.run(
            ["whoami", "/user", "/fo", "csv", "/nh"],
            capture_output=True,
            text=True,
            check=True,
            timeout=3,
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
        sid = next(csv.reader(io.StringIO(result.stdout)))[1]
        if not re.fullmatch(r"S-1-(?:\d+-)+\d+", sid):
            raise ValueError("Invalid process SID")
        rights = "(OI)(CI)(F)" if directory else "(F)"
        subprocess.run(
            ["icacls", str(path.resolve()), "/inheritance:r", "/grant:r", f"*{sid}:{rights}"],
            capture_output=True,
            check=True,
            timeout=3,
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
    except OSError, ValueError, IndexError, StopIteration, subprocess.SubprocessError:
        raise StorageError("Cannot restrict fixture secret file to the current OS user") from None

"""Linux fixture ownership: private control pipe, live session anchor, subreaping."""

import ctypes
import os
import select
import signal
import subprocess
import sys
import time


def subreaper():
    libc = ctypes.CDLL(None, use_errno=True)
    if libc.prctl(36, 1, 0, 0, 0) != 0:  # PR_SET_CHILD_SUBREAPER
        raise OSError(ctypes.get_errno(), "Cannot establish fixture subreaper")


if sys.platform != "linux":
    raise RuntimeError("Owned fixture supervisor requires Linux or Windows")

subreaper()
read_control, write_control = os.pipe()
anchor = os.fork()
if anchor == 0:
    os.close(write_control)
    try:
        os.setsid()
        subreaper()
        target = subprocess.Popen(sys.argv[1:], stdin=subprocess.DEVNULL)
        target_pid = target.pid
        target_code = 0
        while True:
            # Reap the target and adopted descendants, never treating target exit
            # alone as tree closure. No other process can join this session.
            try:
                pid, status = os.waitpid(-1, os.WNOHANG)
            except ChildProcessError:
                os._exit(target_code)
            if pid:
                if pid == target_pid:
                    target_code = os.waitstatus_to_exitcode(status)
                continue
            if select.select([read_control], [], [], 0.01)[0]:
                os.read(read_control, 1)
                # Signal our own live group, never a rediscovered numeric ID.
                os.killpg(os.getpgrp(), signal.SIGKILL)
    except OSError:
        import traceback

        traceback.print_exc()
        os._exit(125)

os.close(read_control)
stopping = False
deadline = None
anchor_code = None
try:
    while True:
        try:
            pid, status = os.waitpid(-1, os.WNOHANG)
        except ChildProcessError:
            break
        if pid:
            if pid == anchor:
                anchor_code = os.waitstatus_to_exitcode(status)
            continue
        if not stopping and select.select([sys.stdin], [], [], 0.01)[0]:
            sys.stdin.buffer.read(1)
            stopping = True
            deadline = time.monotonic() + 5
            try:
                os.write(write_control, b"x")
            except BrokenPipeError:
                pass  # No numeric signal; still require all children reaped.
        if deadline is not None and time.monotonic() >= deadline:
            raise RuntimeError("Owned Linux descendants did not close within 5000ms")
        time.sleep(0.01)
    if anchor_code == 125 or (
        not stopping and anchor_code is not None and anchor_code < 0
    ):
        raise RuntimeError(f"Owned Linux anchor failed: {anchor_code}")
    print("DIS_OS_OWNED_JOB_CLOSED", file=sys.stderr, flush=True)
    sys.exit(0 if stopping else (anchor_code or 0))
finally:
    os.close(write_control)

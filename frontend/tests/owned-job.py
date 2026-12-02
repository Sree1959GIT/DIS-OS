"""Windows-only test supervisor: suspended assignment prevents descendant races."""

import ctypes as c
from ctypes import wintypes as w
import subprocess
import sys
import time

k = c.WinDLL("kernel32", use_last_error=True)


class STARTUP(c.Structure):
    _fields_ = [
        ("cb", w.DWORD),
        ("reserved", w.LPWSTR),
        ("desktop", w.LPWSTR),
        ("title", w.LPWSTR),
        ("x", w.DWORD),
        ("y", w.DWORD),
        ("xs", w.DWORD),
        ("ys", w.DWORD),
        ("xc", w.DWORD),
        ("yc", w.DWORD),
        ("fill", w.DWORD),
        ("flags", w.DWORD),
        ("show", w.WORD),
        ("reserved2", w.WORD),
        ("bytes", c.c_void_p),
        ("stdin", w.HANDLE),
        ("stdout", w.HANDLE),
        ("stderr", w.HANDLE),
    ]


class PROCESS(c.Structure):
    _fields_ = [
        ("process", w.HANDLE),
        ("thread", w.HANDLE),
        ("pid", w.DWORD),
        ("tid", w.DWORD),
    ]


class LIMIT(c.Structure):
    _fields_ = [
        ("process_time", c.c_longlong),
        ("job_time", c.c_longlong),
        ("flags", w.DWORD),
        ("min", c.c_size_t),
        ("max", c.c_size_t),
        ("active", w.DWORD),
        ("affinity", c.c_size_t),
        ("priority", w.DWORD),
        ("scheduling", w.DWORD),
    ]


class EXTENDED(c.Structure):
    _fields_ = [
        ("basic", LIMIT),
        ("io", c.c_ulonglong * 6),
        ("process_mem", c.c_size_t),
        ("job_mem", c.c_size_t),
        ("peak_process", c.c_size_t),
        ("peak_job", c.c_size_t),
    ]


class ACCOUNT(c.Structure):
    _fields_ = [
        ("times", c.c_longlong * 4),
        ("faults", w.DWORD),
        ("total", w.DWORD),
        ("active", w.DWORD),
        ("terminated", w.DWORD),
    ]


for name, args, result in [
    ("CreateJobObjectW", [c.c_void_p, w.LPCWSTR], w.HANDLE),
    ("SetInformationJobObject", [w.HANDLE, c.c_int, c.c_void_p, w.DWORD], w.BOOL),
    (
        "QueryInformationJobObject",
        [w.HANDLE, c.c_int, c.c_void_p, w.DWORD, c.c_void_p],
        w.BOOL,
    ),
    ("AssignProcessToJobObject", [w.HANDLE, w.HANDLE], w.BOOL),
    ("TerminateJobObject", [w.HANDLE, w.UINT], w.BOOL),
    ("CloseHandle", [w.HANDLE], w.BOOL),
    ("ResumeThread", [w.HANDLE], w.DWORD),
    ("GetStdHandle", [w.DWORD], w.HANDLE),
    ("GetExitCodeProcess", [w.HANDLE, c.POINTER(w.DWORD)], w.BOOL),
    (
        "CreateProcessW",
        [
            w.LPCWSTR,
            w.LPWSTR,
            c.c_void_p,
            c.c_void_p,
            w.BOOL,
            w.DWORD,
            c.c_void_p,
            w.LPCWSTR,
            c.POINTER(STARTUP),
            c.POINTER(PROCESS),
        ],
        w.BOOL,
    ),
]:
    fn = getattr(k, name)
    fn.argtypes = args
    fn.restype = result


def require(ok):
    if not ok:
        raise c.WinError(c.get_last_error())


job = k.CreateJobObjectW(None, None)
require(job)
p = PROCESS()
try:
    limits = EXTENDED()
    limits.basic.flags = 0x2000  # KILL_ON_JOB_CLOSE, no breakaway.
    require(k.SetInformationJobObject(job, 9, c.byref(limits), c.sizeof(limits)))
    startup = STARTUP()
    startup.cb = c.sizeof(startup)
    startup.flags = 0x100
    startup.stdin = k.GetStdHandle(-10 & 0xFFFFFFFF)
    startup.stdout = k.GetStdHandle(-11 & 0xFFFFFFFF)
    startup.stderr = k.GetStdHandle(-12 & 0xFFFFFFFF)
    command = c.create_unicode_buffer(subprocess.list2cmdline(sys.argv[1:]))
    require(
        k.CreateProcessW(
            None,
            command,
            None,
            None,
            True,
            0x08000004,
            None,
            None,
            c.byref(startup),
            c.byref(p),
        )
    )
    try:
        require(k.AssignProcessToJobObject(job, p.process))
    except BaseException:
        # Assignment failed while suspended: terminate only this new handle.
        k.TerminateProcess.argtypes = [w.HANDLE, w.UINT]
        k.TerminateProcess(p.process, 1)
        raise
    if k.ResumeThread(p.thread) == 0xFFFFFFFF:
        raise c.WinError(c.get_last_error())
    k.PeekNamedPipe.argtypes = [
        w.HANDLE,
        c.c_void_p,
        w.DWORD,
        c.c_void_p,
        c.POINTER(w.DWORD),
        c.c_void_p,
    ]
    k.PeekNamedPipe.restype = w.BOOL
    deadline = None
    while True:
        available = w.DWORD()
        pipe_open = k.PeekNamedPipe(
            startup.stdin, None, 0, None, c.byref(available), None
        )
        if (not pipe_open or available.value) and deadline is None:
            require(k.TerminateJobObject(job, 1))
            deadline = time.monotonic() + 5
        accounting = ACCOUNT()
        require(
            k.QueryInformationJobObject(
                job, 1, c.byref(accounting), c.sizeof(accounting), None
            )
        )
        if accounting.active == 0:
            break
        if deadline is not None and time.monotonic() >= deadline:
            raise RuntimeError(
                f"Owned job still has {accounting.active} active processes"
            )
        time.sleep(0.01)
    code = w.DWORD()
    require(k.GetExitCodeProcess(p.process, c.byref(code)))
    print("DIS_OS_OWNED_JOB_CLOSED", file=sys.stderr, flush=True)
    sys.exit(0 if deadline else code.value)
finally:
    if p.thread:
        k.CloseHandle(p.thread)
    if p.process:
        k.CloseHandle(p.process)
    k.CloseHandle(job)

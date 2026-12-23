"""Keeps rendering from bringing the computer down (it did on 2026-12-22: a dozen Blenders at once, black screen).

Every Blender and every ffmpeg of this folder is started here. The limits count for the whole computer, not per command:
however many terminals and Claude sessions are open, only HEAVY.places Blenders run at the same time, the others wait in line.

    before the start   a free place, enough free memory, enough free graphics memory
    while it runs      low priority, a hard limit for CPU and memory (Windows job object)
    in an emergency    memory almost full: the program is stopped and tried again later
    afterwards         nothing is left behind, even if the caller was killed

guard.py status                         what is free, which places are taken
guard.py blender [arguments ...]        Blender by hand, never start blender.exe directly
guard.py check [arguments ...]          the same for scripts that render nothing (test_moves.py, test_drawn.py): no graphics card, a light place
"""
import collections
import ctypes
import ctypes.wintypes as wt
import msvcrt
import os
import pathlib
import subprocess
import sys
import tempfile
import time

BLENDER = "E:/Programmieren/tools/blender-4.5.9-windows-x64/blender.exe"
LOCKS = pathlib.Path(os.environ.get("LOCALAPPDATA", tempfile.gettempdir())) / "pysio-guard"

Kind = collections.namedtuple("Kind", "name places memory cpu gpu")          # memory: GB per program; cpu: percent of the whole computer per program
HEAVY = Kind("blender", 2, 6.0, 35, True)
LIGHT = Kind("light", 2, 4.0, 15, False)          # ffmpeg, putting layers together

SPARE = 4.0                     # GB that must stay free for everything else, counted before a start
GPU_START = 4.5                 # GB in use on the 8 GB card; above this no Blender starts
STOP = dict(ram=1.5, commit=2.5)          # GB free; below this a running program is stopped
RAMP = 2.0                      # seconds between two starts, so that the first one's memory is seen by the second


class TooFull(RuntimeError):
    pass


# ================================================================== what is free
k32 = ctypes.WinDLL("kernel32", use_last_error=True)
pdh = ctypes.WinDLL("pdh")


class _Memory(ctypes.Structure):
    _fields_ = [("length", wt.DWORD), ("load", wt.DWORD)] + [(n, ctypes.c_ulonglong) for n in ("total", "free", "page_total", "page_free", "v_total", "v_free", "v_ext")]


class _Value(ctypes.Structure):
    _fields_ = [("status", wt.DWORD), ("value", ctypes.c_double)]


class _Item(ctypes.Structure):
    _fields_ = [("name", wt.LPWSTR), ("v", _Value)]


def _gpu():
    """GB in use on the graphics card (the fullest one); 0 if Windows does not tell."""
    q, c = ctypes.c_void_p(), ctypes.c_void_p()
    if pdh.PdhOpenQueryW(None, None, ctypes.byref(q)):
        return 0.0
    try:
        if pdh.PdhAddEnglishCounterW(q, r"\GPU Adapter Memory(*)\Dedicated Usage", None, ctypes.byref(c)) or pdh.PdhCollectQueryData(q):
            return 0.0
        size, n = wt.DWORD(0), wt.DWORD(0)
        pdh.PdhGetFormattedCounterArrayW(c, 0x200, ctypes.byref(size), ctypes.byref(n), None)
        buf = ctypes.create_string_buffer(size.value or 1)
        if pdh.PdhGetFormattedCounterArrayW(c, 0x200, ctypes.byref(size), ctypes.byref(n), buf):
            return 0.0
        rows = ctypes.cast(buf, ctypes.POINTER(_Item))
        return max((rows[i].v.value for i in range(n.value)), default=0.0) / 2 ** 30
    finally:
        pdh.PdhCloseQuery(q)


def room():
    """GB: free memory, free memory including the page file, graphics memory in use."""
    m = _Memory(length=ctypes.sizeof(_Memory))
    k32.GlobalMemoryStatusEx(ctypes.byref(m))
    return dict(ram=m.free / 2 ** 30, commit=m.page_free / 2 ** 30, gpu=_gpu())


def lacks(kind):
    """Why nothing of this kind may start now; empty if it may."""
    r, need = room(), kind.memory + SPARE
    out = [f"{n} {r[k]:.1f} GB free, {need:.0f} needed" for n, k in (("memory", "ram"), ("memory with page file", "commit")) if r[k] < need]
    if kind.gpu and r["gpu"] > GPU_START:
        out.append(f"graphics card {r['gpu']:.1f} GB in use, {GPU_START} allowed")
    return ", ".join(out)


# ================================================================== places
class Place:
    """A locked file. Windows frees it when the program that holds it ends, however it ends."""

    def __init__(self, name):
        LOCKS.mkdir(parents=True, exist_ok=True)
        self.path = LOCKS / f"{name}.lock"
        self.f = None

    def take(self):
        f = open(self.path, "a+b")
        try:
            f.seek(0)
            msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            f.close()
            return False
        self.f = f
        return True

    def free(self):
        if self.f:
            self.f.seek(0)
            msvcrt.locking(self.f.fileno(), msvcrt.LK_UNLCK, 1)
            self.f.close()
            self.f = None


# ================================================================== limits while it runs
class _Basic(ctypes.Structure):
    _fields_ = [("t1", ctypes.c_int64), ("t2", ctypes.c_int64), ("flags", wt.DWORD), ("ws1", ctypes.c_size_t), ("ws2", ctypes.c_size_t), ("procs", wt.DWORD), ("affinity", ctypes.c_size_t), ("priority", wt.DWORD), ("sched", wt.DWORD)]


class _Extended(ctypes.Structure):
    _fields_ = [("basic", _Basic), ("io", ctypes.c_ulonglong * 6), ("process_memory", ctypes.c_size_t), ("job_memory", ctypes.c_size_t), ("peak_process", ctypes.c_size_t), ("peak_job", ctypes.c_size_t)]


class _Cpu(ctypes.Structure):
    _fields_ = [("flags", wt.DWORD), ("rate", wt.DWORD)]


k32.CreateJobObjectW.restype = ctypes.c_void_p
k32.CreateJobObjectW.argtypes = [ctypes.c_void_p, wt.LPCWSTR]
k32.SetInformationJobObject.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_void_p, wt.DWORD]
k32.QueryInformationJobObject.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_void_p, wt.DWORD, ctypes.c_void_p]
k32.AssignProcessToJobObject.argtypes = [ctypes.c_void_p, ctypes.c_void_p]
k32.TerminateJobObject.argtypes = [ctypes.c_void_p, wt.UINT]
k32.CloseHandle.argtypes = [ctypes.c_void_p]


class Job:
    def __init__(self, kind):
        self.h = k32.CreateJobObjectW(None, None)
        x = _Extended()
        x.basic.flags = 0x2000 | 0x200 | 0x20          # ends with its owner, memory of all its programs, priority
        x.basic.priority = 0x4000                       # below normal
        x.job_memory = int(kind.memory * 2 ** 30)
        self._set(9, x)
        self._set(15, _Cpu(1 | 4, kind.cpu * 100))      # hard limit

    def _set(self, what, value):
        if not k32.SetInformationJobObject(self.h, what, ctypes.byref(value), ctypes.sizeof(value)):
            raise ctypes.WinError(ctypes.get_last_error())

    def add(self, p):
        if not k32.AssignProcessToJobObject(self.h, int(p._handle)) and p.poll() is None:
            raise ctypes.WinError(ctypes.get_last_error())

    def peak(self):
        x = _Extended()
        k32.QueryInformationJobObject(self.h, 9, ctypes.byref(x), ctypes.sizeof(x), None)
        return x.peak_job / 2 ** 30

    def stop(self):
        k32.TerminateJobObject(self.h, 99)

    def close(self):
        k32.CloseHandle(self.h)


# ================================================================== start
def say(text):
    print(f"   [guard] {text}", file=sys.stderr, flush=True)


def _get_in(kind, patience):
    """Waits for a place and for enough room. Returns (place, its number) with the start lock taken."""
    begin, told = time.time(), 0.0
    door = Place("start")
    while True:
        why = f"all {kind.places} places for {kind.name} are taken"
        if door.take():
            for i in range(kind.places):
                place = Place(f"{kind.name}-{i}")
                if place.take():
                    why = lacks(kind)
                    if not why:
                        return door, place, i
                    place.free()
                    break
            door.free()
        now = time.time()
        if now - begin > patience:
            raise TooFull(f"waited {patience:.0f} s: {why}")
        if now - told > 60 and now - begin > 5:
            say(f"waiting: {why}")
            told = now
        time.sleep(.3)


def _once(cmd, kind, patience, **more):
    door, place, number = _get_in(kind, patience)
    job = None
    try:
        try:
            job = Job(kind)
            with tempfile.TemporaryFile() as out:
                p = subprocess.Popen([str(c) for c in cmd], stdin=subprocess.DEVNULL, stdout=out, stderr=subprocess.STDOUT, creationflags=0x4000, **more)
                try:
                    job.add(p)
                except OSError:
                    p.kill()
                    raise
                started, full = time.time(), None
                while p.poll() is None:
                    now = time.time()
                    if door and now - started > RAMP:
                        door.free()
                        door = None
                    r = room()
                    if any(r[k] < v for k, v in STOP.items()):
                        full = full or now
                        if now - full > 1 + 4 * (kind.places - 1 - number):          # one after the other, the last place first
                            job.stop()
                            p.wait()
                            raise TooFull(f"stopped: only {r['ram']:.1f} GB memory, {r['commit']:.1f} GB with page file left")
                    else:
                        full = None
                    try:
                        p.wait(.5)
                    except subprocess.TimeoutExpired:
                        pass
                out.seek(0)
                r = subprocess.CompletedProcess(cmd, p.returncode, out.read().decode("utf8", "replace").replace("\r\n", "\n"))
                r.peak = job.peak()
                return r
        finally:
            if job:
                job.close()
    finally:
        if door:
            door.free()
        place.free()


def run(cmd, kind=HEAVY, check=False, tries=3, patience=3 * 3600, **more):
    """Like subprocess.run with the output (also errors) in .stdout; .peak is the most memory it had, in GB."""
    for i in range(tries):
        try:
            r = _once(cmd, kind, patience, **more)
            break
        except TooFull as e:
            if i == tries - 1 or str(e).startswith("waited"):
                raise
            say(f"{e}; trying again in 30 s")
            time.sleep(30)
    if check and r.returncode:
        raise RuntimeError(f"{pathlib.Path(str(cmd[0])).name} failed ({r.returncode}):\n{r.stdout[-3000:]}")
    return r


def blender(*args, kind=HEAVY, **more):
    return run([BLENDER, *args], kind, **more)


def status():
    r = room()
    print(f"free memory {r['ram']:.1f} GB, with page file {r['commit']:.1f} GB, graphics card {r['gpu']:.1f} GB in use")
    for kind in (HEAVY, LIGHT):
        taken = 0
        for i in range(kind.places):
            place = Place(f"{kind.name}-{i}")
            if place.take():
                place.free()
            else:
                taken += 1
        print(f"{kind.name}: {taken} of {kind.places} places taken, {'may start' if not lacks(kind) else 'must wait: ' + lacks(kind)}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8", errors="replace")
    if sys.argv[1:2] == ["status"]:
        status()
    elif sys.argv[1:2] in (["blender"], ["check"]):
        r = blender(*sys.argv[2:], kind=HEAVY if sys.argv[1] == "blender" else LIGHT)
        print(r.stdout)
        say(f"most memory used: {r.peak:.1f} GB")
        sys.exit(r.returncode)
    else:
        sys.exit(__doc__)

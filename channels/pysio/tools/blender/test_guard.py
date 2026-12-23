"""Checks of the overload guard (about 15 s, small on purpose):   ../../.cache/venv/Scripts/python.exe test_guard.py"""
import concurrent.futures as cf
import ctypes
import pathlib
import subprocess
import sys
import tempfile
import time
import unittest

import guard

PY = sys.executable
HERE = pathlib.Path(__file__).resolve().parent
PLENTY = dict(ram=20.0, commit=20.0, gpu=1.0)


def alive(pid):
    h = ctypes.windll.kernel32.OpenProcess(0x1000, False, pid)
    if not h:
        return False
    code = ctypes.c_ulong()
    ctypes.windll.kernel32.GetExitCodeProcess(ctypes.c_void_p(h), ctypes.byref(code))
    ctypes.windll.kernel32.CloseHandle(ctypes.c_void_p(h))
    return code.value == 259


class Guard(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = pathlib.Path(self.tmp.name)
        self.keep = guard.LOCKS, guard.room
        guard.LOCKS = self.dir
        guard.room = lambda: dict(PLENTY)

    def tearDown(self):
        guard.LOCKS, guard.room = self.keep
        self.tmp.cleanup()

    def test_real_numbers_make_sense(self):
        r = self.keep[1]()
        self.assertTrue(1 < r["ram"] < 512 and 1 < r["commit"] < 1024, r)
        self.assertTrue(0 < r["gpu"] < 64, r)

    def test_never_more_at_once_than_there_are_places_even_from_two_programs(self):
        code = "import sys,time,pathlib; d=pathlib.Path(sys.argv[1]); f=d/(str(time.time_ns())+'.on'); f.touch(); print(len(list(d.glob('*.on')))); time.sleep(3); f.unlink()"
        outer = ("import sys,pathlib,concurrent.futures as cf; sys.path.insert(0,sys.argv[1]); import guard; guard.LOCKS=pathlib.Path(sys.argv[2]); guard.RAMP=0; guard.room=lambda: dict(ram=20,commit=20,gpu=1)\n"
                 "with cf.ThreadPoolExecutor(2) as ex:\n    print(*[r.stdout.strip() for r in ex.map(lambda _: guard.run([sys.executable,'-c',sys.argv[3],sys.argv[2]]), range(2))])")
        ps = [subprocess.Popen([PY, "-c", outer, str(HERE), str(self.dir), code], stdout=subprocess.PIPE, text=True) for _ in range(2)]
        seen = [int(v) for p in ps for v in p.communicate(timeout=60)[0].split()]
        self.assertEqual(len(seen), 4)
        self.assertLessEqual(max(seen), guard.HEAVY.places)
        self.assertEqual(max(seen), guard.HEAVY.places)

    def test_waits_until_there_is_room(self):
        begin = time.time()
        guard.room = lambda: dict(PLENTY, ram=20.0 if time.time() - begin > 1.5 else 3.0)
        guard.run([PY, "-c", "pass"])
        self.assertGreater(time.time() - begin, 1.4)

    def test_waits_for_the_graphics_card_only_if_needed(self):
        guard.room = lambda: dict(PLENTY, gpu=7.5)
        with self.assertRaises(guard.TooFull):
            guard.run([PY, "-c", "pass"], patience=1)
        guard.run([PY, "-c", "pass"], guard.LIGHT, patience=1)

    def test_a_program_cannot_take_more_memory_than_allowed(self):
        small = guard.HEAVY._replace(memory=.3)
        ok = guard.run([PY, "-c", "b=bytearray(100*2**20)"], small)
        big = guard.run([PY, "-c", "b=bytearray(600*2**20)"], small)
        self.assertEqual(ok.returncode, 0)
        self.assertNotEqual(big.returncode, 0)
        self.assertIn("MemoryError", big.stdout)

    def test_stops_its_program_when_the_computer_gets_full(self):
        begin = time.time()
        guard.room = lambda: dict(PLENTY, commit=20.0 if time.time() - begin < 1 else 1.0)
        with self.assertRaises(guard.TooFull):
            guard.run([PY, "-c", "import time; time.sleep(60)"], tries=1)
        self.assertLess(time.time() - begin, 25)

    def test_nothing_is_left_behind_when_the_caller_is_killed(self):
        note = self.dir / "pid"
        outer = "import sys,pathlib; sys.path.insert(0,sys.argv[1]); import guard; guard.LOCKS=pathlib.Path(sys.argv[2]); guard.room=lambda: dict(ram=20,commit=20,gpu=1); guard.run([sys.executable,'-c','import os,sys,time; open(sys.argv[1],\"w\").write(str(os.getpid())); time.sleep(60)',sys.argv[3]])"
        p = subprocess.Popen([PY, "-c", outer, str(HERE), str(self.dir), str(note)])
        end = time.time() + 15
        while not (note.exists() and note.read_text()) and time.time() < end:
            time.sleep(.1)
        pid = int(note.read_text())
        self.assertTrue(alive(pid))
        p.kill()
        p.wait()
        time.sleep(1)
        self.assertFalse(alive(pid))
        guard.run([PY, "-c", "pass"], patience=5)          # and its place is free again

    def test_runs_with_low_priority(self):
        r = guard.run([PY, "-c", "import ctypes; k=ctypes.windll.kernel32; k.GetCurrentProcess.restype=ctypes.c_void_p; print(hex(k.GetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()))))"])
        self.assertEqual(r.stdout.strip(), "0x4000")


if __name__ == "__main__":
    unittest.main()

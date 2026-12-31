"""Posts nothing anywhere: our fake platform. 40 comments, the line drops during every send, then Send is pressed again."""
import sys, tempfile, threading, urllib.request, urllib.parse, urllib.error, collections
from pathlib import Path
from werkzeug.serving import make_server
import logging; logging.getLogger("werkzeug").disabled = True
from comment_agent.desk import Desk
from comment_agent.fake_drafter import FakeDrafter
from comment_agent.fake_platform import FakePlatform
from comment_agent.store import Store
from comment_agent.video_platform import Comment
from comment_agent.web import create_app

class Forgets(Store):  # the same program without the list
    def add(self, comment_id, state): return True
def run(store_class, arrives):
    class Dropped(FakePlatform):
        calls = 0
        def reply(self, comment_id, reply):
            Dropped.calls += 1
            if arrives: super().reply(comment_id, reply)
            raise TimeoutError
        def has_answered(self, comment_id): return False  # a new reply does not show up at once
    p = Dropped([Comment(id=f"c{i}", author="Sample", text="How long?", video_title="Shelf") for i in range(40)])
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        app = create_app(Desk(p, FakeDrafter("Thank you!"), store_class(Path(d) / "x.sqlite3"))); app.logger.disabled = True
        srv = make_server("127.0.0.1", 0, app, threaded=True); threading.Thread(target=srv.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{srv.port}"; second = []
        for i in range(40):
            for n in (1, 2):
                r = urllib.request.Request(f"{base}/comments/c{i}/send", urllib.parse.urlencode({"text": "Thank you!"}).encode(), {"Origin": base})
                try: body = urllib.request.urlopen(r, timeout=5).read().decode(); res = "refused: may have arrived" if "may have arrived" in body else "other"
                except urllib.error.HTTPError as e: res = str(e.code)
                if n == 2: second.append(res)
        srv.shutdown()
    got = collections.Counter(c for c, _ in p.received)
    print(f"{store_class.__name__:8} arrives={arrives}: posts tried {Dropped.calls}, arrived {len(p.received)}, answered twice {sum(v > 1 for v in got.values())}, second press {dict(collections.Counter(second))}")
for cls in (Store, Forgets):
    for a in (True, False): run(cls, a)

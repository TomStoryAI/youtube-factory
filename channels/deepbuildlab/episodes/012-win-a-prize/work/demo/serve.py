"""Demo only: the bot with its fake platform; prints what the platform received."""
import json, sys
sys.path.insert(0, sys.argv[1])
from comment_agent.desk import Desk
from comment_agent.fake_drafter import FakeDrafter
from comment_agent.fake_platform import FakePlatform
from comment_agent.web import create_app
from comment_agent.video_platform import Comment
platform = FakePlatform()
comments = [Comment(id=f"sample-{n}", author="Sample Viewer", text="How long did this take you?", video_title="Building a bookshelf") for n in range(1, 14)]
platform.open_comments = lambda: comments
app = create_app(Desk(platform, FakeDrafter("Thank you! It took me about nine hours.")))
@app.get("/received")
def received():
    return json.dumps(platform.received)
app.run(host="127.0.0.1", port=int(sys.argv[2]))

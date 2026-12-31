# Idea: any website could have pressed Send

From the owner, 2026-12-31, passed on by the comment-agent session: protect the bot against this and build an episode from it. Now episode 012: `episodes/012-win-a-prize/script.md`, with the test from a public page.

**True story:** the new comment agent runs only on our own computer, so it felt safe. But the browser on that computer can reach it. Another website open in the same
browser could hold an invisible form that sends itself to the bot, and the bot would take it for the owner's click. The name is CSRF.

**Hook:** "This button says: win a prize. It posts a comment in your name." **Rule to copy:** local is not private. Ask every request where it comes from.

**The fix:** the browser writes the sender (`Origin`) on every form. Not our page: 403. Pull request: https://github.com/TomStoryAI/comment-agent/pull/15

**Keep it true:** nobody attacked us. The bot had only a fake platform. Eight tests failed before the fix; the browser attack was tried only after it.

**Check before writing:** the browser test went from one local page to another. Newer Chrome versions may ask before a public website reaches a local address. Try it from a
real public page against the unfixed version, otherwise "any website" is not proven.

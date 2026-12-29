# ADR-0010: Comment replies stay in the dashboard, with a closed model call

- **Status:** accepted
- **Date:** 2026-12-29
- **Context:** Drafts came from a model call that saw all comments at once and inherited the whole environment. The rules against links and
  names were not used by the Send button. Only one channel could reply on YouTube, and none on Instagram.
- **Decision:** Repair the dashboard instead of building a separate agent. Haiku gets one comment per call, without tools, project files or
  tokens. One rule set checks the draft and, again, the text that is sent. Every reply needs a click. Instagram and TikTok use the channel's
  signed-in Chrome window; Instagram's API is used only where a token exists.
- **Consequences:** No new service, key or database. The dashboard process holds the logins, so the safety of a reply rests on the rules, the
  click and the localhost checks. Page changes at Instagram or TikTok can break sending.
- **Alternatives considered:** Docker, a cloud service or a separate sending program (more to maintain, no gain against a tricked session on the
  same account); Instagram's API for all channels (a Meta app and permissions per account); fixed answers (rejected by the owner).

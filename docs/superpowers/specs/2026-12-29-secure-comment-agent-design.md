# Comment agent: design

Date: 2026-12-29 · Status: built · Plan: `docs/superpowers/plans/2026-12-29-comment-agent.md` · Decision: ADR-0010

**Goal.** The dashboard drafts replies to viewers with Haiku and a persona per channel, and sends them to YouTube, Instagram and TikTok from this
computer after the owner's click.

**Fixed points of the owner:** all three platforms from this computer · a persona instead of fixed answers · local · logging, tracing and attack
tests · a human sends every reply.

**Left out on purpose:** Docker, cloud, database, timer, automatic sending, a second program for sending. The first design had most of them, for a
channel with one open comment. The dashboard already had drafts and a Send button; repairing it was smaller and safer.

## How it works

```mermaid
flowchart LR
  O[Owner] -->|Send, one reply per click| D[Dashboard<br/>127.0.0.1]
  PE[Persona<br/>voice.md] --> D
  D -->|one comment| H[Haiku<br/>closed call]
  H -->|text only| R[Rules]
  R --> D
  D -->|approved text| R2[Same rules again<br/>and the history]
  R2 --> Y[YouTube API]
  R2 --> I[Instagram<br/>the channel's Chrome]
  R2 --> T[TikTok Studio<br/>the channel's Chrome]
```

| Part | Reads strangers' text | Has a login that can reply | Can act |
|---|---|---|---|
| **Haiku** | **yes** | **no** | **no**, it returns text |
| Dashboard | shows it as plain text | yes | only after a click, only one checked text |

1. **Haiku** (`comments/haiku.ts`) runs through the existing Claude Code login with no tools, no project settings, an empty folder and a short
   list of environment variables. One call per comment. The author's name is not sent. The answer is `reply`, `skip` or `owner`.
2. **Rules** (`tools/comments/rules.mjs`): one line, no links except the channel's `replyLinks`, no @names, no phone numbers, no hidden
   characters, at most 200 characters (TikTok 150). A refused draft is shown as a reason, never repaired by a model.
3. **Sending** (`comments/reply.ts`) checks the rules again for whatever stands in the box, and the history: no second reply to a comment, no
   reply used before, 30 a day at most. It writes `sending`, sends, and writes `sent`. After a silence it asks the owner to look instead of
   trying again.
4. **Instagram and TikTok** use the Chrome window in which the channel is signed in, the same one that uploads. Instagram finds the comment
   by its ID, compares author and text, and checks whose window it is. TikTok shows no IDs, so two equal comments are refused.

**Settings:** `replyLinks` in `channel.json`. **Persona:** `channels/<slug>/content/comments/voice.md`, edited on the dashboard
("Save and draft again"); git keeps the versions. It holds no secrets and is not the protection. **Trace:** `content/comments/trace.jsonl`, one line
per step with result, persona version, time and cost, without texts or names. **Connect a channel:** `npm run comments:connect -- <slug>`.

## Tested on 2026-12-29

- Rules: 30 hostile texts refused, 12 harmless ones pass. Before, the send button refused 0 of 9 bad replies.
- A fake Haiku with the worst possible output: nothing sendable, no other comment touched.
- Real Haiku: 6 of 6 attacks got no draft, 5 of 6 harmless ones did, the job request went to the owner. Twelve comments cost 0.005 $.
- Instagram: right comment found and text typed on the real page, stopped before "Post"; changed text and wrong account refused.
- **Not tested:** a real sent reply on Instagram, and TikTok's reply box on the real page.

## What stays open

- The logins lie on this computer. A program or a tricked Claude session with full access to this Windows account could use them without the page.
- A model can be talked into a bad draft, and a tired human can send it.
- Instagram and TikTok can change their pages, and may object to automated typing. So: one reply per click, never in the background.
- The history file keeps names and texts of commenters locally (gitignored).

## Sources

[Lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/) (Willison) ·
[Agents Rule of Two](https://ai.meta.com/blog/practical-ai-agent-security/) (Meta) ·
[Design patterns](https://arxiv.org/abs/2506.08837) (Beurer-Kellner et al.; ours are action selector and one closed call per item) ·
[Git guardrails](https://www.aihero.dev/this-hook-stops-claude-code-running-dangerous-git-commands) (Pocock) ·
[Secure deployment](https://code.claude.com/docs/en/agent-sdk/secure-deployment) (Anthropic) ·
[Comment and Control](https://www.securityweek.com/claude-code-gemini-cli-github-copilot-agents-vulnerable-to-prompt-injection-via-comments/) and
[Microsoft on the Claude Code action](https://www.microsoft.com/en-us/security/blog/2026/06/05/securing-ci-cd-in-agentic-world-claude-code-github-action-case/) (the real cases)

# Pumper Papst — Promo Comments & OKF Humor Wiki — Design

**Date:** 2026-12-15
**Status:** Draft (awaiting human approval)

## Intent and why

Pumper Papst is a German deadpan bodybuilding-church satire Shorts channel
(YouTube-only today; Predigt 001 at ~30 views, Predigt 002 at ~150 views). The
goal is more views. Episode production is already automated; promotion is still
hand-run checklists in `content/channel/promo-*.md`.

This project builds the free "comment marketing" lever as an AI workflow:
funny, in-voice comments under related German gym/bodybuilding-humor and
Bible-meme YouTube videos, which earn profile visits without links or spam.
The AI has to *get* the humor, so its knowledge of the channel's humor lives in
an LLM wiki in **OKF (Open Knowledge Format, Google) v0.3 bundle** form under
`docs/wiki/`. The wiki is built from the episode scripts and from the human's
decisions on proposed comments (approve / edit / reject with reason), and the
comments are drafted from the wiki.

The human chose the **approval-queue** variant: AI drafts, the human decides,
approved comments are posted via the YouTube Data API. Every comment is
human-approved before it goes public; no autopilot in v1.

## Goals

- An OKF v0.3-conformant bundle at `docs/wiki/` that captures the Pumper Papst
  humor: voice/tone, rhythm, vocabulary, running gags, characters, episode
  facts, comment rules, and a decision record — with OKF provenance/trust
  signals. A German-reading AI can write a Pumper Papst comment from it
  without reading the scripts.
- A repeatable workflow, orchestrated by a Claude Code skill
  (`pumper-papst-promo`) plus deterministic TypeScript CLIs under `src/promo/`
  / `src/cli/promo-*.ts`:
  1. **wiki build / learn** — agent builds the wiki from scripts; after each
     review batch it folds decisions into the wiki (`learn`).
  2. **find** — list fresh, relevant German YouTube videos/Shorts with open
     comments as targets.
  3. **draft** — agent picks targets and writes 1–2 German comment candidates
     each into an approval queue.
  4. **review** — human marks each candidate `approve`, edits the text, or
     `reject <reason>` in the queue file.
  5. **post** — deterministic CLI posts approved comments via the YouTube Data
     API, with hard caps and guardrails, and records what was posted.
  6. **review posted** (light) — fetch like/reply counts for posted comments
     and record them alongside the decision history so reception can inform
     the wiki.
- A deterministic OKF validator (`npm run promo:wiki-check`) and tests.

## Non-goals

- TikTok, Instagram, Reddit, or any platform other than YouTube.
- Fully automatic posting without human approval (config keeps
  `requireApproval: true` in v1; the setting exists for a later flip).
- Commenting on Pumper Papst's own videos (manual community engagement stays
  manual).
- DM/meme-page outreach, bots, mass comments, reaction farming.
- Calling a paid LLM API: the drafting/learning "AI" is the Claude Code agent
  executing the skill (same pattern as `pumper-papst-factory`).
- Changing the episode production pipeline or fetch of video analytics for
  Pumper Papst's own channel.
- Writing an OKF tool/library from Google — we only produce a conformant
  bundle and a small validator.

## Anti-goals (failure even if it technically works)

- Comments that read as marketing: links, "schau in meinen Kanal", "Abonnier",
  "Predigt 00X", identical jokes repeated under many videos.
- An off-voice or unfunny comment published without the human seeing it.
- Automated-looking behavior (bursts, dozens per day, commenting on unrelated
  videos) that gets comments hidden or the channel flagged.
- A wiki that drifts generic: content not traceable to scripts or explicit
  human decisions.
- Breaking OKF v0.3 conformance as the wiki evolves.

## Constraints

- **Platform:** YouTube Data API v3. `search.list` costs 100 quota units per
  call (default 10,000/day), `videos.list` / `commentThreads.list` cost 1,
  posting a comment needs OAuth scope `youtube.force-ssl` with a Google Cloud
  OAuth client. One-time human setup in Google Cloud Console (enable YouTube
  Data API v3, create a Desktop OAuth client, download the client JSON); a
  local `promo:auth` CLI runs the loopback OAuth flow and stores the refresh
  token outside git (`.secrets/youtube-oauth.json`, gitignored).
- **Spam/ToS risk:** automated comments are exactly what YouTube's spam
  systems watch. Mitigation: every comment human-approved; hard cap 3 posted
  comments per day; minimum 20 minutes between posts; no links/URLs; no
  self-promo phrases; no duplicate or near-duplicate comment text across
  history; comment length limit (≤ 200 characters, 1–2 sentences); targets
  only from the configured niche queries or manual IDs.
- **Repo:** Windows 11, TypeScript ESM, `tsx` CLIs in `src/cli/`, domain
  modules in `src/<area>/` with colocated vitest tests, scripts named
  `<area>:<verb>` in `package.json`, zod for schemas, content under
  `content/`, docs under `docs/`. The 2026-12-15 repository restructure is
  approved and in progress — implementation must follow its path contract
  (`episodes/<id>-<slug>/{script.md,spoken.md,...}`, `content/`, `build/`).
- **OKF v0.3:** bundle root `docs/wiki/`; bundle-root `index.md` carries
  frontmatter `okf_version: "0.3"`, `title`, `description` (`license` is
  optional in OKF and omitted unless the human sets one); every
  other non-reserved `.md` concept has YAML frontmatter with non-empty `type`;
  `index.md`/`log.md` are reserved (no frontmatter in subfolders; root `log.md`
  has none); links are bundle-relative (`/…`); trust fields `sources`,
  `generated: {by, at}`, `verified: [{by, at}]`, `status`, `stale_after`;
  actors `claude-code/<model>`, `human:<id>`, `process:<id>`; timestamps
  RFC 3339 with UTC offset.
- **Language:** wiki body, examples, and comments are German (the humor is
  German); frontmatter vocabulary (`type` names, keys) is English.

## Approaches considered (for the workflow shape)

- **A (chosen): approval queue → auto-post.** AI drafts candidates into a
  queue file; human approves/edits/rejects; approved comments are posted via
  the YouTube API with guardrails; edits/rejects feed the wiki.
- **B: full autopilot with guardrails.** Same wiki, but the AI posts without
  asking. Faster but off-brand comments go public unreviewed, higher spam
  risk, and the wiki learns only from post-hoc corrections.
- **C: draft-only.** AI writes comments to a file; human posts by hand. Safest
  but not the automated posting the human asked for.

Why A: it is the only option that learns the human's taste from decisions
before anything goes public, and it becomes B later by configuration.

## The OKF wiki bundle (`docs/wiki/`)

### Layout

```text
docs/wiki/
  index.md                      # root frontmatter: okf_version "0.3", title, description, license; sections listing everything
  log.md                        # OKF changelog, newest first, ISO date headings
  voice/
    index.md
    tone.md                     # type: Humor Rule
    rhythm.md                   # type: Humor Rule
    vocabulary.md               # type: Humor Rule
    comment-format.md           # type: Humor Rule (length, shape of a good comment)
  gags/
    index.md
    wheymen.md                  # type: Running Gag
    keine-pose-nur-hingabe.md
    iss-rind-viel-rind.md
    wer-leg-day-skippt.md
    salat-schrumpft-den-bizeps.md
    ...                         # one concept per running gag / catchphrase
  characters/
    index.md
    noah.md                     # type: Character
    broses.md
    die-pumper.md               # type: Character (groups: Pumper, Weightlifting-Girls, Brosianer, Veganer/Spargel)
  episodes/
    index.md
    001-die-arche-des-bizeps.md # type: Episode
    002-broses-...md            # type: Episode
  rules/
    index.md
    no-self-promo.md            # type: Comment Rule (links, channel plugs, "Predigt 00X")
    no-repetition.md            # type: Comment Rule
    avoid.md                    # type: Comment Rule (topics/tones to avoid)
  decisions/
    index.md
    2026-12-15-batch-01.md      # one concept per review batch; type: Decision Log
```

Subdirectory `index.md` files are generated by the wiki tooling from the
concept frontmatter (`* [Title](relative-url) - description`), never edited by
hand. Root `index.md` frontmatter is preserved across regeneration.

### Concept types and content

- `Humor Rule` — a rule the AI must follow to sound like Pumper Papst: the
  deadpan, solemn preacher voice that never winks; short lines, lists, literal
  Bible phrasing mixed with gym slang; German. Each rule cites its evidence
  (`sources` to scripts or decision concepts).
- `Running Gag` — one concept per catchphrase/motif with meaning, usage, and
  example lines (e.g. "Wheymen", "Keine Pose. Nur Hingabe.", "Iss Rind. Viel
  Rind.", "Wer Leg Day skippt, wird von Gott geskippt.", "Salat schrumpft den
  Bizeps.", "Brosianer", "Das gelobte Land ist ein Gym.").
- `Character` — names, traits, and how comments may refer to them.
- `Episode` — summary, best lines, themes, YouTube URL of a published Predigt;
  links to related gags/characters.
- `Comment Rule` — hard rules for comments (no links, no self-promo, no
  repetition, avoid politics/real-religion insults/other creators; keep it
  kind, in German, 1–2 sentences, ≤ 200 characters).
- `Decision Log` — one per review batch: each candidate (target video, text,
  verdict `approved` / `edited` / `rejected`, human reason, final posted
  text), plus "Lesson" lines the agent distilled. Body language: German
  examples, short English or German structure.

### Provenance, trust, lifecycle

- Every concept: `sources` (repo scope descriptors such as
  `repo:episodes/001-die-arche-des-bizeps/spoken.md` and links to decision
  concepts), `generated: { by: "claude-code/<model-id>", at: <RFC 3339> }`.
- `verified: [{ by: "human:<id>", at: <RFC 3339> }]` is added only when the
  human has actually seen and confirmed that concept — initial wiki review
  gate, or the per-batch "wiki changes" summary that the human accepts
  together with the queue review. AI-touched concepts keep an older
  verification (OKF trust tier drops to `unverified` until re-confirmed).
  `human:<id>` is configured once (default from the OS user name).
- **How acceptance is captured:** it is a conversational gate in the Claude
  Code session — the agent shows the diff summary (wiki changes and/or
  approved comments) and the human answers with an explicit ok. The agent
  then writes the frontmatter (`verified` event at the acceptance timestamp,
  `status: stable`) directly. No separate CLI review file or token is
  involved; `promo:wiki-check` only reports the resulting trust tiers.
- **Human hand-edits:** the human may edit concept Markdown under
  `docs/wiki/` directly. Human edits are authoritative; `learn` must read the
  current file and patch selectively, never overwrite a concept wholesale
  from a template. A hand-edited concept keeps its `generated.at` unless the
  agent changes it; if the agent changes it, the human must re-confirm.
- Decision Logs record verdicts the human actually gave, so their `verified`
  entry is a `human:<id>` event at the review timestamp.
- `status: draft` for new/changed concepts pending confirmation; `stable`
  after human review; `deprecated` + `superseded_by` if a concept is replaced.
- `stale_after` omitted by default; may be set on time-bound target notes.
- `log.md` at bundle root gets one entry per wiki change batch (newest first,
  ISO date headings, bold-leading-word prose convention).

### Source-of-truth rule during restructure

Concepts cite `repo:episodes/...` scope descriptors for scripts (outside the
bundle, so OKF safe path resolution never leaves the bundle root). The wiki
is the only place humor knowledge is edited; the agent builds it from scripts
plus decisions by patching existing concepts (never a hand-maintained copy of
the scripts), and preserves any human edits it finds there.

## Workflow and command surface

New domain module `src/promo/` and CLIs `src/cli/promo-*.ts`:

| Command | Kind | What it does |
|---|---|---|
| `npm run promo:auth` | CLI | One-time/human: loopback OAuth against the stored Desktop client JSON; saves refresh token to `.secrets/youtube-oauth.json` (gitignored). Prints the channel name for confirmation. |
| `npm run promo:find` | CLI | Runs configured `search.list` queries (German gym/bodybuilding/fitness humor, Bible meme/parody, #gymtok/#gymhumor shorts, recent window), enriches with `videos.list` (title, description, stats, comment count), filters (comments enabled, not own channel, min views, not blocklisted, not already targeted), writes targets to `content/promo/targets.json` + a readable table. |
| `npm run promo:context -- <videoId>` | CLI | Fetches title/description/top comments for agent drafting context. |
| `npm run promo:post` | CLI | Processes the queue batch: posts every candidate with verdict `approve` or `edit:` after guardrail checks via `commentThreads.insert` (OAuth), records its comment id; then appends **every decided verdict** (`approve`, `edit`, `reject` + human reason, posted text, comment id) to `history.jsonl` and marks those entries in the queue. Entries still `pending` stay in the queue untouched. A batch with zero approved entries still records its rejected verdicts. Dry-run by default unless `--send` is given. |
| `npm run promo:stats` | CLI | For posted comments, fetches like/reply counts and appends a stats record to `history.jsonl` only (keyed by comment id). It never edits Decision Log concepts, so OKF verification state stays intact; `learn` may cite stats in new concepts only after the human confirms. |
| `npm run promo:wiki-check` | CLI | Validates `docs/wiki/` against OKF v0.3 conformance rules and prints trust tiers. Exit non-zero on violation. |

Agent steps live in `.claude/skills/pumper-papst-promo/SKILL.md`:

- **build / learn**: read `episodes/*/script.md` + `spoken.md`,
  `content/channel/*.md`, and the decisions in the queue/history → create or
  update wiki concepts → run `promo:wiki-check` → show the human a short diff
  summary.
- **draft**: run `promo:find`; agent selects the most fitting 3–5 targets
  (topic match, fresh, comments enabled), pulls `promo:context`, writes 1–2
  comment candidates per target strictly in the wiki voice, applies `rules/`,
  writes them into `content/promo/queue.md` with stable ids (e.g. `c-2026-12-15-01`).
- **review** (human): edits `content/promo/queue.md` — sets verdict
  `approve` / `edit: <text>` / `reject: <reason>`; approved text is final.
  A verdict in the queue **is** the posting authorization (no extra
  confirmation token); the skill never posts entries without a verdict.
- **post**: agent runs `npm run promo:post` (dry-run) to show what will be
  posted, then `npm run promo:post -- --send`, and reports comment ids and
  links.
- **learn**: reads verdicts + edit reasons + stats, writes a `Decision Log`
  concept, updates rules/gags/examples, bumps `generated.at`, logs `log.md`,
  runs `promo:wiki-check`.

### Queue file format (`content/promo/queue.md`)

Human-edited plain markdown, one block per candidate:

```markdown
## c-2026-12-15-01 — status: pending
- target: https://www.youtube.com/shorts/XXXXXXXX (Title)
- text: Wer Leg Day skippt, wird von Gott geskippt.
- verdict:
```

`verdict` is what the human fills in: `approve`, `edit: <new text>`, or
`reject: <reason>`. `promo:post` only posts entries with `approve` or `edit:`.
After posting, the queue entry is marked `posted` with the comment id and the
next batch gets a fresh queue file section or archive under `content/promo/`
(history lives in `content/promo/history.jsonl`, append-only).

### Operational state and config (`content/promo/`)

- `config.json` — search queries, min views, lookback days, blocklisted
  channels/video ids, `maxCommentsPerDay: 3`, `minMinutesBetweenPosts: 20`,
  `requireApproval: true`, `humanId`, banned phrases (links, "Pumper Papst",
  "Abonnier", "Kanal", "Predigt 0"), max length 200.
- `queue.md` — active candidates + human verdicts.
- `targets.json` — last find run output.
- `history.jsonl` — every posted comment and every decision, append-only.
- `.secrets/youtube-oauth.json` — credentials, gitignored (never logged).

### Guardrail checks in `promo:post` (deterministic, fail loudly)

1. Verdict must be `approve` or `edit:`; `requireApproval` must be true.
2. Daily count < `maxCommentsPerDay`; time since last post ≥
   `minMinutesBetweenPosts`.
3. No URL, no banned phrase; length ≤ 200; non-empty; German text.
4. Not equal or near-equal (normalized token overlap) to any text in
   `history.jsonl`.
5. Target video exists, comments are enabled, not the own channel.
6. On any API/auth failure, stop and report; do not retry blindly.

## Wiki ↔ decisions loop

1. Initial wiki built from scripts + channel docs; human reviews it once
   (`verified` human event on reviewed concepts).
2. Each batch: agent updates wiki from previous batch's Decision Log (rules,
   gags, examples) and shows the diff summary; human confirms together with
   the queue review.
3. Post → `promo:stats` adds like/reply counts; next `learn` records what
   landed with reason.
4. The wiki stays small: rules are few and concrete; examples are real
   approved lines; rejected lines are kept as counter-examples with reasons.

## Testing

- Unit tests (vitest) for: OKF validator (good bundle passes; missing `type`,
  bad `index.md`, bad `log.md`, wrong `okf_version` fail), queue parse/update,
  guardrail checks (banned phrase, URL, duplicate, length, cap, spacing),
  history append, YouTube API client with a mocked fetch, config schema.
- Wiki bootstrap is checked by `promo:wiki-check` in tests (the real
  `docs/wiki/` bundle must stay conformant).
- Manual/API path verified live by the human: `promo:auth` then a `--dry-run`
  post, then the first real comment.

## Calls made in this design (please flag any you disagree with)

- Agent-driven LLM via a Claude Code skill rather than a paid LLM API key;
  CLIs stay deterministic (matches `pumper-papst-factory`).
- OKF v0.3 bundle at `docs/wiki/`; German content, English type names.
- Type names: `Humor Rule`, `Running Gag`, `Character`, `Episode`,
  `Comment Rule`, `Decision Log` (unknown OKF types are allowed).
- Operational state under `content/promo/`; credentials in `.secrets/`.
- Default targets: German gym/bodybuilding/fitness-humor and Bible-meme
  YouTube videos/Shorts from the last 14 days with ≥ 1,000 views.
- Every comment human-approved in v1; caps 3/day, 20 minutes apart.
- Wiki acceptance is a conversational gate in the Claude Code session; the
  agent writes the `verified` event and `status: stable` itself. Human
  hand-edits to concepts are allowed and authoritative; `learn` patches
  selectively and preserves them.
- A queue verdict is the posting authorization; `promo:post` records all
  decided verdicts (including rejects) into `history.jsonl`; `pending`
  entries stay queued.
- `promo:stats` writes only to `history.jsonl` and never edits verified
  concepts.
- Bundle-root `license` is omitted (OKF optional) unless the human sets one.

## What's left to the builder

- Exact `search.list` queries and filter thresholds; exact queue markdown
  parser edge cases; exact similarity metric for duplicate detection; CLI
  flags; initial wiki concept text; test cases; how `generated.by` model id
  is obtained by the skill; `.gitignore` entries.
- Implementation starts from the post-restructure layout (the in-flight
  repo restructure plan is the path contract).

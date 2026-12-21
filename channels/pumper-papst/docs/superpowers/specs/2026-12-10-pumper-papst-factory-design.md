# Pumper Papst — Episode Factory — Design

**Date:** 2026-12-10
**Status:** Approved 2026-12-14
**Supersedes:** none. Builds on `2026-12-09-pumper-papst-pipeline-design.md`
**Chosen approach:** A — skill as orchestrator + small CLIs + Antigravity image adapter (human chose A on 2026-12-10).

## Intent

Turn the one-off episode-1 pipeline into a repeatable factory: one project skill, `/pumper-papst-factory`, takes a new episode from script to a QA-passing MP4 with as few manual context switches as possible. The biggest current pain is image generation: the human must leave Claude, open Gemini, paste prompts, download files, and rename them. The factory should remove that round trip when Antigravity is available, and make the manual fallback cheap when it is not.

The factory is not an autonomous content machine. The human keeps the four creative decisions: script/look, image picks, voice, and the final cut.

## Goals

- One skill runs the whole episode: scaffold → shot plan → images → captions → timing → build → upload sheet.
- Every deterministic step is a CLI with tests; the skill only orchestrates and makes creative calls.
- Image generation is automatic when Antigravity CLI (`agy`) is signed in; otherwise the same step emits ready-to-paste prompts and ingests the results.
- Captions and shot timing come from the audio automatically; no hand-written timing tables and no hardcoded German corrections.
- Episode 2 requires no code edits — only a script, a shot plan, assets, and approvals.
- Episode 1 still renders exactly as before after the refactor.

## Non-goals

- Autonomous topic selection or scriptwriting.
- API upload; upload stays manual in Studio.
- Paid image APIs (Gemini/OpenAI/Replicate) in v1. Antigravity quota or manual is the v1 route.
- Multi-channel support.
- Fully automatic image selection without human approval.
- Voice generation via API in v1; ElevenLabs web stays manual.

## Anti-goals

- Skipping a human gate silently.
- Mass-produced, near-identical uploads.
- Generated images without character references.
- Episode-specific identifiers hardcoded in code.
- A skill that hides failures behind “probably fine”.

## Constraints

- Windows 11, Node 22, FFmpeg 9.1, Remotion 4, TypeScript, Vitest.
- Antigravity CLI v1.5.27 is installed at `%LOCALAPPDATA%\agy\bin\agy.exe` but is **not signed in** at design time. Its image-generation behaviour in `--print` mode must be verified by a spike after login.
- Antigravity quota is unknown; default to 2 options per shot, configurable per plan.
- Image outputs from Antigravity default to its brain folder; the adapter must locate and copy them, or prompt the agent to write into the project.
- Human approvals are the bottleneck; the skill must minimise reading and clicking between stages.
- Existing assets and episode 001 remain valid; no destructive migration.

## Current state (what already works)

- `src/episodes/schema.ts` — Zod manifest validation (contiguous shots, 60 s cap, public/shots paths, overlay windows).
- `src/contact/build.ts` + picker — contact sheet and approved-pick copy.
- `src/captions/group.ts` — 4-word / 1.2 s / 150 ms caption pages.
- `src/cli/transcribe.ts` — Whisper.cpp, token timings, word grouping, limited corrections.
- `src/render/*` — Remotion composition, motion, centered captions, no overlays.
- `src/audio/mix.ts` — two-pass loudnorm, ducking, duration bound.
- `src/qa/check.ts` — format/loudness/duration QA.
- `src/cli/dry-run.ts` — end-to-end health check.
- `tools/prepare-episode-images.mjs`, `tools/fetch-sfx.mjs` — ad-hoc episode-1 asset scripts.

## Current manual steps (to remove or shrink)

| Step | Today | Factory |
|---|---|---|
| Episode setup | hand-made folders/manifests | `episode:new` |
| Shot plan + prompts | Claude writes markdown by hand | Claude writes `plan.json` from script + look bible; validated |
| Image generation | Gemini web, 1-by-1, manual download/rename | `episode:images` via `agy`, 9:16, refs, auto-named options |
| Image selection | human opens contact sheet and types picks | Claude pre-review + shortlist; human approves |
| Voice | ElevenLabs web; pause tightening by ad-hoc ffmpeg | ElevenLabs web; `episode:voice` normalizes raw → `vo.mp3` (gate G3) |
| Captions | Whisper + hardcoded corrections, manual “Wheymen” | script-aware alignment; no hardcoded dictionary |
| Shot timing / manifest | hand-authored `episode.json` | `episode:timeline` from plan beats + word timings |
| Render/mix/QA | three commands, episode-1 paths | `episode:build` one command |
| Upload sheet | hand-written | scaffolded from plan; Claude fills copy |

## Approaches considered

| # | Approach | Trade-off | Verdict |
|---|---|---|---|
| A | Skill orchestrator + small CLIs + image adapter, human gates | Medium build; reproducible; debuggable; human keeps control | **Chosen** |
| B | One monolithic `npm run make -- NNN` | Fast to invoke; creative steps must be decided up front or by AI; hard to correct mid-run | Rejected |
| C | Antigravity agent runs the whole factory | Most autonomous; quota-dependent; poor reproducibility; gates hard to enforce | Rejected |

## Architecture

```
/pumper-papst-factory NNN "Title"
  └─ skill (instructions + gates)
       0. episode:new      scaffold
       1. script           human gate G1
       2. plan             Claude writes plan.json; episode:check
       3. images           episode:images (agy | manual) + contact + Claude shortlist; human gate G2
       4. voice            human ElevenLabs → raw.mp3; episode:voice normalizes; gate G3
       5. captions         episode:captions (Whisper + script alignment)
       6. timeline         episode:timeline → episode.json
       7. build            episode:build (prepare → render → mix → qa)
       8. cut              human gate G4
       9. upload           upload/NNN.md; human gate G5
```

The skill never advances past a gate without explicit human approval. It may prepare the next stage while waiting, but does not spend image quota or render a final cut before the gate.

## Data model

Per episode:

```
scripts/NNN-slug.md            production script (creative source, stage directions)
audio/NNN/vo/script.md         spoken script: one line per read line, no stage directions
audio/NNN/vo/raw.mp3           ElevenLabs download, untouched
audio/NNN/vo/vo.mp3            normalized voice-over (pauses tightened, <= target)
episodes/NNN/plan.json         creative + generation plan (source of truth)
episodes/NNN/episode.json      render/mix/qa manifest (generated, editable)
episodes/NNN/captions.json     generated caption pages
episodes/NNN/shortlist.json    Claude's image picks (optional)
shots/NNN/raw/NNa.png…         generated options
shots/NNN/picked/NN.png        approved picks
shots/NNN/contact.html         contact sheet
audio/NNN/music/*.mp3          selected bed (copied from audio/library by episode:new)
audio/NNN/sfx/*.mp3            selected effects (copied from audio/library by episode:new)
renders/NNN/<slug>_v1.mp4      final
upload/NNN.md                  metadata sheet
```

**Canonical spoken text:** `audio/NNN/vo/script.md` is what the human pastes into ElevenLabs and what captions align against. The production script in `scripts/` keeps stage directions and is referenced as `sourceScript` for context only. `episode:new` creates both templates; stage 1 fills them.

### `plan.json`

```jsonc
{
  "id": "002",
  "title": "…",
  "slug": "…",
  "sourceScript": "scripts/002-….md",
  "script": "audio/002/vo/script.md",
  "targetDuration": 58,
  "imageOptions": 2,
  "styleSuffix": "vertical 9:16, classical biblical oil painting, …",
  "refs": {
    "noah": ["bible/noah/01-front.png", "bible/noah/08-arm-ark.png"],
    "spargel": ["bible/spargel/01-front.png"]
  },
  "shots": [
    {
      "id": "01",
      "beat": "Hook",
      "scriptLine": "Gott sprach zu Noah: …",
      "keywords": ["Gott sprach", "Arche"],   // used to time the cut to the VO
      "prompt": "…full prompt, no text in image…",
      "refs": ["noah/01-front"],
      "motion": "zoomIn",
      "sfx": [{ "cue": "thunder", "at": "+0.5" }],
      "durationHint": 4.3
    }
  ],
  "audio": {
    "vo": "audio/002/vo/raw.mp3",
    "music": "audio/002/music/organ.mp3",
    "sfxDir": "audio/002/sfx"
  }
}
```

SFX `cue` values are basenames in `sfxDir` (`thunder` → `audio/002/sfx/thunder.mp3`). `at` values are seconds from the shot start (`"+0.5"`) or absolute seconds (`12.8`).

`episode.json` remains the schema-controlled render manifest. `episode:timeline` derives it from `plan.json` + `captions.json`; a human may edit it afterwards.

## CLI interfaces

All commands take an episode id; all are idempotent and refuse to overwrite without `--force`.

### `episode:new <id> <title>`
- Creates missing directories, `scripts/<id>-<slug>.md`, `audio/<id>/vo/script.md`, `upload/<id>.md`, and a minimal `plan.json` shell.
- Copies the default audio library into the episode: `audio/library/sfx/*` → `audio/<id>/sfx/`, and one bed from `audio/library/music/` → `audio/<id>/music/` (least recently used; `--music <file>` overrides).
- Does not create a script with invented content; the templates have headings and the look suffix.
- Fails if the episode already exists, unless `--force` (which never deletes assets).

### Audio library
`audio/library/music/` holds the reusable beds (public domain / CC0) and `audio/library/sfx/` the default CC0 cue pack. Episodes may swap any file in their own `audio/<id>/` folder. No automated fetching in v1; `tools/fetch-sfx.mjs` remains the way to extend the library.

### `episode:check <id>`
- Validates `plan.json` (Zod): unique shot ids, 14–18 shots, motion enum, refs exist, prompt non-empty, no text-in-image instruction absent, style suffix present.
- Validates `episode.json` if present (existing schema).
- Prints a compact table: shot, beat, duration hint, refs, options.

### `episode:images <id> [--force] [--options N] [--manual]`
- Provider resolution: `--manual` or `FACTORY_IMAGE_PROVIDER=manual` → write prompts and exit; otherwise try `agy`.
- Manual mode always writes `shots/<id>/prompts.md` with the exact save path for every option (`shots/<id>/raw/NNa.png`). The human saves the Gemini downloads there and asks to continue; no separate ingest step in v1. Re-running `episode:images` verifies the expected files and reports missing shot ids.
- Antigravity adapter (to be pinned by spike):
  - One call per shot/option, prompt instructs: 9:16, exact style suffix, attach reference images, no text, save as `<absolute path>`.
  - Verify the expected file exists; if not, scan the newest files in `~/.gemini/antigravity/brain/<conversation>/` and copy the newest image into place.
  - Timeout per image; non-zero or missing output fails with the shot id and the `agy` output tail.
- Naming: `shots/<id>/raw/<shot><a|b|c>.<ext>`.
- Skips existing options unless `--force`; prints a summary table.
- Writes `shots/<id>/prompts.md` in both modes so the manual fallback is always available.

### `episode:voice <id> [--max-pause 0.2]`
- Reads `plan.audio.vo` (the untouched ElevenLabs download) and writes `audio/<id>/vo/vo.mp3`.
- Trims leading/trailing silence and tightens pauses between phrases to 0.2 s (`silenceremove`), preserving speech speed.
- Measures the result; if still longer than `plan.targetDuration`, fails with the measured duration and suggests re-recording or an explicit `--atempo` override.
- Keeps `raw.mp3` untouched and prints before/after duration.

### `episode:captions <id> [--script <path>]`
- Converts the VO to 16 kHz mono WAV, runs Whisper, groups words.
- Script-aware alignment: map the known script words to Whisper word timings; use the script text for display and Whisper for timing. Missing/extra words are interpolated or dropped, never invented.
- Replaces the hardcoded corrections. Falls back to raw Whisper text only if no script is supplied.
- Writes `episodes/<id>/captions.json`.

### `episode:timeline <id>`
- Reads `plan.json`, `captions.json`, and the script.
- For each shot, finds its `keywords`/`scriptLine` in the word timeline (first match after the previous shot). If not found, falls back to proportional allocation across `durationHint`.
- Writes `episodes/<id>/episode.json` with contiguous start/end, image paths from `picked/`, motion, audio paths, and SFX cues resolved to `at` times.
- Enforces: start 0, contiguous, last end ≤ 60, target 55–60; fails if VO is longer than the target (the existing mix guard also enforces this).
- Prints the timeline table so the human can spot-check.

### `episode:build <id>`
- `prepareAssets` → Remotion render with `--props=episodes/<id>/episode.json` → mix → QA.
- Output paths derived from `plan.slug`: `out/<id>-visual.mp4`, `renders/<id>/<slug>_v1.mp4`.
- Stops on the first failure with the failing stage and its output tail.

### `episode:upload <id>`
- Writes/refreshes `upload/<id>.md` from the plan: title options, description skeleton, hashtags, settings, cover timestamps, checklist.
- Creative copy is filled by Claude in the skill; the CLI provides the structure.

## Parameterization refactor

- `src/episodes/paths.ts`: one function returning every per-episode path and the slug.
- `src/cli/mix.ts`, `src/cli/qa.ts`, `src/cli/prepare-assets.ts`: accept episode id/manifest and derive names; remove the hardcoded `die-arche-des-bizeps_v1`.
- `src/render/Root.tsx`: default props stay a valid placeholder for Studio; every render passes explicit `--props`.
- `package.json`: add `episode:new`, `episode:check`, `episode:images`, `episode:voice`, `episode:captions`, `episode:timeline`, `episode:build`, `episode:upload`; keep existing scripts working.
- `tools/prepare-episode-images.mjs` stays as an episode-1 import helper, not part of the factory.

## Image-generation spike (required before planning the adapter detail)

After the human signs in to `agy`:

1. `agy models` lists image-capable models.
2. `agy -p` with a prompt for one 9:16 image, one reference image, saving to a known path.
3. Confirm: non-interactive completion, file location/name, aspect ratio, reference-image use, permission prompts, quota consumption, and failure modes.
4. Record the exact invocation in the design/plan. If `agy` cannot reliably save to a path or use references, the adapter uses “generate then copy newest from brain folder”; if either is unreliable, v1 ships manual-provider only and the skill prints prompts.

The spike is throwaway; keeping any of its code requires the normal design/approval path.

## Human gates

| Gate | What the human sees | What unblocks it |
|---|---|---|
| G1 Script/look | script + style note | explicit “script ok” |
| G2 Images | contact sheet + Claude's shortlist | picks (`01a 02b …`) or “use shortlist” |
| G3 Voice | `vo.mp3` duration + first/last line of the spoken script (no Whisper yet) | explicit approval |
| G4 Cut | final MP4 + QA summary | explicit approval or change list |
| G5 Upload | `upload/NNN.md` + final file | manual upload in Studio |

## Testing

- Unit: paths, plan schema, timeline alignment (keywords found/missing, VO too long), caption alignment (missed word, extra word, correction), voice normalization (pauses tightened, too-long VO fails), build argument construction.
- Integration: `episode:build` dry-run with placeholders; episode 001 re-render after refactor passes existing QA.
- Manual acceptance: a synthetic episode 002 runs scaffold → plan → manual images (placeholder) → captions → timeline → build; then one real image batch.

## Rollout

1. Parameterization + tests; verify episode 001 unchanged.
2. `episode:new`, `episode:check`, `episode:timeline`, `episode:build`, `episode:upload`.
3. Script-aware captions alignment.
4. Antigravity spike; image adapter + manual fallback.
5. Skill + docs; dry-run a synthetic 002.

## Risks

- **Antigravity drift/quota:** the CLI may change flags, require interactive approval, or exhaust quota. Mitigation: manual provider is first-class; adapter is optional.
- **Agent writes to the wrong path:** verify every expected file; never silently use a stale image.
- **Timeline alignment:** keywords can appear twice (e.g., “Noah”). Mitigation: search after the previous shot's start, use longest phrase, allow explicit start/end overrides in the plan.
- **Refactor breaks episode 001:** keep its manifest and scripts; run its QA after every step.
- **Skill becomes a monolith:** keep the skill as instructions only; every deterministic action lives in a tested CLI.

## Builder-check resolutions

The fresh builder review raised five questions; all are settled here as design calls:

1. **Which script aligns captions?** `audio/<id>/vo/script.md` is canonical spoken text; `scripts/<id>-<slug>.md` stays the production script (`sourceScript`). `episode:new` creates both.
2. **Music/SFX source:** `audio/library/` ships with the SFX pack and reusable beds; `episode:new` copies them. Episodes can swap files. No automated fetch in v1.
3. **Raw VO post-processing:** new `episode:voice` CLI trims silence/tightens pauses and enforces `targetDuration`; `raw.mp3` is kept.
4. **G3 preview:** duration plus the spoken script's first/last line; Whisper runs after the gate, once.
5. **Manual image mode:** prompts contain exact save paths (`shots/<id>/raw/NNa.png`); no ingest mode. Re-running verifies expected files.

## Open decisions left to the builder

- Exact `agy` invocation and whether one-call-per-image or batch is reliable (spike).
- Whether `episode:timeline` runs automatically inside `episode:build` or stays a separate inspectable step (default: separate).
- Whether Claude's image shortlist is a JSON file with reasons or just a chat message (default: JSON for auditability).
- How many default beds seed `audio/library/music/` in v1 (start with one, add more as they are sourced).

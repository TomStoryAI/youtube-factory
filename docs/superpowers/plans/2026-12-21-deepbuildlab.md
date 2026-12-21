# Deep Build Lab — Kanal, Pine-&-Paper-Pipeline & Episode 001 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `channels/deepbuildlab/` als vollständigen Kanal (Skeleton + Pine-&-Paper-Hybrid-Pipeline) anlegen und Episode 001 („Your CLAUDE.md is eating your context“) mit echter Evidenz durch die menschlichen Gates G1–G4 führen; Gelerntes ins Wiki, Abschluss mit `npm run check` und Commit/Push.

**Architecture:** Die Wissens-Walter-Pipeline wird pro Kanal nach `channels/deepbuildlab/` kopiert und angepasst (kein Refactor in gemeinsame Pakete). Statt Gemini-Charakterbildern hat Deep Build Lab zwei Shot-Quellen: **Captures** (redigierte echte PNGs unter `work/shots/picked/<id>.png`) und **typisierte Remotion-Szenen** (`hook`, `statement`, `terminal`, `bars`, `file-tree`, `loop`). Voice/Captions sind Englisch, Länge hart 25–40 s, wahrer Loop (0,8 s Loop-Back, auch für Szenen via `frozenFrame: 0`), Pine-&-Paper-Captions und Loop-Seam-QA.

**Tech Stack:** TypeScript, Remotion 4 + React 19, zod, vitest, tsx, ffmpeg/ffprobe, `@remotion/install-whisper-cpp`, `@remotion/google-fonts` (Bricolage Grotesque, Figtree, JetBrains Mono), ElevenLabs MCP (VO), Openverse CC0 (Musik/SFX), Node 22.

**Spec:** `docs/superpowers/specs/2026-12-21-deepbuildlab-design.md`

## Global Constraints

- Kanal: **Deep Build Lab**, Slug/Ordner `deepbuildlab`, Handle `@deepbuildlab`; `youtube.channelId` bleibt leer, alle Plattformen `status: "todo"` — Konten legt der Mensch von Hand an, `channelId` trägt er/sie danach in `channel.json` ein.
- Keine Änderungen an `packages/factory`, `channels/wissens-walter`, `channels/pumper-papst`, `channels/pysio`; kein Shared-Refactor. Andere Arbeitsstände im Working Tree (z. B. Pysio-Art-Experimente) nicht anfassen und nicht stagen.
- Niemals committen: `.secrets/`, `.chrome-profiles/`, `build/`, `.cache/`, `node_modules/`, finale MP4s, Rohbilder/Captures mit Secrets/privaten Pfaden/Namen. `.cache/` (inkl. `deepbuildlab-look-preview.html`, `link-check.mjs`) bleibt lokal.
- Inhalt Englisch; KI-Kennzeichnung „Altered/synthetic content“ = Yes; Beschreibung mit „Unofficial. Not affiliated with DeepSeek.“; kein DeepSeek-/Claude-Logo, keine Figur/kein Gesicht/Maskottchen.
- Episode 001: `targetDuration` 25–40 s (Ziel 30–32 s), 8–18 Plan-Shots, 0,8 s Loop-Back, Frame 0 captionsfrei, letzter Frame = Frame 0, Audio-Naht nicht still. QA: 1080×1920, 30 fps, H.264/AAC 48 kHz, −14 LUFS ±1, True Peak ≤ −1 dBTP, Dauer ≤ 40 s.
- Keine erfundenen Zahlen: jede Zahl in Episode 001 stammt aus `work/evidence/` (echte Läufe in diesem Repo). Demo-Zahlen aus dem Look-Preview (`2,140 tok`, `38 %`) dürfen nicht übernommen werden.
- Menschliche Gates: **G1** Hook/Skript/Evidenz → **G2** Assets (Captures + Szenen-Stills + Audio) → **G3** Voice → **G4** Cut/QA → **G5** Release (nur nach Kanalanlage + ausdrücklichem „go“; in diesem Plan nicht enthalten).
- Keine Zwischen-Commits auf `main` (User-Regel „Wenn fertig: committen und pushen“); alle Änderungen erst in Task 12 gezielt stagen. Vor jedem Abschluss `npm run check` + Link-Check.
- Keine non-ASCII-Zeichen in Shell-Kommandos (Umlaute etc. nur per Write/Edit in Dateien).

## Review Focus

1. **Loop-Seam bei Szenen:** Wenn S01 eine Szene ist, muss der Loop-Back sie bei lokalem Frame 0 einfrieren (`frozenFrame: 0`), sonst ist der letzte Frame nicht pixelgleich zu Frame 0. Test: `timeline.test.ts` prüft `frozenFrame === 0` am Loop-Back; `loop.test.ts` prüft SSIM/Stille.
2. **Caption-/Shot-Sync bei englischem Whisper:** Contractions/Keywords können Anker verschieben; `timeline.test.ts` prüft Anker mit englischem Skript, G4 prüft per Auge.
3. **Fehlende/unsichere Captures:** Capture-Shot ohne PNG oder mit Secrets/Pfaden im Bild muss vor G2/G4 auffallen. Test: `checkPlanFiles(..., { requireMedia: true })` meldet fehlende Captures; G2 enthält Redaktions-Checkliste + Grep-Scan.
4. **Überlange VO / falsche Länge:** 30–32-s-Skript bei ~170 Wpm; `normalizeVoice` und `buildTimeline` müssen bei Überschreitung klar scheitern. Tests: Plan-Grenzen 25/40 s + Voice-Overrun.
5. **Andere Kanäle/Wiki-Check nicht kaputt machen:** Root-`check`/`wiki:check` müssen Deep Build Lab einschließen, ohne pumper-papst/wissens-walter zu verändern. Test: Discovery-Check + `npm run wiki:check` listet Deep Build Lab.

## File Map

**Kopieren (Basis Wissens-Walter → `channels/deepbuildlab/`), dann anpassen:**
`src/captions/{align,group,spoken-script,words,transcribe}.ts` + Tests · `src/audio/{voice,mix}.ts` + `mix.test.ts` · `src/episodes/{paths,plan,schema,scaffold,timeline,ownership,status,build}.ts` + Tests · `src/render/{motion.ts,motion.test.ts,captions.ts,CaptionOverlay.tsx,Overlays.tsx,Episode.tsx,Shot.tsx,Root.tsx,fonts.ts}` · `src/qa/{check.ts,check.test.ts,run.ts}` · `src/upload/sheet.ts` · `src/cli/{episode-new,episode-check,episode-prompts,episode-voice,episode-captions,episode-timeline,episode-build,episode-upload,episodes-status,prepare-assets,whisper-input,mix,qa,transcribe,placeholders?}.ts` (nur die in den Tasks genannten) · `tools/channel/{config.mjs,config.test.mjs}` · `tools/youtube-upload/` · `tools/instagram-upload/` · `tools/tiktok-upload/` · `tools/fetch-sfx.mjs`.

**Nicht kopieren:** `src/images/`, `src/contact/build.ts`, `src/cli/{episode-images,pick,contact-sheet,placeholders,dry-run}.ts`, `tools/gemini-cdp/`, `tools/ww-*.mjs`, `tools/build-picked-html.mjs`, `tools/prepare-episode-images.mjs`, `tools/captions-from-elevenlabs.mjs`, `tools/channel/{cli,assets,brief,setup,browser?}.mjs` (nur `config.mjs` + `config.test.mjs`; `browser.mjs` nur falls Upload-Tools es importieren — prüfen).

**Neu:** `src/episodes/scenes.ts` (+ Test) · `src/render/theme.ts` (+ Test) · `src/render/SceneRenderer.tsx` · `src/render/scenes/*.tsx` · `src/qa/loop.ts` (+ Test) · `src/episodes/shot-sheet.ts` (+ Test) · `src/contact/episode-sheet.ts` (+ Test) · `src/episodes/preview.ts` (+ Test) · `src/cli/{wiki-check,episode-assets,episode-contact}.ts` · `src/wiki/validate.ts` (+ Test, Kopie aus `channels/pumper-papst/src/promo/wiki.ts`) · `tools/evidence/measure-context.mjs` (+ Test) · `content/library/audio/cues-tech.json`.

---

### Task 1: Kanal-Skeleton, Channel-Config, Wiki, Root-Check

**Files:**
- Create: `channels/deepbuildlab/channel.json`
- Create: `channels/deepbuildlab/package.json`, `tsconfig.json`, `vitest.config.ts`, `remotion.config.ts`
- Create: `channels/deepbuildlab/README.md`
- Create: `channels/deepbuildlab/content/bible/look.md`, `content/voice.md`, `content/comments/voice.md`
- Create: `channels/deepbuildlab/docs/wiki/index.md`, `docs/wiki/look-pine-and-paper.md`, `docs/wiki/log.md`
- Create: `channels/deepbuildlab/src/wiki/validate.ts`, `src/wiki/validate.test.ts`, `src/cli/wiki-check.ts`
- Create: `channels/deepbuildlab/tools/channel/config.mjs`, `tools/channel/config.test.mjs` (Kopien aus Wissens-Walter, angepasst)
- Copy: `tools/youtube-upload/`, `tools/instagram-upload/`, `tools/tiktok-upload/`, `tools/fetch-sfx.mjs` (aus Wissens-Walter; Upload-Tools as-is, `channel/config.mjs` angepasst)
- Modify: root `package.json` (`typecheck`, `test`, `wiki:check`), root `README.md` (Kanal-Tabelle + Baum: `deepbuildlab/` statt `deepseeker/ (geplant)`)

**Interfaces:**
- Produces: `channels/deepbuildlab/channel.json` (`slug: "deepbuildlab"`, `handle: "@deepbuildlab"`, `cdpPort: 9231`, `profileDir: "<repo>\\.chrome-profiles\\deepbuildlab"`, `youtube: { channelId: "", handle: "@deepbuildlab", useSharedGoogleProfile: true, cdpPort: 9222, profileDir: "%TEMP%\\gemini-cdp-profile", status: "todo" }`, `instagram: { account: "deepbuildlab", status: "todo" }`, `tiktok: { account: "deepbuildlab", status: "todo" }`, `assets: { avatar: "channels/deepbuildlab/assets/avatar.png", banner: "channels/deepbuildlab/assets/banner.png" }`).
- `tools/channel/config.mjs`: `DEFAULT_CHANNEL = 'deepbuildlab'`; `CHANNELS_DIR = resolve(STUDIO_ROOT, '..')` (Repo-`channels/`, damit `channels/deepbuildlab/channel.json` gefunden wird); `profileRoot() = resolve(STUDIO_ROOT, '../..', '.chrome-profiles')`.
- Root scripts:
  - `typecheck`: zusätzlich `cd channels/deepbuildlab && npx tsc --noEmit`
  - `test`: zusätzlich `cd channels/deepbuildlab && npx vitest run`
  - `wiki:check`: `npm --prefix channels/pumper-papst run promo:wiki-check && npm --prefix channels/deepbuildlab run wiki:check`

- [ ] **Step 1: Ordner, node_modules-Junction und Config-Dateien anlegen**

```bash
mkdir -p channels/deepbuildlab/{content/bible,content/comments,content/library/audio/{music,sfx},docs/wiki,episodes,src/{wiki,cli},tools/{channel,evidence}}
cmd //c "mklink /J channels\\deepbuildlab\\node_modules channels\\pumper-papst\\node_modules"
```
`package.json`: Name `deepbuildlab`, `private: true`, `type: module`, gleiche Dependencies/DevDependencies wie Wissens-Walter (`@remotion/* ^4.0.549`, `react ^19.3.1`, `sharp`, `yaml`, `zod`, `playwright-core`, `tsx`, `typescript`, `vitest`); Scripts wie Wissens-Walter ohne Gemini/channel-CLI, plus:
`"episodes"`, `"episode:new"`, `"episode:check"`, `"episode:prompts"`, `"episode:assets"`, `"episode:contact"`, `"episode:voice"`, `"episode:captions"`, `"episode:timeline"`, `"episode:build"`, `"episode:upload"`, `"mix"`, `"qa"`, `"episode:release"`, `"episode:instagram:web"`, `"episode:tiktok"`, `"wiki:check": "tsx src/cli/wiki-check.ts"`, `"dashboard": "tsx ../../packages/factory/cli/dashboard.ts --channel deepbuildlab"`.
`tsconfig.json` wie Wissens-Walter (`include: ["src", "episodes", "remotion.config.ts"]`), `vitest.config.ts` gleich, `remotion.config.ts` gleich.

- [ ] **Step 2: `content/bible/look.md` (Pine & Paper) schreiben**

Pflichtinhalt (Werte aus Design §6): Konzept „Pine & Paper“; Palette-Tabelle mit `#F3E7C9`, `#FBF6EA`, `#2B2118`, `#2F5D3A`, `#1E3D2A`, `#F08A24`, `#F2C14E`, `#D6412E`, `#A9C4D8`, `#BCD8E8`; Typo Bricolage Grotesque (Display/Captions), Figtree (Text), JetBrains Mono (Code/Daten); 9:16, unteres Viertel Captions, rechte 12 % ruhig; Szenen-Kinds `hook`, `statement`, `terminal`, `bars`, `file-tree`, `loop`; Hybrid-Regel (≥ 50 % echte Evidenz: echte Messwerte/Logs/Code/Captures, Rest animierte Szenen; echte Screens als flache Cel-Panels: tannengrünes Terminal, Tusche-Rahmen, versetzter Schatten); Capture-Redaktionscheckliste (Secrets, Tokens, private Pfade/Namen, Chrome-Profile; nur redigierte Picks unter `work/shots/picked/`); verboten: Figur/Gesicht/Maskottchen, DeepSeek-Logo, Neon, lila Gradienten, Text in generierten Bildern. 10:1-Regel: jede Szene 1080×1920, ein Gedanke pro Shot.

`content/voice.md`: Zielprofil synthetische ElevenLabs-Stimme, Englisch, energisch, 165–180 Wpm, `eleven_v4`, **nicht** Elderbark `2HmIg4yvRgcH2ZDgiwGz`, **nicht** Rainer Dubois `1R5QO3JCMyxptmE5d2S1`; Voice-ID nach G3 eintragen; TTS-Stil-Prompt (Englisch, z. B. „Speak like a sharp, friendly developer explaining something you just measured…“). `content/comments/voice.md`: Englisch, direkt, hilfsbereit, kein Hype, korrigiert freundlich, verweist auf Quellen/Code.

- [ ] **Step 3: Wiki-Bundle + Validator anlegen und prüfen**

`docs/wiki/index.md` mit Frontmatter `okf_version: "0.3"`, `title: "Deep Build Lab — Wiki"`, `description`, Links auf geteiltes Wiki `../../../../wiki/index.md`, `look-pine-and-paper.md`, `log.md`. `look-pine-and-paper.md` mit OKF-Frontmatter (`type: Look Bible`, `title`, `description`, `status: draft`, `generated: { by: "claude-code/deepseek-flash", at: "2026-12-21T00:00:00Z" }`, `sources`). `docs/wiki/log.md`: `# Log` + `## 2026-12-21` + `**Creation** Kanal-Wiki angelegt.`

`src/wiki/validate.ts` = Kopie von `channels/pumper-papst/src/promo/wiki.ts`; `src/cli/wiki-check.ts` prüft Bundles `{ label: 'channel wiki', dir: resolve(import.meta.dirname, '../../docs/wiki') }` und `{ label: 'shared wiki', dir: resolve(import.meta.dirname, '../../../../wiki') }`.

- [ ] **Step 4: Channel-Config-Test**

`tools/channel/config.test.mjs` (Test aus Wissens-Walter anpassen):
```js
it('loads the repo-root channel.json for deepbuildlab and keeps platforms todo', () => {
  const channel = loadChannel();               // DEFAULT_CHANNEL = deepbuildlab
  expect(channel.slug).toBe('deepbuildlab');
  expect(channel.handle).toBe('@deepbuildlab');
  expect(channel.youtube.channelId).toBe('');
  expect(channel.instagram.status).toBe('todo');
});
it('profile root points at the repo .chrome-profiles folder', () => {
  expect(newChannelTemplate({ slug: 'x', name: 'X', handle: '@x', port: 9231 }).profileDir)
    .toMatch(/youtube[\\/]\.chrome-profiles[\\/]x$/);
});
```
Run: `cd channels/deepbuildlab && npx vitest run tools/channel/config.test.mjs src/wiki/validate.test.ts && npm run wiki:check` → PASS + `channel wiki ok` / `shared wiki ok`.

- [ ] **Step 5: Discovery + Root-Check prüfen**

Run: `npx tsx -e "import { discoverChannels } from './packages/factory/channels/discover.ts'; const r = discoverChannels(); const c = r.channels.find(c => c.slug === 'deepbuildlab'); console.log(JSON.stringify({ errors: r.errors, found: !!c, yt: c?.platforms?.youtube ?? c?.youtube }));"` → `errors: []`, `found: true`, YouTube deaktiviert.
Run: `npm run typecheck` und `npm run wiki:check` → grün, `deepbuildlab` erscheint.

---

### Task 2: Szenen-Modell, Plan- und Manifest-Schema

**Files:**
- Create: `channels/deepbuildlab/src/episodes/scenes.ts`, `scenes.test.ts`
- Create: `channels/deepbuildlab/src/episodes/plan.ts`, `plan.test.ts`
- Create: `channels/deepbuildlab/src/episodes/schema.ts`, `schema.test.ts`, `episode-001.test.ts`

**Interfaces:**
- `SCENE_KINDS = ['hook','statement','terminal','bars','file-tree','loop'] as const`; `SceneTone = 'default'|'dim'|'gold'|'orange'|'pine'|'mark'`; `SceneLine { text: string; tone?: SceneTone }`.
- Scene props (zod-validiert, Limits: lines 1–8, `atMs` 0–60000, `fillPct` 0–100, `tree.leaves` 1–6, `pickIndex` in range):
  - `hook`: `{ eyebrow, tag, terminal: string[], lines: string[], highlightLast?: boolean, sticker?: string }`
  - `statement`: `{ eyebrow, tag, lines: string[], highlightIndex?: number, note?: string, star?: boolean }`
  - `terminal`: `{ eyebrow, tag, title, badge?: string, lines: Array<{ segments: SceneLine[]; atMs: number }>, bar?: { label: string; valueLabel: string; fillPct: number; atMs: number }, callout?: string }`
  - `bars`: `{ eyebrow, tag, title, highlightWord?: string, rows: Array<{ label: string; fillPct: number; tone: 'orange'|'pine'; tag: string; atMs: number }>, legend: string[] }`
  - `file-tree`: `{ eyebrow, tag, fileName, badge?: string, lines: Array<{ segments: SceneLine[]; atMs: number }>, tree: { root: string; leaves: string[]; pickIndex: number; note: string; atMs: number } }`
  - `loop`: `{ eyebrow, tag, lines: string[], highlightLast?: boolean, ringLabel: string, note: string }`
- `SceneSpec<K extends SceneKind = SceneKind> { kind: K; props: SceneSpecMap[K]; frozenFrame?: number }`; `parseScene(input: unknown): SceneSpec` (wirft `invalid scene: ...`).
- `PlanShot { id; beat; scriptLine; keywords: string[]; source: 'capture'|'scene'; scene?: SceneSpec; motion?: MotionType; sfx?: PlanSfx[]; durationHint?: number }`; `EpisodePlan { id; title; slug; sourceScript; script; targetDuration; shots; audio }` (ohne `styleSuffix`, `refs`, `imageOptions`, `prompt`).
- `parsePlan`: `targetDuration` 25–40 (Fehlertext `25–40 seconds`), 8–18 Shots, eindeutige IDs, `source === 'scene'` verlangt gültige `scene` (darf kein `motion`/capture-Zwang haben), `source === 'capture'` verbietet `scene`; `motion` default `'zoomIn'`.
- `checkPlanFiles(plan, root='.', { requireMedia? })`: prüft `sourceScript`, `script`; bei `requireMedia`: `audio.vo`, `audio.music`, und für jeden Capture-Shot `${episodePaths(plan.id, plan.slug).pickedShots}/${shot.id}.png`.
- `Shot { id; start; end; image?: string; scene?: SceneSpec; loopBack?: boolean; motion: Motion; overlays?: Overlay[]; sfx?: Sfx[] }`; `parseEpisode`: genau eines von `image`/`scene`; `image` unter `public/`; `shot.scene.frozenFrame === 0` Pflicht wenn `loopBack && scene`; `last.end <= 40`; contiguous von 0.

- [ ] **Step 1: Failing tests für `scenes.ts` schreiben**

```ts
it('accepts all six scene kinds and rejects unknown/missing props', () => {
  expect(parseScene({ kind: 'hook', props: { eyebrow: '01 · The hook', tag: 'Real run', terminal: ['$ claude'], lines: ['Your CLAUDE.md', 'is eating your context.'] } }).kind).toBe('hook');
  expect(() => parseScene({ kind: 'nope', props: {} })).toThrow(/invalid scene/);
  expect(() => parseScene({ kind: 'hook', props: { eyebrow: 'x', tag: 'y', terminal: [], lines: [] } })).toThrow(/invalid scene/);
});
it('bounds atMs, fillPct, pickIndex and frozenFrame', () => {
  expect(() => parseScene({ kind: 'bars', props: { eyebrow: 'x', tag: 'y', title: 't', rows: [{ label: 'a', fillPct: 120, tone: 'orange', tag: 'z', atMs: 0 }], legend: [] } })).toThrow();
  expect(parseScene({ kind: 'loop', props: { eyebrow: 'x', tag: 'y', lines: ['a'], ringLabel: '0.8s', note: 'n' }, frozenFrame: 0 }).frozenFrame).toBe(0);
});
```

- [ ] **Step 2: `scenes.ts` implementieren** (zod-Schemas pro Kind, Diskriminierung über `kind`, Limits wie oben, `frozenFrame: z.number().int().min(0).optional()`); run `npx vitest run src/episodes/scenes.test.ts` → PASS.

- [ ] **Step 3: Failing tests für `plan.ts` / `schema.ts` schreiben**

`plan.test.ts`:
```ts
it('accepts 8–18 shots within 25–40 s and rejects 7 shots / 41 s', () => {
  const p = plan(12); expect(parsePlan(p).shots).toHaveLength(12);
  expect(() => parsePlan(plan(7))).toThrow(/8/);
  expect(() => parsePlan({ ...plan(12), targetDuration: 41 })).toThrow(/25–40/);
  expect(() => parsePlan({ ...plan(12), targetDuration: 24 })).toThrow(/25–40/);
});
it('rejects a scene shot without a valid scene and a capture shot with a scene', () => {
  const p = plan(10); p.shots[0] = { ...p.shots[0], source: 'scene' };
  expect(() => parsePlan(p)).toThrow(/scene/);
});
it('requires capture PNGs only when requireMedia is set', () => {
  const p = plan(10);
  expect(checkPlanFiles(p, root).join('\n')).not.toMatch(/capture/);
  expect(checkPlanFiles(p, root, { requireMedia: true }).join('\n')).toMatch(/capture/);
});
```
`schema.test.ts` / `episode-001.test.ts`:
```ts
it('accepts a 12-shot mix of scene and capture shots with loop-back and rejects 41 s', () => { /* 12 shots, max end 32; loop-back scene frozenFrame 0 */ });
it('rejects a shot with both image and scene, or neither', () => { /* expect ParserError */ });
it('rejects a loop-back scene without frozenFrame 0', () => { /* expect /frozenFrame/ */ });
```

- [ ] **Step 4: `plan.ts` und `schema.ts` implementieren** (Kernlogik aus Wissens-Walter übernehmen; `formatPlanTable` Spalten `shot beat source kind hint sfx`); `npx vitest run src/episodes/{scenes,plan,schema,episode-001}.test.ts` → PASS.

---

### Task 3: Timeline (Szenen/Captures/Loop), Ownership, QA inkl. Loop-Seam

**Files:**
- Create: `src/episodes/timeline.ts`, `timeline.test.ts`, `ownership.ts`, `ownership.test.ts`
- Create: `src/qa/run.ts`, `qa/loop.ts`, `qa/loop.test.ts` (Check/Check-Test aus Wissens-Walter kopieren, `maxDurationSec: 40`)
- Create: `src/cli/prepare-assets.ts`, `prepare-assets.test.ts`

**Interfaces:**
- `buildTimeline(plan, captions, paths)`:
  - Capture: `{ id, start, end, image: 'public/' + paths.pickedShots + '/' + id + '.png', motion: { type: shot.motion ?? 'zoomIn' } }` plus sfx.
  - Szene: `{ id, start, end, scene: shot.scene, motion: { type: 'static' } }` plus sfx.
  - `addLoopBack`: letzter Shot endet bei `targetDuration - 0.8`; Loop-Back-Shot `{ id: last.id+'-loop', start: last.end-0.8, end: last.end, loopBack: true, motion:{type:'static'} }`; Quelle = erstes Bild ODER `{ ...first.scene, frozenFrame: 0 }`; ohne overlays/sfx. Capture-S01 braucht `zoomIn|static`.
- `assertEpisodeOwnership`: Bild-Shots müssen unter `public/<pickedShots>/` liegen; Szenen-Shots okay; `loopBack`-Szenen okay.
- `prepareAssets(episode, root='.')`: kopiert nur vorhandene `shot.image` (Szenen überspringen), plus VO/Musik/SFX/Captions.
- `qa/loop.ts`: `parseSsim(stdout): number`, `parseVolumedetect(stderr): { maxVolumeDb: number }`, `checkLoopSeam(file, durationSec, fps=30): Promise<{ ok: boolean; failures: string[] }>` (SSIM Frame 0 vs. letzter Frame ≥ 0.99; letzte 100 ms nicht still: `max_volume >= -50 dB`).
- `qaFile(file, expectedDurationSec)` mit `QA_SPEC.maxDurationSec = 40`.

- [ ] **Step 1: Timeline-Tests zuerst schreiben**

```ts
it('builds scene and capture shots and freezes the first scene in the loop-back', () => {
  const shots = buildTimeline(planWithSceneHookAndCapture(8), captions, paths); // target 32
  const last = shots.at(-1)!;
  expect(last.loopBack).toBe(true);
  expect(last.scene?.kind).toBe('hook');
  expect(last.scene?.frozenFrame).toBe(0);
  expect(last.sfx).toBeUndefined();
  expect(last.end - last.start).toBeCloseTo(0.8, 3);
});
it('keeps the capture loop-back identical for an image first shot', () => {
  const shots = buildTimeline(planWithCaptureHook(8), captions, paths);
  const last = shots.at(-1)!;
  expect(last.image).toBe(shots[0].image);
  expect(last.motion.type).toBe('static');
});
it('throws when the voice-over overruns the target', () => {
  expect(() => buildTimeline(planWithSceneHookAndCapture(8), captionsEndingAt(35), paths)).toThrow(/longer than the 32s target/);
});
```
Ownership tests: scene shot ok; capture image outside pickedShots throws; existing audio/caption checks keep passing.
Prepare-assets test: episode with one scene + one capture → `prepared` contains capture, VO, captions, not a scene asset; missing capture throws `missing asset for shot 02`.

- [ ] **Step 2: `timeline.ts`, `ownership.ts`, `prepare-assets.ts`, `qa/run.ts` implementieren**; `npx vitest run src/episodes/{timeline,ownership}.test.ts src/cli/prepare-assets.test.ts src/qa/check.test.ts` → PASS.

- [ ] **Step 3: Loop-Seam-Tests schreiben und `qa/loop.ts` implementieren**

```ts
it('parses ffmpeg ssim and volumedetect output', () => {
  expect(parseSsim('SSIM Y:0.99 U:0.99 V:0.99 All:0.996 (20.9)')).toBeCloseTo(0.996, 3);
  expect(parseVolumedetect('[Parsed_volumedetect_0] max_volume: -12.3 dB').maxVolumeDb).toBeCloseTo(-12.3, 1);
});
it('passes a clip whose first and last frames match and fails when they differ', async () => {
  // ffmpeg-fixture: 1 s, 30 fps, 0.5 s red + 0.5 s blue => mismatch;
  // ffmpeg-fixture: 1 s solid red => match.  checkLoopSeam(...) liefert ok true/false.
});
```
Implement with ffmpeg temp files (frame 0 and frame `round(duration*fps)-1` via `select=eq(n\,N)`, `ssim` filter; audio via `-sseof -0.1 ... volumedetect`). Run `npx vitest run src/qa/loop.test.ts` → PASS.

---

### Task 4: Pine-&-Paper-Renderer (Theme, Fonts, Szenen, Captions)

**Files:**
- Create: `src/render/theme.ts`, `theme.test.ts`
- Rewrite: `src/render/fonts.ts`
- Create: `src/render/SceneRenderer.tsx`, `src/render/scenes/{shared,HookScene,StatementScene,TerminalScene,BarsScene,FileTreeScene,LoopScene}.tsx`
- Rewrite: `src/render/{Shot.tsx,Episode.tsx,CaptionOverlay.tsx,Overlays.tsx,Root.tsx}`
- Copy unchanged: `src/render/motion.ts`, `motion.test.ts`, `captions.ts`

**Interfaces:**
- `theme.ts`: `PALETTE = { paper:'#F3E7C9', paperLight:'#FBF6EA', paperDeep:'#EADBB8', ink:'#2B2118', inkSoft:'#5E4F3F', pine:'#2F5D3A', pineDeep:'#1E3D2A', orange:'#F08A24', yellow:'#F2C14E', red:'#D6412E', snow:'#A9C4D8', sky:'#BCD8E8', pink:'#F2A39A', cream:'#F7F3EA' } as const`.
- `fonts.ts`: `DISPLAY_FONT` = Bricolage Grotesque (`@remotion/google-fonts/BricolageGrotesque`, weights `600/700/800`, subset latin), `BODY_FONT` = Figtree, `MONO_FONT` = JetBrains Mono.
- `SceneRenderer({ scene, durationInFrames })`: mappt `scene.kind` auf Komponente; wenn `scene.frozenFrame !== undefined` → `<Freeze frame={scene.frozenFrame}>` um die Szene.
- `Shot({ shot, durationInFrames })`: `shot.scene` → `SceneRenderer`; sonst `<Img>` + `motionStyle` (wie bisher, Hintergrund `PALETTE.paper`).
- `EpisodeVideo`: `AbsoluteFill` `backgroundColor: PALETTE.paper`; Shots, Overlays, CaptionOverlay; `captionsFile` optional (nicht gesetzt → sofort `continueRender`).
- `CaptionOverlay`: Boxen im unteren Bereich (`bottom: 150`, `left: '8%'`, `width: '84%'`, zentriert), `Bricolage Grotesque` 800, `fontSize: 62`, uppercase, `color: PALETTE.ink`, `background: PALETTE.paperLight`, `border: '6px solid ' + PALETTE.ink`, `borderRadius: 14`, `boxShadow: '8px 8px 0 ' + PALETTE.ink`, padding `8px 18px`; Frame 0 und ohne Page → `null`.

**Szenen-Aufbau (Werte aus dem freigegebenen Mockup `.cache/deepbuildlab-look-preview.html`; alle Bewegung frame-basiert über `useCurrentFrame()`/`interpolate`, deterministisch, 30 fps):**
- `PaperBackground`: `PALETTE.paperLight` + weiche Sky/Gold-Washes (Radial-Gradients), Safe-Zonen: Inhalt oben/unten 140 px, links 80 px, rechts 12 % ruhig.
- `BeatHead`: Eyebrow (Mono 26 px, `inkSoft`) + Tag-Pill (Real=pine/cream, Anim=yellow/ink, Loop=red/cream; 2-px-Tuscherahmen, harter Schatten).
- `HookScene`: Mini-Terminal-Panel (pineDeep, Tuscherahmen, versetzter Schatten, Mono cream/gold/orange) mit `terminal`-Zeilen; große Hook-Zeilen (Display 800, ~96 px, uppercase, ink) poppen ab Frame i*4; letzte Zeile auf `orange` mit Tuscherahmen/Schatten; optional Sticker-Pill (`yellow`) und Stern-Doodle.
- `StatementScene`: große Zeilen zentriert/links, Highlight-Zeile (`highlightIndex`, default letzte) auf `orange` oder `pineDeep` (je nach Tag), optional Notiz-Chip und Stern.
- `TerminalScene`: großer Terminal-Panel (wie Hook, größer), Zeilen erscheinen bei `atMs` mit Typewriter-Reveal (Zeichen progressiv), Segment-Töne `default/dim/gold/orange/pine/mark`; optionale Bar (`bar.label`, `fillPct` ab `bar.atMs` über 800 ms animiert, `valueLabel` mitzählend); `callout` als gelber Sticky-Note-Block.
- `BarsScene`: Titel mit `highlightWord` auf gelbem Marker; Zeilen erscheinen bei `atMs`, Balken füllt 0→`fillPct` (orange/pine, Tuscherahmen, gestreifter Rest); Tag rechts; Legende unten.
- `FileTreeScene`: Datei-Karte (paperLight, Tuscherahmen, Schatten, gelbe Titelleiste) mit Zeilen bei `atMs` (Inline-`mark`-Segmente orange umrandet); Baum: Root orange, Leaves paper, `pickIndex` pine/cream; Notiz.
- `LoopScene`: große Zeilen poppen; letzte/`highlightLast` auf pineDeep/cream; Loop-Ring (SVG-Kreis, orange Bogen über `durationInFrames`, Label `ringLabel`), Notiz-Chip.

- [ ] **Step 1: `theme.test.ts` + `fonts`-Check schreiben**

```ts
it('uses the Pine & Paper palette and drops the old dark-terminal colours', () => {
  expect(PALETTE).toMatchObject({ paper: '#F3E7C9', ink: '#2B2118', pineDeep: '#1E3D2A', orange: '#F08A24', yellow: '#F2C14E', red: '#D6412E', sky: '#BCD8E8' });
  expect(JSON.stringify(PALETTE).toLowerCase()).not.toContain('#35e0d0');
  expect(JSON.stringify(PALETTE).toLowerCase()).not.toContain('#0a101c');
});
```
Run: `npx vitest run src/render/theme.test.ts` → FAIL zunächst.

- [ ] **Step 2: `theme.ts`, `fonts.ts`, Szenen & Renderer implementieren**; danach `npx tsc --noEmit` und `npx vitest run src/render src/qa src/episodes src/cli/prepare-assets.test.ts` → PASS.
- [ ] **Step 3: Sichtprüfung des Renderers** über Task 6 (`episode:contact`); hier nur Typecheck + bestehende Render-Tests (`motion.test.ts`).

---

### Task 5: Episode-Workflow — Scaffold, Prompts/Shot-Sheet, Assets, Status, Upload-Sheet, englisches Transkript

**Files:**
- Create: `src/episodes/scaffold.ts`, `scaffold.test.ts`, `status.ts`, `shot-sheet.ts`, `shot-sheet.test.ts`
- Create: `src/cli/{episode-new,episode-check,episode-prompts,episode-assets,episode-voice,episode-captions,episode-timeline,episode-build,episode-upload,episodes-status,transcribe,mix,qa}.ts`
- Create: `src/upload/sheet.ts`, `sheet.test.ts`
- Copy/adapt: `src/captions/{align,group,spoken-script,words,transcribe}.ts` + Tests; `src/audio/{voice,mix}.ts` + `mix.test.ts`; `src/cli/{whisper-input,prepare-assets?}.ts` + Test; `src/episodes/build.ts` + Test; `src/episodes/paths.ts` + Test; `src/episodes/ownership.ts` (Task 3)

**Interfaces:**
- `scaffoldEpisode({ id, title, root?, force?, music? })`: legt Ordner `work/{audio/{vo,music,sfx},shots/{raw,picked,stills}}`, `build/out` an; schreibt `script.md` (englische Vorlage, „Episode 001 · 9:16 · 25–40 s · English · Deep Build Lab · burned-in captions“), `spoken.md`, `work/plan.json` (`targetDuration: 30`, `shots: []`, `audio.sfxDir`, `vo: work/audio/vo/raw.mp3`, Musik aus `content/library/audio/music/*.mp3` least-used), `upload.md`; kopiert `content/library/audio/sfx/*.mp3` + `SOURCES.md` und Musik ins Episode-work.
- `renderShotSheet(plan): string`: Markdown mit Tabelle (shot, beat, source, scene kind / capture target, durationHint, sfx) + pro Szene JSON-Props + G2-Checkliste (Captures rotiert/redigiert, Auflösung, keine Secrets).
- `episode:prompts -- <id>` schreibt `prompts.md` (überschreibt mit `--force`, sonst nur wenn fehlt/`--force`? einfach: schreibt immer nach `prompts.md` und meldet Pfad).
- `missingCaptures(plan, paths): string[]`: für jeden `source: 'capture'`-Shot ohne `<pickedShots>/<id>.png`.
- `episode:assets -- <id>`: gibt fehlende Captures aus, Exit 1 wenn welche fehlen; sonst `captures ok: N`.
- `episode:check -- <id>`: `loadPlan` + `checkPlanFiles` (ohne requireMedia); wenn `work/episode.json` existiert: `parseEpisode` + `assertEpisodeOwnership`; Ausgabe `plan ok` + `formatPlanTable` + failed list.
- `status.nextAction`: script fehlt → `Stage 1 — write script.md`; shots leer → `G1 — review script, write plan shots`; prompts fehlt → `Stage 2 — npm run episode:prompts -- <id>`; Captures fehlen → `G2 — add redacted captures, review contact`; vo fehlt → `G3 — generate + approve voice`; captions fehlt → `captions`; manifest fehlt → `timeline: npm run episode:timeline -- <id>`; final fehlt → `build: npm run episode:build -- <id>`; sonst `G4/G5 — review final.mp4, finish upload.md`.
- `transcribe.ts`: `language: 'en'` im Whisper-Aufruf (Default-Deps) und `TranscribeEpisodeOptions.language?: string` (default `'en'`). `whisper-input.ts` unverändert.
- `buildUploadSheet(plan)`: englisches Sheet: Titelvorschläge, Description-Hinweis (Unofficial/AI disclosure/sources), TikTok/Instagram-Hinweis, Settings `Language: English`, `Category: Science & Technology`, `Altered/synthetic content disclosure: Yes`, Checkliste (1080×1920, 30 fps, ≤40 s, −14 LUFS, true peak ≤ −1, captions, frame 0, loop seam, Captures redigiert, keine Secrets, Sources, AI-Label, keine Figur/DeepSeek-Logo).
- `paths.ts`: zusätzlich `previewManifest = work/preview.json`, `stillsDir = work/shots/stills` (Task 6 braucht sie).

- [ ] **Step 1: Tests zuerst schreiben**

```ts
// shot-sheet.test.ts
it('lists every shot, its source and scene JSON, and capture requirements', () => {
  const md = renderShotSheet(planWithSceneAndCapture());
  expect(md).toContain('02'); expect(md).toContain('"kind": "terminal"'); expect(md).toContain('picked/03.png'); expect(md).toContain('redact');
});
// scaffold.test.ts (Fixture ohne styleSuffix; look.md + content/library/audio/{music/pulse.mp3,sfx/glint.mp3,sfx/SOURCES.md})
it('scaffolds the English 30 s plan shell and copies the least-used music bed', () => {
  const { paths } = scaffoldEpisode({ id: '001', title: 'Test Episode', root });
  const plan = JSON.parse(readFileSync(join(root, paths.plan), 'utf8'));
  expect(plan.targetDuration).toBe(30); expect(plan.shots).toEqual([]);
  expect(plan.audio.music).toBe('episodes/001-test-episode/work/audio/music/pulse.mp3');
  expect(readFileSync(join(root, paths.script), 'utf8')).toContain('25–40 s');
});
// palette check ...
// sheet.test.ts
it('builds an English upload sheet with official-account and AI disclaimers', () => {
  const md = buildUploadSheet(plan()); expect(md).toContain('Deep Build Lab'); expect(md).toContain('Unofficial. Not affiliated with DeepSeek.'); expect(md).toContain('English'); expect(md).toContain('40 s');
});
```

- [ ] **Step 2: Kopien aus Wissens-Walter übernehmen und anpassen** (Dateien laut File Map); `episode:captions` nutzt `transcribeEpisode` mit `language: 'en'`; `episode:build` (Task 6 ergänzt Loop-Check); `episode-new/voice/captions/timeline/upload/status/mix/qa/transcribe` CLIs analog Wissens-Walter.
- [ ] **Step 3: Tests laufen lassen**: `npx vitest run` (alle kopierten/neuen Tests) → PASS; `npx tsc --noEmit` → PASS.

---

### Task 6: Contact-/Stills-Vorschau für G2 + Loop-QA im Build

**Files:**
- Create: `src/episodes/preview.ts`, `preview.test.ts`
- Create: `src/contact/episode-sheet.ts`, `episode-sheet.test.ts`
- Create: `src/cli/episode-contact.ts`
- Modify: `src/cli/episode-build.ts` (Loop-Check nach `qaFile`), `src/cli/qa.ts` (Loop-Check bei bekanntem Manifest), `src/episodes/paths.ts` (+ Test)

**Interfaces:**
- `buildPreviewManifest(plan, paths): Episode`: `buildManifest(plan, [], paths)` mit `captionsFile: undefined`; Timings aus `durationHint` (Fallback 1), Loop-Back enthalten; wirft bei Überlänge.
- `renderEpisodeContactHtml(plan, stills: Record<string, string>): string` (bzw. Pfade relativ zu `work/shots/`): Karten mit Bild (`picked/<id>.png` für Capture, `stills/<id>.png` für Szene), `id`, `beat`, `source`, `scene.kind`, `scriptLine`; HTML-escaped; keine externen Assets.
- `episode:contact -- <id> [--no-render]`:
  1. `loadPlan`, `parsePlan`; `buildPreviewManifest`, schreibt `paths.previewManifest`.
  2. Kopiert vorhandene Capture-PNGs nach `build/public/<pickedShots>/<id>.png`.
  3. Für jeden Szenen-Shot: `node node_modules/@remotion/cli/remotion-cli.js still src/render/index.ts Episode <stillsDir>/<id>.png --props=<previewManifest> --frame=<round((start + 0.65*(end-start))*30)>`.
  4. Schreibt `paths.contact` (`work/shots/contact.html`), druckt Pfad und Anzahl.
- `episode-build.ts`: nach `qaFile` → `checkLoopSeam(paths.final, duration)`; bei `!ok` `throw new Error(result.failures.join('\n'))`; `qa.ts` ebenso wenn `paths.manifest` existiert.

- [ ] **Step 1: Tests schreiben**

```ts
// preview.test.ts
it('builds a caption-free preview manifest with loop-back and scene/capture shots', () => {
  const m = buildPreviewManifest(planWithSceneAndCapture(), paths);
  expect(m.captionsFile).toBeUndefined();
  expect(m.shots.at(-1)!.loopBack).toBe(true);
  expect(parseEpisode(m).shots.length).toBe(plan.shots.length + 1);
});
// episode-sheet.test.ts
it('renders one card per shot with still/picked image and escapes script text', () => {
  const html = renderEpisodeContactHtml(planWithSceneAndCapture(), { '01': 'stills/01.png' });
  expect(html).toContain('stills/01.png'); expect(html).toContain('picked/03.png'); expect(html).toContain('&lt;tag&gt;');
});
```

- [ ] **Step 2: Implementieren**; `npx vitest run src/episodes/preview.test.ts src/contact/episode-sheet.test.ts` + `npx tsc --noEmit` → PASS.
- [ ] **Step 3: Build-Glue prüfen**: `src/cli/episode-build.ts` und `qa.ts` rufen `checkLoopSeam`; Test dafür in `loop.test.ts`/`build`-Test optional (Call vorhanden). `npx vitest run` → PASS.

---

### Task 7: Evidenz-Werkzeug + echte Messung für Episode 001

**Files:**
- Create: `channels/deepbuildlab/tools/evidence/measure-context.mjs`, `measure-context.test.mjs`
- Run: `tools/evidence/measure-context.mjs` → schreibt `episodes/001-your-claudemd-is-eating-your-context/work/evidence/context-cost.json` und `work/evidence.md` (aus Task 8)

**Interfaces:**
- `parseClaudeJson(stdout: string): { inputTokens: number; outputTokens: number; costUsd: number; model: string; durationMs: number }` — nimmt die letzte JSON-Zeile mit `usage.input_tokens` (Warnzeilen davor ignorieren).
- `runMeasure({ thinDir, fatDir, outFile, prompt? })`: erzeugt zwei Sandboxes in `os.tmpdir()` (nicht im Repo):
  - **thin:** `CLAUDE.md` = kurze Landkarte (Repo-Map → `wiki/index.md`, „Read only the page you need“), `wiki/index.md` + 3 echte Wiki-Seiten aus `wiki/` (z. B. `hooks.md`, `marketing-100k.md`, `context-und-token-sparen.md`) liegen im Sandbox-`wiki/`.
  - **fat:** `CLAUDE.md` = dieselbe Landkarte + vollständiger Text der 3 Wiki-Seiten; `wiki/` ebenfalls vorhanden.
  - Führt in beiden `claude -p "Reply with the single word OK." --output-format json --max-turns 1` aus (cwd = Sandbox, timeout 120 s), parst `parseClaudeJson`, schreibt Report:
    ```json
    { "measuredAt": "...", "model": "deepseek-flash[1m]", "prompt": "Reply with the single word OK.", "thin": { "inputTokens": 0, "claudeMdBytes": 0, "wikiPages": 3 }, "fat": { "inputTokens": 0, "claudeMdBytes": 0 }, "deltaInputTokens": 0, "caveat": "Same prompt, same CLI/model; delta = cost of extra CLAUDE.md text per request." }
    ```
  - Stdout: kompakte Tabelle `thin input_tokens`, `fat input_tokens`, `delta`.
- Test (gemockter `run` injizierbar): `parseClaudeJson` mit Warnzeile + JSON-Zeile; `summarize({thin, fat})` berechnet `deltaInputTokens = fat.inputTokens - thin.inputTokens`; Sandbox-Schreiber erzeugt `CLAUDE.md`/`wiki/`-Dateien (Größen > 0).

- [ ] **Step 1: Test schreiben** (`measure-context.test.mjs`, in vitest `tools/**/*.test.mjs` eingeschlossen) → FAIL.
- [ ] **Step 2: `measure-context.mjs` implementieren** → `npx vitest run tools/evidence/measure-context.test.mjs` PASS.
- [ ] **Step 3: Echte Messung ausführen** (nach `episode:new` in Task 8? Vorher Episode-Ordner anlegen oder Out-Pfad `.cache/` und später kopieren). Reihenfolge: erst Task 8 Step 1 (`episode:new`) ausführen, dann Messung nach `episodes/001-.../work/evidence/context-cost.json`; oder Messung nach `.cache/evidence-001.json` und in Task 8 kopieren. Verbindlich: `node tools/evidence/measure-context.mjs --out episodes/001-your-claudemd-is-eating-your-context/work/evidence/context-cost.json`; prüfen, dass `deltaInputTokens > 0` und Report echte Werte enthält. Keine Zahlen erfinden; wenn der Lauf scheitert, Ursache beheben (nicht schätzen).

---

### Task 8: Episode 001 — Audio-Library, Scaffold, Evidenz, G1-Paket (Hook, Skript, Quellen, Ziele) → **G1-Gate**

**Files:**
- Create: `channels/deepbuildlab/content/library/audio/music/lab-pulse.mp3`, `content/library/audio/music/SOURCES.md`
- Create: `channels/deepbuildlab/content/library/audio/sfx/{keyboard-clack,error-buzz,success-ding,whoosh,glitch}.mp3`, `SOURCES.md`, `content/library/audio/cues-tech.json`
- Create via CLI: `episodes/001-your-claudemd-is-eating-your-context/{script.md,spoken.md,prompts.md,upload.md,work/plan.json,...}`
- Create: `episodes/001-your-claudemd-is-eating-your-context/content.md` (kreative Quelle: Hook-Varianten, Beats, Skript, Evidenzbezug, Quellen)
- Create: `work/hook.md`, `work/sources.md`, `work/success.md`, `work/evidence/context-cost.json`, `work/evidence.md`
- Update: `work/plan.json`, `spoken.md`, `upload.md` (Titel/Beschreibung/Captions)

**Content-Spec (finale Worte nach Evidenz, G1 zeigt sie dem Menschen):**
- Titel: **Your CLAUDE.md is eating your context**; Slug `your-claudemd-is-eating-your-context`; Sprache Englisch; Ziel `targetDuration: 30` (25–40 erlaubt), 12 Shots + 0.8 s Loop-Back.
- Beat-/Shot-Liste (S01–S12; `durationHint` summiert 30 s; jede `scriptLine` muss wörtlich im `spoken.md` vorkommen und eindeutige Ankerwörter enthalten):
  - S01 `scene: hook` (~3.0 s): Hook-Zeile „Your CLAUDE.md is eating your context.“ (≤ 8 Wörter, Bildtext = Sprechtext); Mini-Terminal mit echten Messwerten.
  - S02 `scene: terminal` (~2.6 s): echter Lauf/CLAUDE.md-Kosten (Zahlen aus `context-cost.json`), Tag `Real run`.
  - S03 `scene: terminal` (~2.6 s): Wiki-Kosten/Kontext-Balken (echte Zahlen, `bar.fillPct` aus gemessenem Verhältnis, nicht aus Demo).
  - S04 `scene: statement` (~2.0 s): „Every session starts with the same tax.“
  - S05 `scene: bars` (~2.6 s): Turns 1–3, orange „re-sent“, Legende.
  - S06 `scene: statement` (~2.0 s): „The model doesn't remember. It re-reads.“
  - S07 `scene: bars` (~2.4 s): Wiki-Zeile grün „on demand“.
  - S08 `scene: file-tree` (~2.6 s): CLAUDE.md als kurze Landkarte.
  - S09 `scene: statement` (~2.0 s): „One short index. Load deep only when needed.“
  - S10 `scene: file-tree` (~2.6 s): `wiki/index.md` → eine Seite (Pick) laden.
  - S11 `scene: statement` (~2.0 s): „A wiki beats a wall of text.“
  - S12 `scene: loop` (~3.6 s, endet bei 30 s inkl. 0.8 s Loop-Back): Loop-Karte, Ring 0.8 s.
  - Optional dürfen Captures (echte Screenshots) einzelne Szenen ersetzen, wenn sie ohne Secrets und aussagekräftig sind — nur nach Redaktion; sonst bleiben echte Messwerte in Terminal-/Bars-Szenen die Evidenz und `work/sources.md` dokumentiert das.
- `spoken.md`: eine Zeile pro Satz, keine Regieanweisungen; ~75–88 Wörter für 30 s bei 165–180 Wpm; letzte Zeile leitet in Hook zurück (Loop). Keine erfundenen Zahlen; jede Zahl in `content.md` mit Evidenzverweis (`context-cost.json: Feld …`).
- `work/success.md` (vorab, nicht nachträglich senken): YouTube 48-h-Gate Avg. viewed ≥ 80 %; 48-h-Ziel ≥ 500 Views & ≥ 10 Likes; Entscheidungsregeln aus Design §11; Messung manuell in YouTube Studio.

- [ ] **Step 1: Musik + SFX in die Library legen**: Musik (48 kHz Stereo MP3, 192 kbps, ≥ 35 s, nahtlos loopbar, ruhiger treibender Tech-Beat) über Openverse-API (CC0, kein Key) oder ElevenLabs Music beschaffen → `content/library/audio/music/lab-pulse.mp3` + `SOURCES.md` (Titel, URL, Lizenz, Abrufdatum, Trim/Loop). SFX nicht vorab von Hand: nach dem Scaffold (Step 2) per `node tools/fetch-sfx.mjs 001 --cues content/library/audio/cues-tech.json` (Openverse CC0) erzeugen und die 5 MP3s + `SOURCES.md` nach `content/library/audio/sfx/` kopieren (für künftige Episoden).
- [ ] **Step 2: Episode scaffolden + SFX holen**
  `cd channels/deepbuildlab && npm run episode:new -- 001 "Your CLAUDE.md is eating your context"` → Musik wird in `work/audio/music/` kopiert; dann `node tools/fetch-sfx.mjs 001 --cues content/library/audio/cues-tech.json` → `work/audio/sfx/*.mp3` + `SOURCES.md`; Library-Kopien nach `content/library/audio/sfx/` legen. Cues in `work/plan.json` (z. B. S01 `keyboard-clack`, S04 `error-buzz`, S07 `success-ding`, S11 `whoosh`, S12 `glitch`) passend setzen.
- [ ] **Step 3: Evidenz messen** (Task 7 Step 3) → `work/evidence/context-cost.json`; `work/evidence.md` mit Methode, Datum, Modell, Prompt, Sandbox-Inhalt, rohen Kernzahlen, Caveat („delta = extra CLAUDE.md text per request in the same CLI/model“).
- [ ] **Step 4: `content.md`, `work/hook.md`, `spoken.md`, `work/plan.json`, `upload.md`, `work/success.md`, `work/sources.md` schreiben** (Hook-Brief mit 3 Varianten ≤ 8 Wörter; eine gewählt; Quellen: Mess-Report + ggf. LLM-Kontext-Grundlagenquelle; keine Demo-Zahlen). `prompts.md` via `npm run episode:prompts -- 001` erzeugen.
- [ ] **Step 5: Prüfen**: `npm run episode:check -- 001` → `plan ok: 001 (12 shots)`; `grep -n "2,140\|38%" ...` → keine Demo-Zahlen; Wortzahl spoken ~75–88.
- [ ] **Step 6: G1-Präsentation für den Menschen**: Hook-Zeile + gewählte Variante, erster Shot/Bildidee, komplettes Skript mit echten Zahlen, Evidenzmethode, Quellen, Ziele. **STOP — auf ausdrückliches G1-„ok“ warten, bevor Assets/Voice produziert werden.**

---

### Task 9: G2 — ggf. Captures, Prompts, Szenen-Kontaktbogen → **G2-Gate**

**Files:**
- Create (nach G1-Freigabe): `work/shots/stills/*.png`, `work/shots/contact.html`, ggf. `work/shots/picked/*.png`, `work/captures-notes.md`

**Interfaces:**
- Captures (nur wenn verwendet): `<pickedShots>/<id>.png`, 1080×1920 (oder passend zugeschnitten), redigiert; `work/captures-notes.md` mit Quelle des Screenshots + Redaktionsbestätigung; Grep-Scan auf Tokens/Pfade.
- Audio (aus Task 8 vorhanden): `work/audio/music/lab-pulse.mp3` + `work/audio/sfx/*.mp3`; prüfen, dass jede in `plan.json` referenzierte SFX-Datei existiert (`ls`), sonst aus `content/library/audio/sfx/` kopieren.

- [ ] **Step 1: Audio im Episode-Ordner prüfen**: `work/audio/music/lab-pulse.mp3` (≥ 35 s, 48 kHz, Stereo) und alle in `plan.json` genutzten `sfx`-Cues liegen unter `work/audio/sfx/<cue>.mp3`; `SOURCES.md` vorhanden.
- [ ] **Step 2: Szenen-Stills + Kontaktbogen erzeugen** (nach G1-Freigabe): `npx tsx src/cli/episode-contact.ts 001` → `work/shots/stills/01.png …`, `work/shots/contact.html`; **Kontaktbogen im Browser öffnen** (`Start-Process` auf die Datei) gemäß Wiki-Regel. Szenen visuell gegen Look-Bibel prüfen (Pine & Paper, Lesbarkeit, Safe-Zones, keine abgeschnittenen Texte); Fehler im Renderer korrigieren und neu rendern.
- [ ] **Step 3: `prompts.md` aktualisieren** (`npm run episode:prompts -- 001`) und `work/plan.json`-Props an finale Zahlen aus der Evidenz anpassen; `npm run episode:check -- 001`; `npm run episode:assets -- 001` (falls Captures genutzt: grün, sonst Hinweis dass keine Capture-Shots geplant sind).
- [ ] **Step 4: G2-Präsentation**: Kontaktbogen-Pfad, Liste der Szenen/Captures, Audio-Herkunft, offene Redaktionspunkte. **STOP — auf G2-„ok“ warten.**

---

### Task 10: G3 — Voice (ElevenLabs) + Captions → **G3-Gate**

**Files:**
- Update: `channels/deepbuildlab/content/voice.md` (gewählte Voice-ID, Datum, Stil-Tags)
- Create: `episodes/001-.../work/audio/vo/raw.mp3`, `work/audio/vo/vo.mp3`, `work/captions.json`

**Interfaces:**
- Voice: neue ElevenLabs-Stimme (nicht Elderbark/Rainer Dubois), Englisch, ~165–180 Wpm; Audition 2–3 Kandidaten mit 1–2 Zeilen aus `spoken.md`; Mensch wählt; Stil-Prompt mit `eleven_v4`-Tags; ganzen `spoken.md`-Text generieren, MP3 als `work/audio/vo/raw.mp3` speichern (ffprobe prüft Dauer/Format).
- `npm run episode:voice -- 001 --force --max-pause 0.35 [--atempo 1.0x]` → `vo/vo.mp3`, Dauer ≤ `targetDuration` (30 s + 0.05).
- `npm run episode:captions -- 001` → `work/captions.json` (Whisper `small`, `language: 'en'`, Skripttext-Alignment); Sanity: 4-Wort-Gruppen, erste Seite startet nicht bei 0? (Frame 0 bleibt captionsfrei; `CaptionOverlay` blendet Frame 0 aus).

- [ ] **Step 1: Audition** (ElevenLabs MCP `creative_list_voices`/`creative_generate_speech` oder ElevenLabs UI): 2–3 Kandidaten, gleicher Satz; Links/Dateien dem Menschen zeigen. **STOP — Stimme wählen lassen.**
- [ ] **Step 2: VO generieren + normalisieren**: `raw.mp3` + `npm run episode:voice -- 001 --force --max-pause 0.35` (ggf. `--atempo`), prüfen `vo.mp3` Dauer ≤ 30,05 s; `content/voice.md` aktualisieren.
- [ ] **Step 3: Captions**: `npm run episode:captions -- 001`; `node -e` prüft Seitenzahl/Wörter; Stichprobe: letzte Seite endet vor 30 s. **STOP — G3-Präsentation (VO-Link/-Datei + Dauer) und auf „ok“ warten.**

---

### Task 11: Timeline, Build, Loop-QA → **G4-Gate**

**Files:**
- Create: `episodes/001-.../work/episode.json`, `final.mp4` (lokal, nicht committen), QA-Ausgabe
- Modify (nur falls Fehler): `work/plan.json`, Szenen-Props, `spoken.md`/VO (dann G1/G3 erneut)

- [ ] **Step 1: Timeline bauen**: `npm run episode:timeline -- 001 --force` → `work/episode.json`; prüfen: 13 Shots (12 + Loop-Back), letzter Shot `loopBack: true`, `scene.frozenFrame: 0`, Start/Ende contiguous, letzte Endzeit = 30.0 s, `S01` beginnt bei 0.00, Loop-Back 0.80 s.
- [ ] **Step 2: Build**: `npm run episode:build -- 001 --force` → Render, Mix, `qaFile` (1080×1920, 30 fps, h264/aac 48k, −14 LUFS ±1, TP ≤ −1), `checkLoopSeam` (SSIM ≥ 0.99, letzte 100 ms nicht still). Bei Fehler: Ursache beheben (Szenen-Props, Musik-Länge, Lautheit, VO-Länge), nicht QA umgehen.
- [ ] **Step 3: Sichtprüfung G4**: `final.mp4` im Player/Remotion-Output prüfen (Frame 0 vs. letzter Frame, Caption-Lesbarkeit, keine abgeschnittenen Texte, echte Zahlen stimmen mit `work/evidence/` überein, Loop-Naht). QA-Zusammenfassung + Dateipfad dem Menschen zeigen. **STOP — auf G4-„ok“ warten. G5-Release erst, wenn der Mensch den YouTube-Kanal angelegt und `channelId` eingetragen hat und „go“ sagt.**

---

### Task 12: Wiki-Learnings, Abschlussprüfung, Security-Review, Commit & Push

**Files:**
- Create: `wiki/hybrid-scene-shorts.md` (geteiltes Lernen: Capture+Remotion-Szenen, Loop-Freeze, Loop-Seam-QA, englisches Caption-Setup)
- Modify: `wiki/index.md` (+ Link), `wiki/log.md` (neuester Eintrag oben)
- Create: `channels/deepbuildlab/docs/wiki/production-pipeline.md` (kanalspezifisch: Pipeline, Gates, Evidenz-Messung, Audio-Beschaffung, Gelerntes aus 001)
- Modify: `channels/deepbuildlab/docs/wiki/index.md`, `docs/wiki/log.md`
- Modify: `channels/deepbuildlab/README.md` (finale Scripts/Stand), root `README.md` falls Abweichungen

- [ ] **Step 1: Wiki-Seiten schreiben** (OKF-Frontmatter wie bestehende Seiten: `type`, `title`, `description`, `status: draft`, `generated: { by: "claude-code/deepseek-flash", at: <RFC3339> }`, `sources` mit `repo:`-Pfaden; Links relativ/absolut nach OKF). Keine Duplikate in Skills/Prompts.
- [ ] **Step 2: Vollständige Prüfungen ausführen**:
  - `npm run check` (typecheck + vitest + wiki:check) → alles grün; Ausgabe prüfen, dass Deep Build Lab enthalten ist.
  - Link-Check: `node .cache/link-check.mjs` → 0 broken.
  - `npm run dashboard` nicht nötig; Discovery-Check aus Task 1 wiederholen.
  - `git status --short` prüfen: nur gewünschte Dateien; keine `.secrets/`, `.chrome-profiles/`, `build/`, `.cache/`, `node_modules/`, `final.mp4`, Roh-PNGs, fremde geänderte Dateien.
- [ ] **Step 3: Security-Review + Audit-Gate**:
  - `git diff --stat` + gezielter Blick auf alle neuen Dateien (keine Tokens, Keys, privaten Pfade/Namen in committed Dateien; Look-Preview im `.cache` bleibt ungetrackt).
  - Security-Review ausführen (Skill `security-review` bzw. manueller Review der Änderungen), Findings beheben.
  - `git add` **explizit** nur die eigenen Pfade (`docs/superpowers/specs/2026-12-21-deepbuildlab-design.md`, `docs/superpowers/plans/2026-12-21-deepbuildlab.md`, `channels/deepbuildlab/...`, root `package.json`, root `README.md`, `wiki/...`) — `git add -N`/Pfadliste, nie `git add -A`.
  - `git commit` auf `main` mit Nachricht `feat(deepbuildlab): add channel skeleton, Pine & Paper pipeline and episode 001`, Trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`.
  - `node .claude/hooks/security-audit-gate.mjs --pass` (nach dem Commit, bindet an HEAD) und `git push`.
- [ ] **Step 4: Abschlussbericht**: was gebaut, Testergebnisse, Gate-Status (G1–G4), offene Punkte (YouTube-Kanal anlegen, `channelId` eintragen, G5-Release, 48-h-Zahlen), Link auf final.mp4 (lokal), Wiki-Einträge.

---

## Self-Review Notes

- Spec-Abdeckung: Skeleton (§9), Pipeline/Kopie (§10), Look/Motion (§6), Stimme (§7), Name/Handle (§8), Testziele (§11), Pflege (§12) sind Tasks 1–12 zugeordnet. G5-Release/Social-Accounts sind bewusst nicht Teil (Human-in-the-loop, Kanal noch nicht angelegt).
- Bedienung: `channels/deepbuildlab` nutzt Root-`channel.json` (Factory-Vertrag), deshalb zeigt `tools/channel/config.mjs` auf das Repo-`channels/` statt auf ein verschachteltes Studio-Verzeichnis.
- Audio-Loop: Musikbett wird auf ≥ 35 s nahtlos loopbar beschafft und in der Episodenlänge gebunden (bestehende Mix-Logik `apad/atrim`), kein Fade-out am Ende.

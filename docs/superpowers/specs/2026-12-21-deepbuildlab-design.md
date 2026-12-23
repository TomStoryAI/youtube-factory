# Deep Build Lab — Design (Kanal, Format, erste Test-Episoden)

**Stand:** 2026-12-21 · **Status:** Entwurf v3 — Name & Handle entschieden (**Deep Build Lab / @deepbuildlab**), Look „Pine & Paper“ (V2) — wartet auf Freigabe durch den Menschen
**Repo:** `<repo>` (YouTube Factory Monorepo)
**Scope:** Neuer Test-Kanal `channels/deepbuildlab/` + erste Test-Episode(n). Kein Refactoring geteilter Pakete.

---

## Nachtrag 2026-12-23: Neustart

Entscheidungen des Menschen; sie gehen dem Text darunter vor:

- Alte Folge 001 komplett verworfen. Neues Thema: Best Practices für Agentic Coding, zuerst
  Claude Opus 5.6.
- Stoff kommt aus der Video-Factory und der Spielefactory, dazu wann man DeepSeek und wann
  Claude nimmt.
- Moderne Animation statt Textkarten. Sprache bleibt Englisch.
- Kanal im eigenen YouTube-Konto anlegen, mit Playwright.

Umsetzung (Vorschlag des Agenten, Freigabe bei G1/G2):

- Eine animierte Figur, der Tiefseetaucher, ersetzt „keine Figur“. Der Look „Deep Dive“ ersetzt
  „Pine & Paper“ (§6): `channels/deepbuildlab/content/bible/look.md`.
- Neuer Szenentyp `story` in `packages/pipeline/episodes/scenes.ts`, gezeichnet im Kanal.
  Verworfen: Blender (langsamer, Lastgrenze) und generierte Bilder wie bei Walter (keine
  Bewegung).
- Der Kontaktbogen zeigt Clips statt Standbilder.
- YouTube bekommt ein eigenes Chrome-Profil (Port 9232) statt des geteilten auf 9222.

---

## 1. Absicht und Warum

**Deep Build Lab** (bis 21.12.2026 Arbeitstitel „DeepSeeker“) ist der nächste Test-Kanal im Portfolio: ein **echter Tech-Kanal ohne Gesicht und ohne Figur**, der zeigt, **wie wir mit DeepSeek arbeiten** — Claude Code mit DeepSeek, Kontext, LLM-Wiki, Token-Nutzung, Coding-Workflows und Best Practices, dazu Generatives wie Blender. Zwischendurch Allgemeinfakten über LLMs, solange sie genau dieses Arbeiten besser machen.

Warum jetzt: Die Pipeline aus Wissens-Walter ist erprobt, der Name **„Deep Build Lab“** und der Handle **`@deepbuildlab`** sind frei (HTTP-Check 21.12.2026) und enthalten keine fremden Marken („DeepClaude“ wurde verworfen, weil es Claude- und DeepSeek-Marken mischt; `@deepclaude`, `@deepseeker`, `@deepestseeker` sind belegt). Das Thema ist unsere eigene tägliche Arbeit — glaubwürdiger als recherchierte Allgemeinfakten. Wir testen, ob ein schnelles, belegtes Tech-Short-Format beim Publikum ankommt, bevor wir weiter in Accounts oder Monetarisierung investieren.

**Leitsatz:** Jede Folge zeigt *einen* echten Ausschnitt aus unserer DeepSeek-Arbeit, *eine* Erkenntnis und *einen* Loop.

## 2. Ziele / Nicht-Ziele / Anti-Ziele

**Ziele**
- Kanal-Skeleton `channels/deepbuildlab/` nach Wissens-Walter-Vorlage (ohne Figur), `channel.json` mit `slug: "deepbuildlab"`, `handle: "@deepbuildlab"`, alle Plattformen `status: "todo"`, Dashboard-Tab erscheint automatisch.
- Erste Test-Episode (`001`) komplett durch die Pipeline: Skript, Quellen/Evidenz, Szenen/Captures, Voice, Captions, Timeline, Build, QA — mit menschlichen Gates G1–G5.
- Insgesamt **1–3 Test-Shorts** nach demselben Template, Erfolgsziele vorab festgeschrieben, 48-h-Auswertung.
- Gelerntes zurück ins Wiki: geteilt nach `wiki/` (+ `wiki/log.md`), kanalspezifisch nach `channels/deepbuildlab/docs/wiki/`.

**Nicht-Ziele (in diesem Schritt)**
- Kein Refactoring in gemeinsame Pakete, keine Workspace-Umstellung, kein Deduplizieren von Wissens-Walters `src/`.
- Keine automatische Konto-/Kanal-Anlage — Accounts legt der Mensch von Hand an (siehe `wiki/channel-automation.md`).
- Keine Figur, kein Gesicht, kein Maskottchen, keine Charakter-Referenzbilder.
- Kein Longform, keine Produkte, keine bezahlte Werbung vor den ersten Testergebnissen.
- Instagram/TikTok bleiben auf `todo`, bis eigene Accounts existieren; Launch ist YouTube-Shorts-first.
- Alle Kanalarbeit liegt ausschließlich unter `channels/<slug>/` (die alten Root-Ordner wurden entfernt).

**Anti-Ziele**
- Kein generischer „Top 5 AI Tools“-/Hype-Kanal, keine erfundenen Benchmarks oder Prozentzahlen. Zahlen nur aus echten Messungen im Repo oder mit Quelle; Anekdoten als „in my test / on my repo“ kennzeichnen.
- Keine DeepSeek-Logos oder offizielle Anmutung; Beschreibung enthält „Unofficial. Not affiliated with DeepSeek.“
- Keine Secrets, Tokens, privaten Pfade oder Namen in Captures/Texten; keine Uploads ohne menschliches „go“.
- Keine langen Intro-/Outro-Texte, keine Serien-Lore, kein „Part 2 von 3“.

## 3. Zielgruppe, Sprache, Positionierung

- **Zielgruppe:** Entwickler, Vibe-Coder und technische Builder, die Claude Code/DeepSeek nutzen oder nutzen wollen und Kontext, Tokens, Repo-Wissen und Workflows besser verstehen wollen. Kein Anfänger-Tutorial im klassischen Sinn, sondern „so mache ich es wirklich“ mit nachbaubarem Takeaway.
- **Sprache:** **Englisch** (global). Die Zielgruppe arbeitet international auf Englisch, der Markt ist ein Vielfaches von DACH, das Thema „Claude Code + DeepSeek“ ist dort heiß. Deutsch ist eine spätere Option (eigener Schnitt), nicht Teil des Launchs.
- **Positionierung:** „Deep Build Lab — deep dives into how we actually build with DeepSeek.“ Kein Nachrichtenkanal, kein Release-Notes-Vorleser; Erfahrung + Evidenz aus diesem Repo.

## 4. Format

- **Länge:** **25–40 s** inkl. 0,8 s Loop-Back; Ziel **30–35 s**; harte Obergrenze 40 s (Pipeline-Limit für Deep Build Lab: `targetDuration` 25–40 s, 8–18 Shots).
- **Wahrer Loop (harte Regel, wie Wissens-Walter):** Bild und Ton. S01 öffnet bei Scale 1,0 (`zoomIn`), Timeline hängt 0,8 s Loop-Back auf das S01-Pick (`static`) an, Frame 0 bleibt captionsfrei, letzter Frame = erster Frame. Letzte Zeile greift den Hook auf und läuft direkt in die erste Zeile; Musikbett als nahtloser Loop, kein Fade-out, kein Dead Air.
- **Beat-Skelett (Ziel 32 s):**
  1. **0,0–2,5 s Hook:** Behauptung/Warnung/Zahl, ≤ 8 Wörter (max. 10), Bildtext = Sprechtext = erste Caption-Zeile, echter Screen/Evidenz-Frame, Sound-Hit bei 0,0 s.
  2. **2,5–8 s Evidenz:** echter Ausschnitt (Terminal-/Claude-Code-Lauf, Code, Token-Zahl, Dashboard) — „das ist passiert“.
  3. **8–18 s Mechanismus:** animierte Remotion-Erklärung (Terminal-Typing, Token-Balken, Kontext-Fenster, Diagramm), ein Gedanke pro Shot.
  4. **18–26 s Payoff/How-to:** konkreter Befehl, Workflow, Einstellung oder Ergebnis, das der Zuschauer nachmachen kann.
  5. **26–32 s Loop-Zeile:** Pointe + wörtlicher Rückgriff auf den Hook, letztes Bild zurück auf S01.
- **Tempo:** Schnitt alle 1,2–2,5 s, nie > 2,5 s statisch; das ist der wesentliche Unterschied zu Pumper Papst (44–104 s, ruhigere Ölbilder). Jeder Shot trägt genau eine Idee, kein hektisches Flackern.
- **Captions:** eingebrannt, wortgenau, GROSSBUCHSTABEN, 4-Wort-Gruppen; unteres Viertel für Captions, rechte 12 % ruhig (UI-Safe-Zone); Keyword-Overlays in Akzentfarbe, nie gleichzeitig mit Captions in derselben Zone.
- **Serien-Signatur:** „DEEPSEEKER · 001“ als kleines Mono-Label, kein Intro. Jede Folge eigenständig, kein Vorwissen nötig.

### Themen-Pfeiler (Episoden-Auswahl)
1. **Context & Tokens:** was Kontext frisst, messen, kürzen, `/compact`, Subagents, Prompt-Größe.
2. **Claude Code × DeepSeek:** Setup, Modellwahl/Routing, Kosten, Limits, Config, was funktioniert und was nicht.
3. **LLM-Wiki:** Repo-Gedächtnis, OKF-Wiki, Abrufen statt Prompt-Ballast.
4. **Coding-Handwerk & Best Practices:** Plan, kleine Diffs, Tests, Verifikation, Hooks, Security-Gate.
5. **Generatives mit DeepSeek:** z. B. Blender-Szenen/Skripte, Tools, Automatisierungen — nur mit echtem Artefakt.
6. **LLM-Grundlagen:** Tokenizer, Kontextfenster, warum Modelle vergessen — immer mit „so nutzt du es“.

Jede Episode braucht: **echte Evidenz + einen Takeaway + eine Loop-Zeile**. Testfrage: *Macht das unsere Arbeit mit DeepSeek besser?* Wenn nein, keine Episode.

**Erste Kandidaten (Themen, finale Wahl + Faktencheck bei G1):**
- 001 — „Your CLAUDE.md is eating your context“ / „Give DeepSeek a wiki, not a bigger prompt“ (LLM-Wiki statt Prompt-Ballast; echte Token-Messung nötig).
- 002 — „Same task, 3× fewer tokens“ (Vorher/Nachher-Messung aus dem Repo; nur mit echten Zahlen).
- 003 — „DeepSeek wrote this Blender scene“ (Generatives mit echtem Artefakt, Workflow + Grenzen).

## 5. Hooks

**Muster (jeweils ≤ 8 Wörter auf dem Bild, gesprochen identisch):**
- Fehler-/Kostenwarnung: „You're wasting 40% of your context.“ (nur mit Messung)
- Konträre Behauptung: „Stop writing a bigger CLAUDE.md.“
- Ergebnis zuerst: „DeepSeek built this Blender scene. One prompt.“
- Konkrete Zahl: „12,000 tokens for one quick fix.“ (nur mit Messung)
- Direkter Befehl: „Give DeepSeek a wiki. Not a bigger prompt.“
- Vorher/Nachher: „Same task. Three times fewer tokens.“ (nur mit Messung)

**Verboten:** Begrüßung, „In this video“, „Did you know“ ohne Bezug, „revolutionary/ultimate/game-changer“, reine Frage-Hooks (nur wenn kein stärkerer Hook existiert), „Part X“, unbewiesene Zahlen.
**Vor G1:** Hook-Brief `work/hook.md` mit 3 Varianten, Recherche (Trends/ähnliche Videos/Eigene Zahlen) und Datum. Erster Ton = Hook (Keyboard-Clack/Error-Buzz/Success-Ding), erster Frame = These + Evidenz.

## 6. Look & Motion — „Pine & Paper“ (Weg C — Hybrid, lebendiger als Pumper Papst)

**Konzept (V2, vom Menschen angeregt; ersetzt den verworfenen dunklen „Deep Signal“-Entwurf):** Pysios Wärme, erwachsen angezogen. Ein echter Tech-Kanal ohne Figur und ohne Gesicht, aber in der Bildsprache des Pysio-Universums: Papiercreme, warme Sepia-Tuschekonturen, flache Cel-Farben, Aquarell-/Gouache-Himmel, runde Fensterform und ein Augenzwinkern. Verspielt im Strich, präzise im Inhalt. Kein dunkles Standard-Terminal, kein Neon, keine lila KI-Gradienten, keine DeepSeek-Markenfarben/-Logos, kein Maskottchen.

**Von Pysio übernommen:** Palette (Papier, Tusche, Tannengrün, Karottenorange, Goldgelb, Schalrot, Schneeblau), Tuschekonturen mit variierender Stärke und leichter Unregelmäßigkeit, flache Cel-Flächen statt Glanz, Papierkörnung, runde Fenster als Rahmen-Motiv, Marker- und Sticker-Details, kleine Doodles (Sterne, Pfeile, Notizzettel mit Klebeband). **Bewusst weggelassen:** Schneemann/Figur, Kindlichkeit, zu viele Verspieltheiten; der Inhalt bleibt ernst, technisch und belegt.

| Rolle | Hex | Einsatz |
|---|---|---|
| Papier | `#F3E7C9` | Seiten-/Szenenhintergrund |
| Papier hell | `#FBF6EA` | Karten, Caption-Boxen |
| Tusche | `#2B2118` | Konturen, Text, harte Cel-Schatten |
| Tannengrün | `#2F5D3A` / `#1E3D2A` | Terminal-Panels, „echt“-Tags, ruhige Flächen |
| Karottenorange | `#F08A24` | Primärakzent, Kosten, Highlights |
| Goldgelb | `#F2C14E` | Marker, Notizen, Callouts |
| Schalrot | `#D6412E` | Fehler, Loop-Tag, Warnungen |
| Schneeblau | `#A9C4D8` / `#BCD8E8` | Himmel, Diagramme, Schatten |

- **Typografie:** Display & Captions `Bricolage Grotesque` 700–800 (freundlich, leicht schräg, uppercase); Fließtext `Figtree`; Code/Labels/Zahlen `JetBrains Mono` (via `@remotion/google-fonts`).
- **Marken-Anker (statt Figur):** rundbogiger „Fensterrahmen“ um das 9:16-Video (runde obere Ecken, Tusche-Rahmen, versetzter tannengrüner Schatten), runder Marken-Anhänger mit drei Tusche-Chevrons und Karottenpunkt, vertikale Tiefen-Skala (Depth Gauge) am linken Rand, Label `DEEPSEEKER · 001`, Papierkörnung + Tusche-Doodles, Sticker-Chips.
- **Hybrid-Regel:** mindestens ~50 % echte Evidenz pro Episode (Screenshots/Clips aus echten Läufen, Code, Dashboard, Messwerte), Rest animierte Remotion-Szenen. Echte Screens werden als flache Cel-Panels inszeniert (tannengrünes Terminal, Tusche-Rahmen, versetzter Schatten); Animation bleibt Papier und Farbe (Marker, Stempel, Balken, Pfeile, Terminal-Typing, Token-Zähler, Kontext-Balken, Split-Screen, Diagramm). Keine erfundenen Screens; echte Screens reproduzierbar aufnehmen und redigieren (Secrets, Tokens, private Pfade/Namen, Chrome-Profile).
- **Captions:** Bricolage Grotesque 800, uppercase, 4-Wort-Gruppen, als Papier-Caption-Boxen mit Tusche-Rahmen und hartem Schatten; unteres Viertel frei, rechte 12 % ruhig; Schlüsselwörter auf Karottenorange/Goldgelb.
- **Motion & Sound (lebendig):** Punch-ins auf Codezeilen, Typewriter-Output, hochzählende Zahlen, sich füllende Kontext-Balken, Split-Screens, Kinetic-Type-Pops, harte Schnitte alle 1,2–2,5 s; SFX Keyboard-Clack, Error-Buzz, Success-Ding, Whoosh, kurzer Glitch; Musik: treibender minimaler Tech-Beat, nahtlos geloopt. Nicht chaotisch: ein Gedanke pro Shot, klare Lesbarkeit.
- **Audio-Beschaffung (Builder-Call):** Die bestehenden Bibliotheken (Orgel/Chor) passen nicht. Deep Build Lab bekommt eigene Assets unter `content/library/audio/` (Tech-Beat + SFX): bevorzugt mit ElevenLabs generiert (Music/Sound Effects) oder CC0/royalty-free beschafft; Herkunft/Lizenz je Datei in `content/library/audio/SOURCES.md`, Freigabe bei G4.
- **Wenn echte Live-Clips technisch nicht sauber gehen:** echte aufgezeichnete Outputs/Logs (Text) in der Terminal-Szene abspielen und als echten Lauf kennzeichnen — niemals erfundene Ausgaben.
- **Referenz-Mockup:** `.cache/deepbuildlab-look-preview.html` (lokal, nicht committen); Look-Bibel im Kanal unter `content/bible/look.md`.

## 7. Stimme

- **Stimme:** synthetische ElevenLabs-Stimme (neue Voice-ID, **nicht** Elderbark `2HmIg4yvRgcH2ZDgiwGz`, **nicht** Rainer Dubois `1R5QO3JCMyxptmE5d2S1`), Englisch, energischer Tech-Erzähler ~165–180 Wörter/Min, klar, trocken-pointiert, kein Hype-Schreien. Auswahl per Audition bei G3 (2–3 Kandidaten), `eleven_v4`, Dokumentation in `content/voice.md`.
- **Builder-Call:** Die Test-Shorts nutzen fest die synthetische ElevenLabs-Stimme; Aufnahme-/Import-Tooling für eine menschliche Stimme wird nicht gebaut. Falls der Mensch doch seine eigene Stimme will, sagt er es vor G3 — dann wird G3 ein Aufnahme-Gate.
- **KI-Kennzeichnung:** synthetische Stimme/Inhalte → YouTube „Altered/synthetic content“ = Ja; IG/TikTok KI-Label, sobald verbunden.

## 8. Name & Handle (entschieden)

**Vom Menschen gewählt (21.12.2026):** **Deep Build Lab** mit Handle **`@deepbuildlab`**. Geprüft am 21.12.2026 per HTTP-Status auf `youtube.com/@<handle>`: 404 = frei, 200 = belegt (bekannte belegte Handles wie `@pumperpapst`, `@wissenswalter`, `@deepclaude`, `@deepseeker`, `@deepestseeker` liefern 200). Ein 404 ist keine Reservierung — vor dem Anlegen im YouTube-Studio nochmal prüfen; Backup-Handle `@deepbuildlabhq` ist ebenfalls frei (404).

- **Gewählt:** `Deep Build Lab` / `@deepbuildlab` — Name und Handle identisch, keine fremden Marken im Namen, sagt was der Kanal tut (tief eintauchen und wirklich bauen).
- **Verworfen:** `DeepClaude` (`@deepclaude` belegt; mischt Claude- und DeepSeek-Marken → Impersonation-/Markenrisiko), `DeepSeeker` / `DeepestSeeker` (`@deepseeker`, `@deepestseeker` belegt; zudem näher an der DeepSeek-Marke), `Ink & Seek`, `Ink & Token`, `Context Smith` (gute Ideen, aber der Mensch hat Deep Build Lab gewählt).
- **Slug / Ordner:** `deepbuildlab` / `channels/deepbuildlab/`.
- **Logo:** runder Marken-Anhänger mit drei Tusche-Chevrons und Karottenpunkt, kein DeepSeek-Logo. Bio/Description mit Unoffiziell-Hinweis: „Unofficial. Not affiliated with DeepSeek.“

## 9. Kanal-Skeleton (`channels/deepbuildlab/`)

Nach Freigabe des Designs, vor Episode 001:

```text
channels/deepbuildlab/
  channel.json            slug "deepbuildlab", name "Deep Build Lab", handle "@deepbuildlab", Plattformen status "todo"
  README.md               Aufbau, Episode-Pipeline, Gates, Verweis auf Wiki
  content/bible/look.md   Look-Bibel (Palette, Typo, Motion, Hybrid-Regel, Redaction)
  content/voice.md        Voice-Bibel (Zielprofil, Audition, Voice-ID, TTS-Tags)
  content/comments/voice.md  Kommentar-Ton (englisch, hilfsbereit, kein Hype)
  content/library/audio/  Musik/SFX (neu beschafft, Herkunft in SOURCES.md)
  docs/wiki/index.md      OKF-Root (okf_version "0.3"), verlinkt ../../../../wiki/index.md
  episodes/               Episoden (001…)
  src/ tools/             Pipeline-Kopie aus Wissens-Walter, für Deep Build Lab angepasst
  package.json …          eigene Scripts, node_modules-Junction wie Wissens-Walter
```

- `channel.json`: `youtube: { handle: "@deepbuildlab", channelId: "", status: "todo" }`, `instagram: { account: "deepbuildlab", status: "todo" }`, `tiktok: { account: "deepbuildlab", status: "todo" }`, eigener `cdpPort` (z. B. 9231, nicht 9222/9230) und `profileDir` unter `.chrome-profiles/deepbuildlab`. Sobald der Mensch den YouTube-Kanal von Hand angelegt hat: `channelId` eintragen, `youtube.status: "done"`; Dashboard-Tab erscheint ohne Codeänderung.
- Root-`package.json`: `typecheck`/`test` um `channels/deepbuildlab` erweitern, damit `npm run check` den neuen Kanal einschließt; `wiki:check` prüft das neue Kanal-Wiki mit (falls nötig erweitern).
- Wiki-Link aus `docs/wiki/index.md` auf das geteilte Wiki: `../../../../wiki/index.md` (vier Ebenen hoch von `channels/deepbuildlab/docs/wiki/`).

## 10. Pipeline (Kopie von Wissens-Walter, kein Shared-Refactor)

- **Basis:** `channels/wissens-walter/` (gleiche Factory-Struktur: `src/`, `tools/`, `package.json`, Remotion-Render, Captions, Timeline, QA, Upload-Tools). 1:1 kopieren, dann für Deep Build Lab anpassen; keine Änderungen an Wissens-Walter oder gemeinsamen Paketen.
- **Neue/angepasste Bausteine:**
  - **Capture-Workflow:** echte Screenshots/Clips/Outputs aus realen Läufen sammeln (`work/captures/`), redigieren, als Shot-Quelle nutzen; Redaktions-Checkliste (Secrets, Tokens, Pfade, Namen, Profile).
  - **Remotion-Szenen:** `TerminalScene` (Typewriter auf echten Output), `CodeScene` (Diff/Highlight), `MetricScene` (Token-Zähler, Kontext-Balken), `DiagramScene`, `SplitScene`, `TitleCard`/Loop-Frame — statt der Gemini-Charakterbilder. Bild-Shots bleiben für echte Screenshots und ggf. generierte Artefakte (z. B. Blender-Render).
  - **Schema/Plan:** Shots als `image` (Capture/Artefakt) oder `scene` (Remotion-Komponente + Props); `targetDuration` 25–40 s, 8–18 Shots, 0,8 s Loop-Back, Captions wie gehabt. Keine Figur, keine Charakter-Referenzen.
  - **QA:** bestehende Checks (Dauer, Loop Frame 0 = letzter Frame/SSIM, Audio-Naht, Captions, Safe-Zones) + Redaction-Scan auf Secrets/private Pfade in sichtbarem Text.
- **Menschliche Gates (wie Wissens-Walter):**
  - **G1** Hook + Skript + Quellen/Evidenzplan (echte Messung/Lauf benannt) → Freigabe
  - **G2** Visuelle Assets: Captures (redigiert) + Szenen-Vorschau/Kontaktbogen → Picks/Freigabe
  - **G3** Voice: Audition/Voice-Take → Freigabe
  - **G4** Cut: finaler MP4 + QA-Report → Freigabe
  - **G5** Release: ein „go“ lädt alle verbundenen Plattformen hoch (Launch: YouTube; IG/TikTok erst mit Accounts)
- **Einmalige Episode 001:** zuerst End-to-End mit den üblichen Dateien (`content.md`, `work/hook.md`, `work/sources.md`, `prompts.md`/Szenen-Spec, `spoken.md`, `upload.md`, `work/success.md` für vorab festgeschriebene Ziele) — erst danach Produktion der weiteren Test-Shorts.

## 11. Test-Shorts & 48-h-Erfolgsziele

- **Erste Serie:** 1–3 eigenständige Shorts, gleiches Template, unterschiedliche Hook-Muster (z. B. konträre Behauptung, Ergebnis zuerst, Vorher/Nachher). YouTube-Shorts-first; IG/TikTok nur, wenn Accounts verbunden sind (gleicher Master, ein „go“ für alle verbundenen Plattformen).
- **Vorab festgeschrieben in `work/success.md` (vor Release, nicht nachträglich senken):**
  - **48-h-Gate (Retention) aus `wiki/marketing-100k.md`:** YouTube **Avg. viewed ≥ 80 %**; TikTok **Completion ≥ 50 %** (wenn verbunden); Instagram **Shares ≥ 3 %** (wenn verbunden).
  - **48-h-Ziel YouTube (Seed-Verlassen):** **≥ 500 Views** und **≥ 10 Likes** in 48 h (entspricht Wissens-Walters View-/Like-Schwelle, nur früher gemessen).
  - **Entscheidung pro Short:**
    - Beide Gates bestanden → Template bestätigt: nächste Shorts im gleichen Muster, Cross-Posting/Booster prüfen.
    - Retention bestanden, Views < 500 → Packaging/Titel/Cover/erster Frame schärfen, Format behalten.
    - Retention < 80 % → **nur Hook / erste 2 s ändern**, Thema und Format behalten (max. 2 Iterationen).
  - **Serie nach 3 Shorts:** ≥ 2 von 3 bestehen das Retention-Gate → SCALE-Template (nächste 3 Shorts, IG/TikTok-Accounts aufsetzen, 61-s-Version prüfen). 1 von 3 → ITERATE (genau ein Faktor). 0 von 3 → Template/Hook-Konzept überdenken (Kanal-Entscheidung nach 4 Wochen/12 Folgen gemäß `wiki/format-strategy.md`).
- **Messung (Builder-Call):** YouTube-Analytics braucht `yt-analytics.readonly` (dem geteilten Token fehlt der Scope, siehe `wiki/hooks.md`). In der Testphase (1–3 Shorts) werden die 48-h-Zahlen **manuell in YouTube Studio** abgelesen und in `work/success.md` + Kanal-Wiki dokumentiert; kein neuer OAuth-/Analytics-Code, keine Änderung an `packages/factory` in diesem Schritt. Ein Deep Build Lab-eigenes OAuth mit Analytics-Scope wird erst nötig, wenn der Kanal skaliert und laufend automatisch gemessen werden soll.

## 12. Verbotene/gebotene Pflege

- Kein Commit von `.secrets/`, `.chrome-profiles/`, `build/`, `.cache/`, `node_modules/`, finalen MP4s, Rohbildern/Captures mit sensiblen Daten; Captures nur redigiert und nur wenn nötig.
- Vor jedem Abschluss: `npm run check` (tsc + vitest + wiki:check), Link-Check der Wiki-Links.
- Beim Commit/Push: Security-Review + `node .claude/hooks/security-audit-gate.mjs --pass`.
- Gelerntes: geteilt → `wiki/<seite>.md` + `wiki/log.md`; kanalspezifisch → `channels/deepbuildlab/docs/wiki/` (+ `log.md`). Nicht in Skills/Prompts duplizieren.

## 13. Verworfene Alternativen (Approaches)

- **Look A — nur echte Aufnahmen + Overlays:** maximal authentisch, aber ohne eigene visuelle Sprache und mit hohem Redaktions-/Capture-Risiko; wirkt schnell wie roher Screencast.
- **Look B — komplett in Remotion animiert:** sicher und reproduzierbar, aber wirkt wie ein Template und verliert den „echter Tech-Kanal“-Beweis.
- **Look C — Hybrid (gewählt):** echte Evidenz + animierte Erklärszenen; lebendiger als Pumper Papst durch kurze Länge, schnelle Schnitte, UI-Motion und Sound. Der erste Look-Vorschlag („Deep Signal“, dunkles Terminal-Navy/Cyan) wurde vom Menschen als zu generisch/„Claude-mäßig“ verworfen; gewählte Bildsprache ist **„Pine & Paper“** mit Pysio-Elementen (Papier, Tusche, Cel-Farben, runde Fensterform, Doodles).
- **Sprache DE-first / DE+EN:** verworfen für den Launch — die Dev-Zielgruppe und das Thema sind international; Deutsch bleibt optionaler späterer Schnitt.
- **Host-Figur / Maskottchen:** vom Menschen verworfen; Deep Build Lab ist eine Marke, keine Person.
- **Weitere Namen (verworfen):** `DeepClaude` (belegt + fremde Marken), `DeepestSeeker`/`DeepSeeker` (belegt bzw. zu nah an DeepSeek), `Ink & Seek`, `Ink & Token`, `Context Smith` (frei, aber nicht gewählt) — der Mensch hat **Deep Build Lab** gewählt.

## 14. Offene Punkte / was der Mensch entscheidet

1. **Handle:** **entschieden** — `Deep Build Lab` / `@deepbuildlab`. Anlage des YouTube-Kanals von Hand (Human-in-the-loop), danach `channelId` in `channel.json`; falls der Handle bis dahin vergeben ist, `@deepbuildlabhq` prüfen.
2. **Stimme:** synthetische ElevenLabs-Stimme ist Default (Builder-Call); eigene Stimme nur, falls vor G3 gewünscht. Finale per G3-Audition.
3. **Episode 001:** Thema/Hook-Freigabe bei G1; alle Zahlen vor Produktion mit echtem Lauf/Quelle belegen.
4. **Sprache:** Englisch ist Design-Standard; falls Deutsch gewünscht, vor G1 sagen.

## 15. Was der Builder selbst entscheidet

- Genaue Struktur der Remotion-Szenen und des Capture-Helfers, soweit das Design oben eingehalten wird.
- Konkrete Voice-ID-Kandidaten für die G3-Audition (nicht Elderbark/Rainer Dubois).
- Konkrete Musik-/SFX-Auswahl neu beschaffen (ElevenLabs-generiert oder CC0/royalty-free, Herkunft in `SOURCES.md`, nahtlos loopt).
- Welche der drei Episoden-Kandidaten zuerst gebaut wird, nach Evidenzlage bei G1.

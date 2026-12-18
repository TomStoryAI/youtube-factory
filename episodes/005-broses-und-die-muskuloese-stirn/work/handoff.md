# Handoff — Predigt 005 „Broses und die muskulöse Stirn" (Stand 2026-12-17, 18:40)

## Fertig

- **Ordner:** `episodes/005-broses-und-die-muskuloese-stirn/` (Titel „Broses und die muskulöse Stirn", Teil 3 von 3, Finale).
- **Skript V2:** 24 Shots, 169 Wörter, ~100 s. `spoken.md`, `script.md`, `plan.json`, `prompts.md` synchron.
  - Der Mensch hat das Konzept freigegeben („ansonsten is das schon sehr geil") und die Zeile
    „Und Gott sprach: ‚Iss Petersilie. Ein bisschen.'" gestrichen; Shot 12 (Gotteszene) wurde entfernt,
    alle Shots danach neu nummeriert (24 Shots, 169 Wörter).
  - Story: Hook „Nach dem Testo sind ihnen die Muskeln geschmolzen. Wie Butter in der Sonne." →
    fette, ungesunde Lappen → Kuscheltiere/Pfefferminze/Handkante helfen nicht → Broses' Idee:
    etwas Petersilie → „Zum ersten Mal half Grünzeug." → Rocky-Montage (Steintreppe, Steine,
    rohe Eier mit Petersilie, echtes Eisen, Beine) → Muskeln zurück, wieder auf Kurs → heilige
    Bodybuilder → muskulöse Stirn „Wie zwei Engelflügelchen." → Wheymen.
  - Callbacks: 001 „Wer Leg Day skippt, wird von Gott geskippt." (Shot 18); 002 Brosianer/
    Weightlifting-Gurlz, Rind/„Iss Rind. Viel Rind." als alte Lehre, Grünzeug (Shot 12); 003 Lappen,
    „Da hatte Broses eine Idee", „Erst die kleinen, dann die großen", „Stein für Stein", „Nur echtes
    Training macht echte Muskeln"; 004 Kuscheltiere, Pfefferminze, Handkante, „Alle waren wieder auf Kurs".
- **Plan/Prompts:** `npm run episode:check -- 005` → `plan ok: 005 (24 shots)`.
  - `targetDuration: 100`, `imageOptions: 1`, `musicGainDb: -16`.
  - Refs: `moses` (`content/bible/moses/01-front.png`, `03-profile.png`, `06-laughing.png`,
    `07-furious.png`, `08-hero.png`), `steine` (003 `picked/20.png`), `kuscheltiere`
    (004 `picked/06.png`, `07.png`, `08.png`), `spritze` (003 `picked/03.png`, derzeit von keinem
    Shot verwendet).
  - SFX im Plan: 01 `melt-splat` („Gooey Squish", CC0, −10 dB; 2026-12-18 ergänzt),
    08 `slap`, 10 `shimmer`, 15 `strain-groan`, 16 `iron-clank`, 18 `thunder`,
    24 `bass-drop` (−6 dB).
- **Bilder (G2 in Arbeit):** 6 von 24 generiert via Gemini-Web/CDP (`shotgen.mjs`):
  `work/shots/raw/01a.png` bis `06a.png`. **Noch nicht gepickt.**
  - Stand 2026-12-18: 01–05 visuell geprüft, passen. 06a zeigt Kuchen essende
    (aber eher muskulöse als fette) Bros, Kuscheltiere im Vordergrund und Broses
    im Hintergrund — Identität/Story-Abweichung prüfen (evtl. neu generieren).
  - Watcher erneut gestartet, generiert 07–24.
  - Kontaktbogen noch nicht gebaut (`npm run contact -- 005` nach den fehlenden Bildern).

## Tooling-Fix und Watcher

- `tools/gemini-cdp/shotgen.mjs`: Limit-Prüfung in `waitForImage` von `document.body.innerText`
  auf `main` + Overlays (`mat-snack-bar-container, .cdk-overlay-container`) umgestellt. Grund:
  Alte Gemini-Chats hießen „Limit erreicht" und standen in der Seitenleiste — das führte zu
  Fehlalarmen (Shot 01 war tatsächlich fertig, aber `shotgen` brach ab). Bild 01 wurde danach
  manuell über die Gemini-UI heruntergeladen.
  - Offene Schwäche: Ein echtes Limit erscheint offenbar als leere Antwort/Timeout (~6 min), nicht
    als Text in `main`; das eindeutige „Limit erreicht" steht ggf. nur in der Seitenleiste.
    Der Watcher behandelt daher jeden Fehler mit `/limit/i` (auch `"limit":false` im Timeout-JSON)
    als Limit und wartet 10 min — funktioniert, ist aber langsam.
- **Fix 2026-12-18:** „Gemini-Limit" bei Shot 06 war ein Fehlalarm — der
  `shotgen`-Timeout (360 s) war zu kurz (Bild war kurz danach fertig) und der
  Watcher prüfte `/limit/i` auf das Timeout-JSON mit `"limit":false`.
  `waitForImage`-Timeout jetzt 900 s, Watcher-Child-Timeout 20 min,
  Limit-Erkennung nur `Gemini image limit reached`, Statusfeld `limitShown`.
  Shot 06 aus dem offenen Chat gesichert (`.cache/dl-latest.mjs <ziel.png>`).
- Watcher-Skript `.cache/gen-005.mjs`, Log `.cache/gen-005.log`. Er überspringt vorhandene Bilder,
  generiert 06–24, versucht es bei Limit nach 10 min erneut, nutzt für Shots 21 und 24
  `SHOT_REFS_MAX=2` (Refs `steine` + `moses`), baut am Ende `npm run contact -- 005`.
  - **Vor dem PC-Neustart gestoppt** — es läuft kein Node-Watcher/`shotgen` mehr.
  - Fortsetzen: `node .cache/gen-005.mjs` (setzt bei Shot 06 fort; Chrome mit CDP-Port 9222 muss
    laufen und bei Gemini eingeloggt sein; ggf. Gemini-Tab öffnen mit
    `PUT http://127.0.0.1:9222/json/new?https://gemini.google.com/app`).
  - Gemini drosselt stark: ca. 2–3 Bilder pro Limit-Fenster, danach 10 min Warten.

## Nächste Schritte

1. Watcher starten / Bilder 06–24 generieren, Kontaktbogen `work/shots/contact.html` ansehen,
   Bilder prüfen (Identität, Szene, kein Text, 9:16; abgelehnte nach `raw/rejected/`).
2. Shortlist/Picks vom Menschen, `npm run pick -- 005 ...`, `node tools/build-picked-html.mjs 005`.
3. Stage 4 Voice (G3): Stimme `2HmIg4yvRgcH2ZDgiwGz`, Modell `eleven_v4`, **1 Take** (User-Standard),
   `spoken.md` als Text; `episode:voice -- 005 --force --max-pause 0.5 --atempo 1.00`.
4. Captions (`captions-from-elevenlabs.mjs`), Timeline, Build, QA, G4, Upload (G5) wie im Factory-Skill.
5. Hook-Sound (Schmelz-Splatsch) und ggf. weitere Sounds für die Rocky-Montage beschaffen/zuordnen.

## Wichtige User-Vorgaben für 005

- „die muskeln sind geschmolzen oder so" als Hook, danach fette/ungesunde Leute, die mit etwas
  Petersilie aufgepäppelt werden; Rocky-Finale; am Ende muskulöse **Engelflügelchen**.
- Mehr Lacher und Anklänge an die früheren Episoden; geiler Hook; ~100 Sekunden sind ok.
- „Und Gott sprach: ‚Iss Petersilie. Ein bisschen.'" ist raus.
- Erster Sound muss witzig sein; keine künstliche Pause vor „Wheymen." (aus 004 gelernt).
- Finale Teil 3 von 3 — keine „Teil 4 folgt"-Endcard.

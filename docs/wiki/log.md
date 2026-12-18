# Log

## 2026-12-18

**Release** Predigt 005 „Broses und die muskulöse Stirn" als **BROSES FINALE**
auf allen drei Plattformen veröffentlicht: YouTube
`https://www.youtube.com/shorts/LvgJW-kNfME` (public, oEmbed 200),
Instagram `https://www.instagram.com/pumperpapst/reel/DhGZ3fdIO1p/`,
TikTok `https://www.tiktok.com/@pumperpapst/video/7720716018695277846`.
Lesson: YouTube-Vorabprüfungs-Dialog „Trotzdem veröffentlichen" muss im offenen
Studio-Tab geklickt werden, sonst bleibt das Video privat →
[Ein Go für alle Plattformen](/factory/multi-platform-release.md) ergänzt.
`draft`.

**Konzept** Fortschrittsmeldung bei Bildgenerierung: Mensch „merke dir bei der
bildgenerierung mir immer zu sagen wie weit du bist" → in
[Gemini-Bilder über Nano Banana (CDP)](/factory/gemini-bilder.md) als Regel
ergänzt (bei jeder Statusmeldung: fertige Shots / gesamt, laufender Shot,
Retries, Rohbild-Pfad). `draft`.

**Konzept** [Charakter-Referenzen für kurze Geschichten](/factory/charakter-referenzen.md)
angelegt: Menschliches Feedback „stop wir brauchen hier nich viele referenzen.
lass uns unterschiedlich handeln. wenn es kurze geschichten sind wie gain und
able reichen MAXIMAL 2 referenzbilder pro char!!!" → Für kurze
Einzelgeschichten maximal 2 Referenzbilder pro Charakter (`01-front.png`,
`02-double-biceps.png`), kein 8-Posen-Bogen; 8 Posen nur für wiederkehrende
Serien-Figuren wie Broses. Predigt 006 (`Gain & Able`) auf 2 Referenzen pro
Charakter umgestellt. `draft`.

**Konzept** Parallele Gemini-Generierung abgesichert: `tools/gemini-cdp/cdp.mjs`
(Prüfung, Tab-Locks pro `port-targetId`, Auto-Fallback: neues Chrome-Fenster mit
eigenem Gemini-Tab im angemeldeten Chrome per CDP `Target.createTarget`
`newWindow: true`; Chrome-Start mit angemeldetem Profil, wenn keiner läuft),
`tools/gemini-cdp/check.mjs` (`npm run gemini:check`, `--ensure`), `gemini.mjs
gen` für Einzelbilder; `shotgen.mjs` nutzt das automatisch. Ein zweites Chrome
mit kopiertem Profil bleibt abgemeldet (Cookies-DB gesperrt, Google wertet die
Kopie als ausgeloggt). Grund: 005-Watcher und 006-Charakterreferenz
kollidierten im selben Gemini-Fenster.
[Gemini-Bilder über Nano Banana (CDP)](/factory/gemini-bilder.md) ergänzt,
`draft`.

**Konzept** View-Analyse der neuesten Predigt (004, 15,5 h alt) über alle
Plattformen: YouTube 24 Views (1,54 Views/h — höchster Start), Instagram 98
Views, 0 Shares (001: 1056 Views/33 Shares), TikTok 253 Views, aber nur 2,0 %
Likes (vorher 6,1–7,6 %). Befund: Reichweite ist da, Engagement/Hook nicht.
001 ist der Ausreißer und startet als einzige Folge mit direktem Gottesspruch
(„Gott sprach zu Noah: ‚Noah. Pump mir eine Arche.'"); 004 startet mit Bericht
(„Sein Volk betete eine goldene Spritze an."). YouTube-Retention („Stayed to
watch") ist mit `youtube.force-ssl` nicht abrufbar (403, braucht
`yt-analytics.readonly`). Neues Konzept
[Hook-Recherche und Hook-Bau](/factory/hooks.md) angelegt: Ablauf
Hook-Recherche vor G1, Hook-Formeln, recherchierte Trendwörter/-themen
(Dezember 2026), Newsjacking-Regeln, Checkliste und Hook-Brief-Vorlage.
`draft`, warten auf menschliche Bestätigung.

## 2026-12-17

**Konzept** [Sounddesign in der Factory](/factory/sound-design.md) angelegt:
menschliches Feedback zu Predigt 004 im Originalwortlaut (erster Sound
`boing` ist doof; beim Sprung ein witziges „yaaaa", im zweiten Bild ein doofes
„Huh?"), Regeln für Hook- und Aktions-Sounds sowie die Beschaffung über
Openverse/Freesound. Predigt 004 V5 nutzt `kiss` (Shot 01), `huh` (Shot 02),
`yaaa` + `man-kick` (Shot 04). `draft`, warten auf menschliche Bestätigung.
**Konzept** [Sounddesign in der Factory](/factory/sound-design.md) ergänzt:
Feedback „perfection but the wheymen is cut out just have it in one sample and
shorten the end a bit" → `bass-drop` von +0.2 s auf +0.75 s verschoben, damit
„Wheymen." ungestört klingt; Endcard/Video auf 53,5 s gekürzt (V6). Danach:
künstliche 2-s-Pause vor „Wheymen." entfernt („warum ist das so auf kurs
wheymen sofort") — VO wieder ungeschnitten (47,43 s), Wheymen bei 46,8–47,6 s,
Shot 18 ab 46,8 s, `bass-drop` 47,55 s, Endcard 48,2–51,5 s, Video 51,5 s (V7).
`draft`.
**Konzept** [Sounddesign in der Factory](/factory/sound-design.md): Feedback
„jetzt noch den stöhnsound weg. und dafür n albernes weinen bei die brosianer
weinten" → `kiss` (Shot 01) entfernt, neuer Cue `cry` („Crying Male", 1,9 s)
bei Shot 14 „Die Brosianer weinten." (V8). Korrektur: Der „Stöhnsound" war
`huh` (Frauenstimme bei Shot 02) — entfernt, `kiss` wieder bei Shot 01; `cry`
auf Wunsch „noch so 10db leiser" → −20 dB (V9). `draft`.
**Konzept** Mensch gab Predigt 004 frei („perfection."): [Sounddesign in der
Factory](/factory/sound-design.md) auf `stable` gesetzt (`verified` human:owner).
Die Lessons sind in den Factory-Skill übernommen (Sounddesign-Hook-Regeln,
Wheymen ohne Splice, Bass-Drop nach dem Wort, Overlays nur in `episode.json`,
Nano-Banana-Schimmer in `shotgen.mjs`, Lernschleife pro Video).

**Konzept** Predigt 004 auf allen drei Plattformen veröffentlicht („ok lade
episode 004 jetzt auf alle quellen hoch"): YouTube „Broses und die unheilige
Spritze | Predigt 004" (Titel vom Menschen vorgegeben, „broses und die
unheilige sprite"), Instagram Reel, TikTok. [Ein Go für alle Plattformen](/factory/multi-platform-release.md)
um den YouTube-Studio-Befund ergänzt (Uploader ließ Video zunächst „Privat",
Dialog-Klick nötig; Dialog überschreibt API-Titeländerungen). `draft`.

**Konzept** Korrektur auf Wunsch des Menschen („du hast dinge im skill
hinterlegt anstatt sie einfach ins wiki zu legen"): Die heute in
`.claude/skills/pumper-papst-factory/SKILL.md` eingetragenen Lessons wurden aus
dem Skill entfernt (Skill wieder auf Stand HEAD) und ins Wiki verschoben:
[Sounddesign in der Factory](/factory/sound-design.md) (ergänzt),
[Gemini-Bilder über Nano Banana (CDP)](/factory/gemini-bilder.md) und
[Timeline, Overlays und episode.json](/factory/timeline-und-overlays.md) (neu,
`draft`); [Factory-Lessons pflegen](/factory/lessons.md) hält die Regel fest,
dass Lessons ins Wiki gehören. `draft`.

## 2026-12-16

**Konzept** Factory-Wissen ins Wiki aufgenommen: [Ein Go für alle Plattformen](/factory/multi-platform-release.md)
(ein G5-„go“ lädt YouTube, Instagram und TikTok nacheinander hoch und
berichtet Links für alle drei), [TikTok-Release](/factory/tiktok-release.md)
(QR-Login, Caption erst nach Upload-Ende, KI-Label, Prüfstatus),
[Kommentare auf eigenen Videos](/factory/own-comments.md) und
[Factory-Lessons pflegen](/factory/lessons.md). Alle `draft`, warten auf
menschliche Bestätigung.
**Konzept** Promo-Erfolg in [Entscheidungsprotokoll 2026-12-16 — Batch 02](/decisions/2026-12-16-batch-02.md)
festgehalten: c-2026-12-16-13 („Der Geist ist willig. Die Brust ist williger.")
auf dem Gym-Video von @Karimeals wurde vom Creator positiv beantwortet
(„Deine Worte sind Musik in meinen Ohren 👂 🎶"); unsere Antwort „Und deine
sind wie Whey in meinem Bizeps! :D" ist gepostet. [Skript-Treue](/rules/skript-treue.md)
führt den Kommentar jetzt als erfolgreiches Beispiel. `draft`.
**Konzept** Entscheidungsprotokoll [2026-12-15 — Batch 01](/decisions/2026-12-15-batch-01.md)
angelegt: neun von zehn Vorschlägen abgelehnt („passte nicht"), einer
angenommen. Neue Regel [Erst das Video, dann der Witz](/rules/erst-das-video.md)
aus den Lessons abgeleitet. Beide `draft`, warten auf menschliche Bestätigung.
**Konzept** Neue Regel [Zielauswahl](/rules/target-selection.md): nur
deutschsprachige Ziele, Mix aus Gym und allgemeiner deutscher Comedy,
Kommentar-Erfolg laufend über `promo:stats` prüfen. `draft`.
**Konzept** Entscheidungsprotokoll [2026-12-16 — Batch 01](/decisions/2026-12-16-batch-01.md)
angelegt: c-2026-12-16-08 angenommen und gepostet, sieben abgelehnt.
[Erst das Video, dann der Witz](/rules/erst-das-video.md) um das zweite gute
Beispiel und die Regel „kurz und pointiert" ergänzt. `draft`.
**Konzept** Entscheidungsprotokoll [2026-12-16 — Batch 02](/decisions/2026-12-16-batch-02.md)
angelegt: c-2026-12-16-13 angenommen (Posting zurückgestellt), vier abgelehnt
mit menschlichem Grund „passt nicht zu unseren Skripten". Neue Regeln
[Skript-Treue](/rules/skript-treue.md) und [Feedback-Pflege](/rules/feedback-pflege.md).
`draft`.

## 2026-12-15

**Creation** Wiki aus den Skripten von Predigt 001 und Predigt 002 sowie den
Kanal-Dokumenten erstellt (18 Konzepte, Status `draft`, noch nicht vom
Menschen bestätigt).

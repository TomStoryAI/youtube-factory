# Log

## 2026-12-26

**Decision** Pumper Papst ist auf YouTube stillgelegt (Entscheidung des Menschen: „Stop, keep videos"). Keine neuen
Folgen für YouTube; alle Videos bleiben online. Grund: 12 Folgen kommen nicht über die ersten Zuschauer hinaus, die
neuesten laufen am schwächsten. `youtube.status` in `channel.json` steht auf `retired`. Das ist nur ein
Signal für die Planung, keine technische Sperre. Folge 020 (Sandow) bleibt unfertig liegen.

## 2026-12-25

**Release** Predigt 012 ist auf Wunsch des Menschen auch auf TikTok geplant: 26.12.2026, 13:00, gleichzeitig mit
YouTube (in der Studio-Liste bestätigt). TikTok ist damit planbar: [TikTok-Release](../../../../wiki/tiktok-release.md).

## 2026-12-24

**Release** Predigt 011 „Adam und der erste Cheat Day" auf allen drei Plattformen
veröffentlicht: YouTube geplant für 24.12.2026 13:00 (Europe/Berlin)
https://www.youtube.com/shorts/qusTCLvlFK8 (Studio-Zeile „Geplant", API
`publishAt` 2026-12-24T12:00:00Z, bis zum Start privat) — Instagram
https://www.instagram.com/pumperpapst/reel/DhUtIOnIjV3/ und TikTok
https://www.tiktok.com/@pumperpapst/video/7722775852701781270 (oEmbed 200,
KI-Label an) sofort öffentlich. `comments:list` danach: 0 offene Threads.
Post-Release nach 13:00 erledigt: `episode:postrelease -- 011` 4/4 ok
(Playlist „Die Fibel", angepinnter Kommentar zu Predigt 010, Cover aus Shot 09);
danach oEmbed 200 („Adam und Eva: Der erste Cheat Day der Welt | Predigt 011"),
API `public`/`processed`/`succeeded`, `release.json` aktualisiert,
`comments:list`: 0 offene Threads. Handoff:
`episodes/011-adam-und-der-erste-cheat-day/work/handoff.md`.
**Lesson** YouTube-Planung: Studio zeigte nach „Veröffentlichungszeitpunkt
festlegen" den Hinweis „Die Vorabprüfung deiner Inhalte läuft noch" (OK); das
Tool wartete 60 s und brach ab, die Planung griff erst nach OK. Tool-Fix
`dismissPrecheckNotice` in `studio-schedule.mjs`.

**Produktion + Release** Predigt 012 „Der Turmbau zu Babel und der erste
Weihnachtsbaum" (Weihnachtsfolge): V1 („Der verlorene Sohn und das erste
Weihnachtsessen") vom Menschen abgelehnt („is nich so witzig. und das mit dem
salat is lame. ich will eine noch karikaturiertere story richtig lustig
gemacht wie die letzten") → V2 „Nimrod. Weihnachtsbaum." → Turm als erster
Weihnachtsbaum, Gott: „Ego-Lifting.", Sprachverwirrung Push/Pull/Legs/Cardio
→ Push-Pull-Legs. G1-Freigabe mit Änderung „Halb fertig." raus, „Merke: Nie
Ego-Lifting." bleibt. V2 gebaut (26 Shots, 80,0 s, geplant als
https://www.youtube.com/shorts/sCsRnU05z5g) — **danach Hook-Feedback des
Menschen:** „i dont get what nimrod has to do with the rest of the story. a
stronger hook would be the first christmas tree or something like that." →
**V3-Rebuild:** Einstieg „Der erste Weihnachtsbaum der Welt war
neunhundertneunundneunzig Meter hoch. Und einundzwanzig Zentimeter.", Nimrod
und Bär komplett raus (kein Nimrod in Text/Plan/Bildern; `content/bible/nimrod/`
entfernt), 2 Shots neu (Hook-Baum-Turm, „Nie Ego-Lifting"-Szene), 25 Shots
wiederverwendet, 24 CC0-Cues neu gemappt, Voice Elderbark 2 Takes (Take 1
`TRdeftbgeHydkiORdNtv`, 68,00 s), 113 Wörter, 72 Caption-Seiten, `final.mp4`
72,0 s, `qa -- 012` ok. **YouTube geplant für 26.12.2026 13:00**
https://www.youtube.com/shorts/L-ZynMTdwJE (Studio „Geplant · 26.12.2026",
API `publishAt` 2026-12-26T12:00:00Z, `processed`/`succeeded`); alte
V2-Planung `sCsRnU05z5g` per Data API `videos.delete` entfernt. Instagram/
TikTok: nicht planbar, am 26.12. zu posten. Hinweis: Gemini lief auf eigenem
Port 9224 mit dem Release-Profil (9222 war von Wissens-Walter belegt);
`gemini.mjs gen`-Limit-Regex liest die Sidebar (Fehlalarm „Limit erreicht") →
`shotgen.mjs`/eigener Helfer nutzten die Sidebar-sichere Erkennung.
Trend-Check per CLI scheiterte an fehlender `content/trends.json`; Ersatz war
Web-Recherche.

## 2026-12-23

**Release** Predigt 010 „Simson und der Friseur" auf allen drei Plattformen
veröffentlicht: YouTube https://www.youtube.com/shorts/Q_NG2LxKvsI (oEmbed 200,
API `public`/`processed`; Playlist „Die Fibel", angepinnter Kommentar mit Link
zu Predigt 009, Cover aus Shot 06 — `post-release` 4/4 ok), Instagram
https://www.instagram.com/pumperpapst/reel/DhSTGBGoGTF/, TikTok
https://www.tiktok.com/@pumperpapst/video/7722428748351655171 (oEmbed 200,
KI-Label an). `comments:list` danach: 0 offene Threads. YouTube-Upload-Tool hing
am versteckten „Wird hochgeladen…"-Span; Dialog per CDP manuell abgeschlossen.
Handoff: `episodes/010-simson-und-der-friseur/work/handoff.md`.

**Produktion** Predigt 010 „Simson und der Friseur“: G1–G4 durchlaufen —
Skript V1 (lebendige muskulöse Haare in Shots 06, 07, 13, 20, 23), 23
Gemini-Shots (Shot 13 neu: Haare verraten Simson; Shot 21 neu: Arschbombe
durchs Tor), Voice Take 1 (71,49 s), 137 Wörter / 69 Caption-Seiten, Timeline
76 s, `final.mp4` gebaut, `qa -- 010` ok. G4 wartet auf Freigabe.

**Regel** Sounddesign-Dauerregel im geteilten Wiki ergänzt: immer neue lustige
Sounds und ein paar Überraschungen pro Episode; ElevenLabs nur für die Stimme,
SFX nur CC0/Freesound (siehe
[Sounddesign in der Factory](../../../../wiki/sound-design.md)).

**Produktion** Predigt 010 neu vertont (Sound): 8 frische CC0-Cues von Freesound
über Openverse + Signatur `bass-drop` (9 Cues, je einmal): 03 `gate-rip`,
06 `hair-flex-squeak`, 08 `clipper-buzz`, 15 `scissor-snips`, 16 `sad-trombone`,
18 `crowd-laugh`, 20 `heavenly-choir`, 21 `cannon-splash`, 23 `bass-drop`;
Quellen `work/audio/sfx/SOURCES.md`. Timeline neu gebaut, `final.mp4` neu
gebaut, `qa -- 010` ok; G4 wartet.

**Sound-Feedback 2026-12-23:** „jetzt sind zu wenige sounds drin lange pausen
ohne sounds. der sound bei 50 is richtig scheisse und das philister lachen
sollte anders sein" → auf 22 Cues verdichtet (1 pro Shot, Lücken ≤ ~3 s),
`sad-trombone` durch `biceps-cry` (Baby-Weinen) ersetzt, `crowd-laugh` durch
großes Gruppenlachen (Crowd Laughing Walla) ersetzt; Timeline/Build/QA neu ok.

## 2026-12-22

**Release** Predigt 009 „David und der erste Sleeper Build" auf allen drei
Plattformen veröffentlicht: YouTube
https://www.youtube.com/shorts/1h4nSFIBogA (oEmbed 200, API `public`/`processed`;
Playlist „Die Fibel", angepinnter Kommentar mit Link zu Predigt 008, Cover aus
Shot 01 — `post-release` 4/4 ok), Instagram
https://www.instagram.com/pumperpapst/reel/DhQKxxpIYzR/, TikTok
https://www.tiktok.com/@pumperpapst/video/7722122096901426454 (oEmbed 200,
KI-Label an). `comments:list` danach: 0 offene Threads. YouTube-Upload-Tool
hing wegen eines versteckten „Wird hochgeladen…"-Spans; Studio-Dialog manuell
abgeschlossen (Weiter → Vorabprüfung → Sichtbarkeit → Öffentlich →
Veröffentlichen). Lektion in
[Ein Go für alle Plattformen](../../../../wiki/multi-platform-release.md).

**Analyse** TikTok-Durchbruch: Predigt 007 „Jona und das Cardio" (730 Views)
und 008 „Bresus" (704 Views) brachen erstmals aus dem Seed-Pool aus (vorher
232–258). 007 („Gott sprach zu Jona: ‚Jona. Cardio.'") ist auch auf YouTube
stark (169 Views / 10 Likes). Nächster Engpass ist die Like-Rate (1,0–1,4 %
gegen 6,1–7,6 % bei 001–003). Siehe [Kanal-Analyse 2026-12-22](factory/analyse-2026-12-22.md).

**Produktion** Eugen Sandow (Leopardenfell, historische Test-Episode) auf
Wunsch des Menschen von Predigt 009 auf **Predigt 020** verschoben (Ordner,
Plan, Skript-/Hook-/Upload-Pfade, Sandow-Character-Sheet angepasst). Neue
Predigt 009: „David und der erste Sleeper Build" — zurück zu Church Humor,
Hook „Gott sprach zu David: ‚David. Sleeper Build.'", Skript V1 und
Charakter-Sheet-Prompts (David, Goliath) angelegt; G1 wartet auf „script ok".

**Struktur** Kanalspezifische Seiten aus dem geteilten Wiki übernommen:
[Zuschauerwachstum — Predigt 007](factory/growth-007.md),
[Kanal-Analyse 2026-12-20](factory/analyse-2026-12-20.md),
[Kanal-Analyse 2026-12-22](factory/analyse-2026-12-22.md),
[Marketing-Strategie 100k Views](factory/marketing-100k.md) und
[Kommentare auf eigenen Videos](factory/own-comments.md). Links und `repo:`-Quellen angepasst.

**Struktur** `repo:`-Quellen bereinigt: lokale, nicht getrackte `content/promo/history.jsonl`-
Verweise entfernt bzw. auf getrackte Queue/Config umgestellt; verschobene Promo-/Instagram-/
CLI-Pfade nach `packages/platforms/` aktualisiert. Wiki-Prüfung läuft jetzt zentral über
`npm run wiki:check` im Repo-Root.

## 2026-12-21

**Release** Predigt 008 „Bresus — Die wahre Weihnachtsgeschichte" auf allen
drei Plattformen veröffentlicht: YouTube
https://www.youtube.com/shorts/0LP7soewr8E (oEmbed 200, API `public`/`processed`;
Playlist „Die Fibel", angepinnter Kommentar mit Link zu Predigt 007, Cover aus
Shot 01 — `post-release` 4/4 ok), Instagram
https://www.instagram.com/pumperpapst/reel/DhNs5LuIf3P/, TikTok
https://www.tiktok.com/@pumperpapst/video/7721767046668700950 (oEmbed 200,
KI-Label an). `comments:list` danach: 0 offene Threads. YouTube-Upload landete
wieder als „Privat" mit offenem Vorabprüfungs-Dialog — per „Trotzdem
veröffentlichen" in Studio abgeschlossen, danach API-Status aktualisiert.

**Regel** Eigenes pumper-papst-Release-Profil: `%TEMP%\pumper-release-profile`
auf Port `9231` (eingeloggt: Google/Kanal Pumper Papst, Instagram
`@pumperpapst`, TikTok `@pumperpapst`). Die Release-Tools
(`youtube-upload`, `instagram-upload`, `tiktok-upload`, `post-release`),
`channel.json` (`cdpPort`/`profileDir`), Skill und READMEs defaulten darauf.
Grund: Port `9222`/`%TEMP%\gemini-cdp-profile` war von anderen Sessions belegt
(wissens-walter), und das Release-Profil wurde von einem stale Chrome einer
beendeten Session gelockt (Port 9223). Details und Lektion in
[Ein Go für alle Plattformen](../../../../wiki/multi-platform-release.md).

**Struktur** OKF-v0.3-Angleichung: `repo:`-Quellpfade aller Konzepte auf die
Monorepo-Pfade (`repo:channels/pumper-papst/…`) umgestellt; die Quelle der
Hashtag-Regel von `conversation` auf `chat:2026-12-21` präzisiert. Keine
Inhaltsänderung. `npm run wiki:check` prüft jetzt alle Kanal-Wikis und `wiki/`.

**Regel** [Keine religiösen Hashtags und Tags](rules/hashtags-und-tags.md)
angelegt aus dem menschlichen Feedback (Originalwortlaut): „gucken dass für
pumperpapst kein #predigt oder so kommt damit keine gläubigen menschen
versehentlich den kanal finden. Das ist gymhumor mit bible humor es sollen aber
keine tiefgläubigen katholiken hier reinfinden." — Nur Gym-/Humor-/Marken-
Hashtags und -Tags; kein #Predigt, #Bibel, #Bibelparodie, #Gott, #Jesus,
#Kirche, #ZehnGebote, #Jona, #Noah, #Weihnachten, #Weihnachtsgeschichte.
Bereinigt: Kanalbeschreibung (Hashtag-Zeile), Upload-Sheet-Template, Predigt
008 (`script.md`, `upload.md`, `work/upload.json`), 001–007 in Repo
(`upload.md`, `work/upload.json`, Promo-Vorlagen) und live auf YouTube per
Data API (`videos.update?part=snippet` für 001–007, verifiziert). Titel mit
Serien-Marke „Predigt 00X" bleiben unverändert. Offen: alte IG/TikTok-Captions
von 001–007 (nur manuell in der App editierbar). `draft`.

**Produktion** Predigt 008: Anfangssound `choir` (Shot 01, 0,1 s) auf
menschliches Feedback entfernt („nimm den anfangs sound RAUS aus dem finalen
video."), Timeline neu gebaut, `final.mp4` mit `episode:build -- 008 --force`
neu gebaut, `qa -- 008` ok. `upload.md` und `work/upload.json` für G5 befüllt
(mit sauberen Hashtags/Tags); G5-Upload weiter offen.

## 2026-12-20

**Produktion** Predigt 007 „Jona und das Cardio" auf allen drei Plattformen
veröffentlicht: YouTube https://www.youtube.com/shorts/63X-kmDJxes (oEmbed 200,
API `public`/`processed`; Playlist „Die Fibel", angepinnter Kommentar mit Link
zu Predigt 006 und Cover aus Shot 01 per `post-release` 4/4), Instagram
https://www.instagram.com/pumperpapst/reel/DhLSSh7o7rv/, TikTok
https://www.tiktok.com/@pumperpapst/video/7721397399364619542 (oEmbed 200,
KI-Label an). `comments:list` danach: 0 offene Threads. Lessons in
[Ein Go für alle Plattformen](../../../../wiki/multi-platform-release.md): eigene
Chrome-Instanz pro Claude-Session (`YT_CDP_PORT`/`IG_CDP_PORT`/`TT_CDP_PORT`),
Kanalwechsel auf Pumper Papst nach manuellem Google-Login, Instagram-reCAPTCHA
im frischen Profil, schwacher Instagram-Login-Check, YouTube-Upload landete
als „Entwurf" und musste über „Entwurf bearbeiten" → Sichtbarkeit → Öffentlich
→ Veröffentlichen fertiggestellt werden.

**Konzept** [Context und Token sparen](../../../../wiki/context-und-token-sparen.md)
angelegt aus dem menschlichen Feedback (Originalwortlaut): „analysiere für
nächstes Mal auch wo wir token sparen können und optimiere den flow auf den
context." — Analyse des 008-Laufs: große Wiki-Seiten komplett gelesen, 22
Bilder einzeln in voller Auflösung geprüft, 8-Posen-Charaktersheets für eine
Kurzgeschichte geschrieben, Shell-Quoting-Fehler mit Umlauten,
Gemini-Download-Probeläufe, ungekürzte Tool-Outputs. Regeln: gezielt per
Grep/Read-Ausschnitt lesen, Thumbnail-Montage für den QA-Blick, Charakter-Sheets
auf gebrauchte Posen kürzen, ASCII-only in Shell-Kommandos, Outputs per
`tail`/`head` begrenzen, `.cache`-Helfer wiederverwenden. `draft`.

**Konzept** [Witz-Hygiene — keine Dauer-Running-Gags, kein „Und siehe:"](../../../../wiki/skript-wiederholungen.md)
angelegt aus dem menschlichen Feedback (Originalwortlaut): „wichtig ist auch
für die Zukunft, dass wir nicht wieder das Rind benutzen oder permanent die
gleichen Witze. Das heißt, das mit dem Rind kann eigentlich auch mal ein
bisschen raus." und „bitte nie wieder unter Siehe doppelpunkt nehmen. Wir
haben ganz häufig unter Siehe. Das gefällt mir gar nicht." — Regeln: Rind ist
tabu (auch als Geschenk/Hirten-Motiv), Running Gags nicht mechanisch
wiederholen, „Und siehe:"/„Siehe:" nie wieder verwenden. In Predigt 008
(Bresus, Script V2) umgesetzt: Hirten-Szene gestrichen, drittes Geschenk
Magerquark statt Rind, „Und da war er. Bresus." / „Bresus sollte der krasseste
Bodybuilder aller Zeiten werden." `draft`.

**Konzept** [Kanal-Analyse 2026-12-20](factory/analyse-2026-12-20.md)
angelegt aus dem menschlichen Feedback (Originalwortlaut): „neue analyse der
shorts videos. wie läuft der kanal im vergleich zu allen anderen. werden wir
jemals geld einnehmen?" — Frische Zahlen (`collectDashboard`, 12:15 UTC):
006 in 22 h mit 68 YouTube-Views (Nummer 2) und 176 IG-Views / 9 Shares
(höchste Share-Rate 5,1 %) — erstes positives Signal seit 001; TikTok weiter
Seed-Pool 231–257 Views; 007 gebaut, nicht veröffentlicht. Benchmark gegen
196 Nischen-Videos (130 Kanäle, ≥ 1.000 Views): Median 31.536, unser bestes
YT-Video 181 = 5,6× unter dem Minimum; 34 Kanäle < 1.000 Abos zeigen, dass
Ausbrüche aus unserer Größe möglich sind. Geld: YPP-Schwelle 10 Mio. Shorts-
Views/90 Tage (~285× heutiges Tempo) bringt nur ~100–330 €/Monat; realistischer
erster Euro über Sponsoring ab 5k–10k Followern. Gates 31.01. und 31.03.2027.
`draft`.

## 2026-12-19

**Konzept** [Marketing-Strategie 100k Views](factory/marketing-100k.md)
angelegt aus dem menschlichen Feedback (Originalwortlaut): „Ich will dass du
für pumperpapst wie ein marketing experte denkst. wir haben schon einige
shorts wie kiregen wir 100tausende views da drauf??" — Kurzurteil: das
Problem ist Retention, nicht Reichweite (TikTok Seed-Pool 231–256 Views,
nur 001 mit 33 IG-Shares); Format auf „Gott sprach zu [Name]: ‚[Name].
[absurder Befehl].'" (25–35 s, eigenständig, ein Witz) reduzieren, erste
Sekunde neu bauen, Englisch-Track testen, Fremdreichweite über Gym-Meme-Seiten
und Reddit, `yt-analytics.readonly` für Retention nachrüsten; 007-Release am
27.12. mit Neujahrsvorsatz-Packaging empfohlen. `draft`.

**Produktion** Predigt 007 „Jona und das Cardio" bis G4 fertiggestellt:
Menschliches Feedback „ok sieht gut aus jetzt noch ein paar frische witzige
sounds und ab gehts." → 7 neue CC0-Sounds über Freesound/Openverse beschafft
und eingebaut (`wheel-squeak` Hamsterrad bei Shot 01 als erster Sound,
`whale-moan`, `gulp`, `belly-gurgle`, `crickets` bei „Kein Laufband.",
`run-wet`, `splash`; Quellen in `work/audio/sfx/SOURCES.md`), 15/15 Bilder
gepickt, Voice 1 Take `eleven_v4` (40,88 s roh, 223 Credits; `vo.mp3`
40,84 s), Captions 80 Wörter/40 Seiten, letzter Shot auf 44,0 s gesetzt,
`final.mp4` gebaut, `npm run qa -- 007` → QA ok. **Nicht** veröffentlicht:
G4-Review und G5-Upload offen. `draft`.

**Konzept** Predigt 006 „Gain & Able" fertiggestellt und auf allen drei
Plattformen veröffentlicht (G5-Trigger „ok … ansonsten ab dafür upload
freigegeben"): YouTube https://www.youtube.com/shorts/aiA_6kW2thQ (public,
processed, oEmbed 200; Titel „Der erste Mord? Geschah beim Bankdrücken. Wegen
Salat. | Predigt 006"), Instagram
https://www.instagram.com/pumperpapst/reel/DhIeqn7ojDD/ · TikTok
https://www.tiktok.com/@pumperpapst/video/7721014340132064534. 0 offene
Kommentare direkt danach. Menschliches Review-Feedback (Originalwortlaut):
„ok bei ca sekunde 40 is son nerviges ringring mach das noch weg son klingeln
oder so." → `shimmer` (43,64 s) entfernt, neu gebaut, QA ok. Lessons in
[Sounddesign in der Factory](../../../../wiki/sound-design.md) (`shimmer` nicht mehr
verwenden) und [Ein Go für alle Plattformen](../../../../wiki/multi-platform-release.md)
(npm schluckt `--dry-run`; echte Dry-Runs direkt per `node tools/.../upload.mjs
<id> --dry-run`) ergänzt. `draft`.

**Konzept** Feedback für alle Episoden in [Factory-Lessons pflegen](../../../../wiki/lessons.md)
aufgenommen (Originalwortlaut): „feedback to save into all episodes when
contact is ready always open in browser" → Kontaktbogen
(`episodes/<id>-<slug>/work/shots/contact.html`) nach `npm run contact -- <id>`
sofort im Browser öffnen. `draft`.

**Konzept** [Zuschauerwachstum — Predigt 007](factory/growth-007.md) angelegt:
View-Analyse 001–005 über alle Plattformen (collectDashboard, 12:20 UTC).
Befund: 001 (direkter Gottesspruch, 58 s) ist der einzige Ausreißer (YouTube 181
Views, Instagram 1058 Views / 33 Shares); 004/005 fallen auf 0 IG-Shares und
2,4 % / 3,5 % TikTok-Like-Rate; TikTok bleibt für alle fünf bei 231–256 Views
(Seed-Pool). Kurs für 007: eigenständige Mikro-Predigt „Jona und das Cardio"
mit dem Hook „Gott sprach zu Jona: ‚Jona. Cardio.'" (5 Wörter, 001-Formel),
15 Shots, 80 Wörter, ~40–45 s, Pointe „Auf der Stelle. Das ist Cardio." →
„Und siehe: Jona hatte Beine." Vorab festgelegte Erfolgsziele und Ursachenregel
in `episodes/007-jona-und-das-cardio/work/success.md`. Predigt 007 gescaffoldet
(`episodes/007-jona-und-das-cardio/`), Hook-Brief, Skript, Sprechtext, Plan,
Prompts und Upload-Sheet angelegt; 15/15 Rohbilder generiert und
`work/shots/contact.html` gebaut (im Browser geöffnet). Menschliches Feedback
2026-12-19: Shot 01 mit großem hölzernem Hamsterrad („hier müsste am anfang
direkt ein großes hölzernes hamsterrad erscheinen"), Zeilen 03 „Aber nicht zum
Cardio. Er lief vor seinem Workout weg." und 14 „Und Jona lief nie wieder weg
von Cardio Workouts." — „Ansonten perfekt." `draft`.

## 2026-12-18

**Release** Predigt 005 „Broses und die muskulöse Stirn" als **BROSES FINALE**
auf allen drei Plattformen veröffentlicht: YouTube
`https://www.youtube.com/shorts/LvgJW-kNfME` (public, oEmbed 200),
Instagram `https://www.instagram.com/pumperpapst/reel/DhGZ3fdIO1p/`,
TikTok `https://www.tiktok.com/@pumperpapst/video/7720716018695277846`.
Lesson: YouTube-Vorabprüfungs-Dialog „Trotzdem veröffentlichen" muss im offenen
Studio-Tab geklickt werden, sonst bleibt das Video privat →
[Ein Go für alle Plattformen](../../../../wiki/multi-platform-release.md) ergänzt.
`draft`.

**Konzept** Fortschrittsmeldung bei Bildgenerierung: Mensch „merke dir bei der
bildgenerierung mir immer zu sagen wie weit du bist" → in
[Gemini-Bilder über Nano Banana (CDP)](../../../../wiki/gemini-bilder.md) als Regel
ergänzt (bei jeder Statusmeldung: fertige Shots / gesamt, laufender Shot,
Retries, Rohbild-Pfad). `draft`.

**Konzept** [Charakter-Referenzen für kurze Geschichten](../../../../wiki/charakter-referenzen.md)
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
[Gemini-Bilder über Nano Banana (CDP)](../../../../wiki/gemini-bilder.md) ergänzt,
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
[Hook-Recherche und Hook-Bau](../../../../wiki/hooks.md) angelegt: Ablauf
Hook-Recherche vor G1, Hook-Formeln, recherchierte Trendwörter/-themen
(Dezember 2026), Newsjacking-Regeln, Checkliste und Hook-Brief-Vorlage.
`draft`, warten auf menschliche Bestätigung.

## 2026-12-17

**Konzept** [Sounddesign in der Factory](../../../../wiki/sound-design.md) angelegt:
menschliches Feedback zu Predigt 004 im Originalwortlaut (erster Sound
`boing` ist doof; beim Sprung ein witziges „yaaaa", im zweiten Bild ein doofes
„Huh?"), Regeln für Hook- und Aktions-Sounds sowie die Beschaffung über
Openverse/Freesound. Predigt 004 V5 nutzt `kiss` (Shot 01), `huh` (Shot 02),
`yaaa` + `man-kick` (Shot 04). `draft`, warten auf menschliche Bestätigung.
**Konzept** [Sounddesign in der Factory](../../../../wiki/sound-design.md) ergänzt:
Feedback „perfection but the wheymen is cut out just have it in one sample and
shorten the end a bit" → `bass-drop` von +0.2 s auf +0.75 s verschoben, damit
„Wheymen." ungestört klingt; Endcard/Video auf 53,5 s gekürzt (V6). Danach:
künstliche 2-s-Pause vor „Wheymen." entfernt („warum ist das so auf kurs
wheymen sofort") — VO wieder ungeschnitten (47,43 s), Wheymen bei 46,8–47,6 s,
Shot 18 ab 46,8 s, `bass-drop` 47,55 s, Endcard 48,2–51,5 s, Video 51,5 s (V7).
`draft`.
**Konzept** [Sounddesign in der Factory](../../../../wiki/sound-design.md): Feedback
„jetzt noch den stöhnsound weg. und dafür n albernes weinen bei die brosianer
weinten" → `kiss` (Shot 01) entfernt, neuer Cue `cry` („Crying Male", 1,9 s)
bei Shot 14 „Die Brosianer weinten." (V8). Korrektur: Der „Stöhnsound" war
`huh` (Frauenstimme bei Shot 02) — entfernt, `kiss` wieder bei Shot 01; `cry`
auf Wunsch „noch so 10db leiser" → −20 dB (V9). `draft`.
**Konzept** Mensch gab Predigt 004 frei („perfection."): [Sounddesign in der
Factory](../../../../wiki/sound-design.md) auf `stable` gesetzt (`verified` human:owner).
Die Lessons sind in den Factory-Skill übernommen (Sounddesign-Hook-Regeln,
Wheymen ohne Splice, Bass-Drop nach dem Wort, Overlays nur in `episode.json`,
Nano-Banana-Schimmer in `shotgen.mjs`, Lernschleife pro Video).

**Konzept** Predigt 004 auf allen drei Plattformen veröffentlicht („ok lade
episode 004 jetzt auf alle quellen hoch"): YouTube „Broses und die unheilige
Spritze | Predigt 004" (Titel vom Menschen vorgegeben, „broses und die
unheilige sprite"), Instagram Reel, TikTok. [Ein Go für alle Plattformen](../../../../wiki/multi-platform-release.md)
um den YouTube-Studio-Befund ergänzt (Uploader ließ Video zunächst „Privat",
Dialog-Klick nötig; Dialog überschreibt API-Titeländerungen). `draft`.

**Konzept** Korrektur auf Wunsch des Menschen („du hast dinge im skill
hinterlegt anstatt sie einfach ins wiki zu legen"): Die heute in
`.claude/skills/pumper-papst-factory/SKILL.md` eingetragenen Lessons wurden aus
dem Skill entfernt (Skill wieder auf Stand HEAD) und ins Wiki verschoben:
[Sounddesign in der Factory](../../../../wiki/sound-design.md) (ergänzt),
[Gemini-Bilder über Nano Banana (CDP)](../../../../wiki/gemini-bilder.md) und
[Timeline, Overlays und episode.json](../../../../wiki/timeline-und-overlays.md) (neu,
`draft`); [Factory-Lessons pflegen](../../../../wiki/lessons.md) hält die Regel fest,
dass Lessons ins Wiki gehören. `draft`.

## 2026-12-16

**Konzept** Factory-Wissen ins Wiki aufgenommen: [Ein Go für alle Plattformen](../../../../wiki/multi-platform-release.md)
(ein G5-„go“ lädt YouTube, Instagram und TikTok nacheinander hoch und
berichtet Links für alle drei), [TikTok-Release](../../../../wiki/tiktok-release.md)
(QR-Login, Caption erst nach Upload-Ende, KI-Label, Prüfstatus),
[Kommentare auf eigenen Videos](factory/own-comments.md) und
[Factory-Lessons pflegen](../../../../wiki/lessons.md). Alle `draft`, warten auf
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

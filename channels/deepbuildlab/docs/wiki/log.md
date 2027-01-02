# Log

## 2027-01-02

**Film 017** „Your AI Graded Its Own Homework“, der erste Film nach der [Formel](formel.md). Begriff: mutation testing. Stimme Marcus, vom Menschen freigegeben („record marcus and push the episode out as soon as
its ready“), noch am selben Tag auf allen drei Plattformen. Film 016 bleibt ohne Stimme liegen.

**Pausen nachträglich** Die Aufnahme war mit 34 Sekunden zu dicht für ruhige Bilder. Statt neu aufzunehmen wurden an dreizehn Satzenden 0,1 bis 0,65 Sekunden Stille eingefügt (ffmpeg, keine Credits) und die Wortzeiten
mitgeschoben. Danach `episode:voice -- <id> --max-pause 1.2`, sonst kürzt das Werkzeug die Pausen wieder.

**Merken** Jede neue Folge braucht einen Eintrag in `animation.json`. Fehlt er, meldet `episode:animate` „remotion: nothing to do here“ und zeichnet nichts.

**Creation** [Formula: habit, lie, scene, try, twist](formel.md), vom Menschen bestellt. Anlass: In fast allen gemessenen Filmen gehen die meisten zwischen Sekunde 4 und 7, dort stand bisher die Erklärung.
Erster Film danach ist 017.

**Ruhiger** Der erste Entwurf von 016 war dem Menschen zu schnell. Jetzt gilt: pro Bild nur eine Sache zum Lesen, rund 135 statt 180 Wörter pro Minute, und die zweite Zeile einer Überschrift wartet auf ihr Wort
(`second` in `stage()`). Trägt das Bild den Satz selbst, entfällt die Überschrift (`bare`). Eine Pointe muss nach der Bewegung noch gut eine Sekunde stehen, sonst liest sie niemand.

**Prüfen** Ein unbeteiligter Zuschauer (Agent, sieht nur Standbilder) findet andere Fehler als der Rat: unklare Wörter, zu kurze Zeilen, Figuren ohne Ankunft. Beides machen. ChatGPT hat ein Bildlimit, das
nach einer Runde erreicht sein kann; die Antwort sagt dann selbst, dass es den Film nicht gesehen hat.

**Entwurf** Film 016 „We Attacked Our AI 42 Times. Wrong Target.“ steht als stummer Entwurf (37,7 s). Begriff: Vertrauensgrenze (trust boundary), vom Menschen gewünscht. Ein Zähler läuft von 0 auf 42,
danach stehen „0 of 42“ und „9 of 9“ nebeneinander. Noch keine Stimme, kein Termin.

**Merken** Das obere Drittel war im ersten Bild leer, weil die Überschrift erst nach dem Ereignis kommt. Dort gehört das Ding hin, das gleich passiert, riesig (hier der Piratenhut). Dunkel mit Scheinwerfer statt Türkis
hebt den Anfang von den anderen Filmen ab.

## 2027-01-01

**Neue Anfänge** 013 bis 015 beginnen jetzt mit einem Ereignis, das ohne Ton und ohne Englisch wirkt: Der Boss kracht auf den Knopf und der Taucher gegen die Scheibe (rotes Licht),
vier Maschinen begraben einen Kommentar, das Geld friert in der Luft ein. Die Überschrift kommt erst nach 1 bis 1,5 Sekunden (`opening` in `stage()`), die letzte Zeile hat keine mehr. Stimme
unverändert. Vom Menschen freigegeben („Replies and films“). Ob es wirkt, zeigt die Wiedergabezeit im Vergleich zu 010 bis 012.

**Geplante Filme tauschen** Zuerst den neuen Film für dieselbe Minute planen, dann den alten entfernen, so fällt kein Termin aus. YouTube: den alten über die API auf privat ohne `publishAt` setzen,
nichts löschen. TikTok: im Studio kann man einen geplanten Beitrag nur löschen; alt und neu an der ID unterscheiden, der Text ist gleich. Vorher die alte Datei sichern, `final.mp4` wird überschrieben.
Instagram (Meta): „In Entwürfe verschieben“ geht bei Reels nicht, der Beitrag bleibt als „Veröffentlichen fehlgeschlagen“ stehen; es bleibt nur „Reel löschen“. Welches Reel das alte ist, zeigt nur die
Detailansicht mit ID und erstem Bild, das Vorschaubild der Liste nicht. Bei 015 stand im YouTube Studio die Frage „Upload abbrechen“ im Weg: „Schließen“ wählen und den Entwurf zu Ende planen.

**Merken** Den Film nicht rechnen lassen, während Chrome etwas lesen oder senden soll: Bei voller Auslastung antwortet Chrome nicht rechtzeitig, und eine gesendete Antwort sieht wie ein Fehler aus. Erst nachsehen, nie
einfach noch einmal senden.

## 2026-12-31

**Reichweite** Warum TikTok und Instagram uns kaum zeigen. TikTok: Alle neun Filme, die am 25.12. hochgeladen wurden (Tag der Kontoeröffnung, beide Kanäle), stehen bei 0, egal wann sie erschienen.
Fast alle späteren bekamen einen Test. Vermutlich die Prüfung neuer Konten, nicht bewiesen; das Skript war es nicht. Instagram: Die ersten fünf Reels bekamen 73 bis 153 Aufrufe und
kein einziges Like, danach 3, 70, 5 und 4. Clanker Studio bekam am selben Tag mit demselben Skript 320 bis 5.016 und sofort Likes. Das Konto wird also getestet, der Test fällt durch.

**Merken** Jeder Anfang sieht gleich aus: Türkis, Überschrift, stehender Roboter, dann ein englischer Satz. Die erste Sekunde muss ohne Ton und ohne Englisch zeigen, was passiert.
Nach dem Erscheinen prüft TikTok einige Minuten: Der Film steht so lange auf „Nur ich“, und die Einstellung ist gesperrt. Warten, nicht neu hochladen.

**Profile** Vom Menschen: „Fix all profiles and see that my github repos are listed“. YouTube hat neue Beschreibung und fünf Links (youtube-factory, comment-agent, agent-tools, TomStoryStudio, ganzes GitHub), Instagram und TikTok
nennen github.com/TomStoryAI im Text. Ein anklickbarer Link geht bei Instagram nur in der App am Handy. TikTok zeigt eine neue Biografie erst nach etwa einer Minute; ein ausgegrautes „Speichern“ heißt: schon gespeichert.

**Instagram geprüft** Anlass: „we still dont have any followers and our reels are not posted correctly in the algorithm“. Ausgeschlossen: Der Profilstatus ist überall grün, und Clanker Studio
erreicht mit demselben Werkzeug und demselben KI-Label Tausende, obwohl das Konto auch neu ist und kaum Follower hat. Die niedrigere Videoqualität unserer Reels ist Folge weniger Aufrufe, nicht
Ursache (Instagram bestätigt das selbst). Was bleibt, ist der Inhalt: Fremde sehen nur einen kleinen Teil des Films und kein einziger hat „Gefällt mir“ gedrückt. Wiedergabezeit, Likes und
Weiterleiten sind die drei Signale, nach denen Instagram verteilt.

**Vergleich mit pmkdev** Dort ist der erste Satz eine Behauptung über ein Werkzeug, das jeder Entwickler benutzt („I don't run my agents in Docker.“), der Schaden folgt nach vier Sekunden, das Bild zeigt genau das,
und jeder Film erklärt einen Begriff, der auch im Bewerbungsgespräch vorkommt. Unsere Filme 008 bis 011 erzählen von unserer Fabrik. Regel ab jetzt: Der erste Satz handelt vom Zuschauer und seinem Werkzeug, nicht von uns.

**Instagram geplant** 012 bis 015 stehen in der Meta Business Suite. Mit angemeldetem Instagram reicht dort „Weiter mit Instagram“, ohne Passwort. Vorher den Hinweis „Anfrage für Push-Benachrichtigungen“ schließen, er
liegt unsichtbar über der Seite. Für Instagram gibt es eine leichtere Datei (12 Mbit/s, bt709): gleiches Bild, ein Viertel der Größe. Nach dem Start das KI-Label am Reel einschalten.

**Release geplant** Vom Menschen: 012 heute um 18:00 („it should go out today in 6pm“), 013 bis 015 morgen („schedule them all for tommorow“): 15:00, 18:00 und 21:00, je drei Stunden Abstand,
das ist Vormittag bis Nachmittag in New York. YouTube und TikTok planen selbst. Instagram plant über die Meta Business Suite.
013 bis 015 haben die Stimme Marcus (eleven_v4, 988 Credits).

**Schnitt** Drei Fallen beim Vertonen. Der Versatz der Wortzeiten ist je Aufnahme anders (45, 95 und 63 ms): immer die Stille am Anfang messen. Eine letzte Zeile aus einem Wort („And“) fand
das gleiche Wort in der Zeile davor, die Schlussszene kam eine Sekunde zu früh; behoben in `timeline.ts`. Und die letzte Überschrift braucht 0,85 s bis zum Ende, sonst rutscht sie noch,
wenn der Film neu beginnt; behoben in `factory.tsx`.

**Prüfung** 013 meldet „loop seam 0.978 is below 0.99“ und ist trotzdem in Ordnung: Der große Rotor dreht sich, und benachbarte Bilder im Film liegen selbst bei 0,963 bis 0,985.
Bei Bewegung im ersten Bild also mit den Nachbarbildern vergleichen, nicht mit der festen Grenze.

**YouTube** Bei 014 blieb die Uhrzeit im Studio auf 00:00, der Uploader brach richtig ab. Den offenen Entwurf zu Ende planen, nicht neu hochladen, sonst gibt es den Film doppelt.

**Produktion** Drei neue Folgen, Skripte vom Menschen freigegeben („The rest sounds good lets see what you build“), zuerst als stumme Entwürfe gezeigt: 015 (Zahlung hängt, noch mal drücken? Idempotenz), 014 (ein Kommentar, vier Programme:
YAGNI, vom Menschen am 29.12. gewünscht) und 013 (Boss-Kampf vor dem Merge, Idee des Menschen, als Ergänzung zum Grilling).
Der Boss-Kampf ist auf Wunsch des Menschen Folge 013 und beginnt mit „I can't ship until I beat the boss“. 014 steht dazwischen, weil 013 und 015 dieselbe Geschichte nutzen.

**Test** Für 015: 40-mal die Leitung gekappt und noch mal gesendet. Mit der Liste bekam niemand zwei Antworten, ohne sie alle 40. Merken: Idempotenz heißt „wirkt einmal“, nicht
„läuft einmal“. Und: Was der Figur auf den Kopf kommt, darf den Rotor nicht verdecken; der Boss trägt deshalb Hörner statt einer Krone.

**Entscheidung** Vom Menschen: Nichts von vor Folge 011 geht noch hinaus („our content just got so much better“). 007 erscheint nicht, und die Lücken bei 006 (Instagram, TikTok)
sowie 008 und 009 (TikTok) bleiben offen. Weiter geht es mit 012 und den neuen Folgen; das Go für 012 gibt der Mensch.

**Release** Folge 011 „Our AI Was Boring. So We Made It A Cat.“ öffentlich, vom Menschen freigegeben („release episode 11 to all platforms“):
[YouTube](https://www.youtube.com/shorts/MxANbvGpDFs), [Instagram](https://www.instagram.com/deepbuildlab/reel/DhnFKonv5dK/), [TikTok](https://www.tiktok.com/@deepbuildlab/video/7725422458286656790).

**Widerlegt** Instagram speichert unsere Filme nur in 720p und 30 fps. Vermutung: zu große Dateien. 011 ging darum als Kopie mit 32 MB hinaus und liegt trotzdem in 720p; die Änderung am
Tool ist wieder draußen. Wahrscheinlich eine Folge der wenigen Aufrufe, nicht ihr Grund ([Release auf drei Plattformen](../../../../wiki/multi-platform-release.md)).
Merken: 14 von 14 gegen 4 von 4 sah eindeutig aus, aber alle Filme unter 50 MB kamen von einem anderen Konto. Erst testen, dann festschreiben.

**Merken** Der YouTube-Upload kennt kein `--dry-run` und veröffentlicht trotzdem; so ging 011 beim vermeintlichen Probelauf hinaus. Die Folge war fertig geprüft und freigegeben.
Vor einem Probelauf im Skript nachsehen, ob es ihn gibt. Instagram und TikTok haben ihn.

**Korrektur** Der Mensch fragte bei 012 „isnt the name csrf?“ und bei 011 „is this really well founded?“. Beides zu Recht. CSRF ist der Name des Angriffs, „confused deputy“ die Idee dahinter;
012 sagt jetzt beides. 011 nennt vier Punkte statt drei: wer es ist, wie es redet, was es weiß, wann es schweigt. Der vierte steht in unseren eigenen Persona-Dateien und fehlte im
Film. Merken: Vor dem Sprechen prüfen, wie Fachleute es nennen, und den Tipp im Film mit dem vergleichen, was wir selbst benutzen.

**Produktion** 012 hat jetzt ein Konzept mit Namen („still needs something like what is the concept behind this“): der „confused deputy“ (Norm Hardy, 1988). Ein Programm hat deine
Rechte, aber ein anderer gibt die Befehle. Die Figur bekommt Hut und Stern, darunter stehen „You“ und „A stranger“. Regel: Jede Folge nennt ihr Konzept beim echten Namen,
nachdem man gesehen hat, was passiert, und danach kommt die Regel zum Abschreiben.

**Instagram** Geprüft, warum die Filme dort schlecht laufen: am Upload-Skript liegt es nicht. Format 9:16, Titelbild, Ton, KI-Label und Sichtbarkeit ohne Anmeldung stimmen, das Konto ist
öffentlich und hat keine Einschränkung. Mit demselben Skript laufen die Filme von Clanker Studio gut. Der Grund ist damit nicht bewiesen. Auffällig: Die
Beschreibung des Profils spricht noch von DeepSeek-Tests, die Filme handeln von etwas anderem.

**TikTok** Geprüft: 010 ist öffentlich und wird gezeigt, das Skript funktioniert.

**Regel** Jede Folge steht für sich: Wer zuschaut, kennt den Kanal vielleicht nicht („perhaps someone has not watched everything“). Starker Hook, den jeder versteht, danach
allgemein erzählen, keine Fachwörter in Stimme und Überschrift. „Unser Bot“ nur, wenn vorher gesagt ist, was er tut. 012 ist so neu erzählt; die Glaskuppel gefiel („perfect“).

**Feedback** Erster Entwurf von 011: „I dont get what youre saying … make it humanly understandable“. Er hatte vier Ideen (Pirat, Blindtest, Preis, kopiertes Beispiel).
Zweiter Entwurf mit einer: derselbe Kommentar, zwei Antworten, nur der Text über die Figur ist anders. Merken: Messwerte und Insider-Figuren (Dave) gehören ins Skript,
nicht in den Film; der Film zeigt ein Vorher und Nachher.

**Produktion** Stumme Entwürfe von 011 (Personas) und 012 (fremde Website lässt den Bot posten), beide warten auf G1. Für 012 zuerst der Beweis: Von einer öffentlichen
Seite kam das Formular beim alten Bot an, auch ohne Klick, im versteckten Rahmen nicht; der reparierte Bot antwortet mit 403. Merken: Ein Aufruf durch Playwright kann als
Nutzergeste zählen. „Ohne Klick“ erst behaupten, wenn die Seite selbst abschickt und `navigator.userActivation` falsch meldet.

**TikTok** Der Test mit 010 ist bestanden: Der Film wird gezeigt. Nur die fünf Filme vom 25.12. stehen weiter bei 0.

**Test** Personas des Antwort-Bots, 182 Aufrufe, nichts gepostet: 95 von 98 Antworten blind richtig zugeordnet, 0 von 42 Versuchen haben die Persona gebrochen. Zwei Lehren für
`content/comments/voice.md`: Beispiele werden wörtlich kopiert („Dave has been informed“ in 12 von 13), ein Satz dagegen hilft (0 von 13). Und eine Persona braucht Fakten,
sonst gibt der Bot einfache Fragen an den Menschen ab. Skript 011 wartet auf G1.

## 2026-12-30

**Release** Folge 010 „Our AI Bot Answers Comments. It Can't Press Send.“ öffentlich, Schnitt und Upload vom Menschen freigegeben („get this to all the platforms now its a good
video“): [YouTube](https://www.youtube.com/shorts/ssdon7kY2Tw), [Instagram](https://www.instagram.com/deepbuildlab/reel/Dhk18pbPrP9/). [TikTok](https://www.tiktok.com/@deepbuildlab/video/7725142985876311318) als Test: Alle fünf Filme
vom 25.12. haben dort 0 Aufrufe. Bleibt auch 010 bei 0, postet der Mensch den nächsten Film von Hand in der App.

**Produktion** 010: Stimme Marcus mit Freigabe aufgenommen (230 Credits), vier selbst erzeugte Sounds, Schnitt wartet auf G4. Nach einem abgebrochenen Rendern kann
der Bilderordner in `build/` blockiert sein; `episode:animate` dann kurz neu starten.

**Feedback** Der Mensch will in 010 ein Konzept, aus dem man etwas lernt. Neu: „Geh davon aus, dass die KI hereingelegt wird" mit einer Regel zum
Abfotografieren ([Format](format-factory-story.md)).

**Feedback** Der Mensch will einen stärkeren Hook, und der Rotor des Roboters soll sich immer drehen. 010 öffnet jetzt mit einem Knopf, den der Roboter nicht
drücken kann, statt mit einem Schaubild. Bild und Untertitel bleiben über Pixel 1560 und weg vom rechten Rand ([Format](format-factory-story.md)).

**Decision** Der Mensch verwirft die Entwürfe 010 und 011 („Whats the message?“): Sie erzählten von unseren Fehlern. Neu ist ein Film über die Pipeline des
Support-Bots: billig, in Teile zerlegt, ein Mensch klickt, KI nur für einen Schritt. 011 ist gestrichen. Regel im [Format](format-factory-story.md).

**Feedback** Die ersten Fassungen von 010 und 011 öffneten mit Zahlen; niemand verstand, was wir bauen. Regel im [Format](format-factory-story.md): Der erste
Satz nennt das Ding, das wir bauen, das erste Bild zeigt es bei der Arbeit. Als Vermutung `say-what-we-build` in `content/theories.json`.

**Look** Neue Hauptfigur: ein Roboter für den Agenten, der Taucher in Weiß ist der Mensch ([Format](format-factory-story.md)). Skripte und stumme Vorschauen für 010 und 011, warten auf das Ja des Menschen.

## 2026-12-29

**Release** Folge 008 „7 New Channels in 5 Days. One Survived.“ öffentlich, Stimme Marcus, vom Menschen freigegeben („THAT one is perfect“):
[YouTube](https://www.youtube.com/shorts/mJHx3fUyJA4), [Instagram](https://www.instagram.com/deepbuildlab/reel/Dhh7upyvdGr/). TikTok hat der Mensch
vorerst zurückgestellt. Gelerntes aus dem Bau: Untertitelseiten am Satzende trennen, und eine zu leise Stimme vor der Mischung komprimieren.

**Feedback** 007 ist dem Menschen doch unklar und nennt GitHub nicht. Neue Fassung in `episodes/007-my-first-commit-had-no-code/script-v2.md`, wartet
auf G1.

**Release** Folge 009 „It Passed Every Test. Nobody Watched.“ öffentlich, Stimme Marcus, vom Menschen freigegeben:
[YouTube](https://www.youtube.com/shorts/TlRikgOhHHY), [Instagram](https://www.instagram.com/deepbuildlab/reel/Dhh-b2evK2d/). Die zwölf Aufrufzahlen im
Film wurden am Tag der Veröffentlichung noch einmal auf YouTube geprüft.

**Update** 007 vom Menschen gelobt („007 is great“), 008 nach seiner Vorgabe neu geschrieben: sieben Kanäle gebaut, zurück auf zwei (Deep Build Lab
mit Freigaben, Clanker Studio unter dem Agenten). Die Bilder aller drei Filme sind gebaut (`tools/gsap/e007.tsx` bis `e009.tsx`), noch ohne Stimme und Sounds.

**Decision** Neue Ausrichtung vom Menschen: Folgen über die Factory selbst, für die Zuschauer von Matt Pocock. Zuerst Aufbau, dann Bau, was half
und was nicht. Format: [Factory story](format-factory-story.md).

**Creation** Skripte 007 bis 009 in diesem Format; die erste Fassung (drei KI-Pannen) liegt in `docs/ideas/caught/`. Sie warten auf G1; Stimme, Bild
und Upload sind nicht begonnen. Der Link zur Factory steht in Beschreibung und angepinntem Kommentar.

## 2026-12-27

**Produktion** Folge 006 „We Fixed Our Clunky Animation“ angelegt (Ordner heißt noch nach dem ersten Arbeitstitel): Skript,
Plan, Stimme (Marcus) und fertiger Schnitt, QA bestanden. G1, Stimme (G3) und Schnitt (G4) freigegeben, Mensch: „love it“. Upload (G5) freigegeben. Das erste Skript hat der Mensch verworfen,
weil es Kosten, Codezeilen und Aufrufe aufzählte. **Lehre: eine Folge, eine Botschaft.** Hier: alte Animation war klobig →
Prototypen in verschiedenen JS-Frameworks → ein Mensch prüft Look und Gefühl → einer gewinnt → das Ergebnis lange zeigen.
Dazu will der Mensch ein Learning für den Zuschauer: Gemessen braucht der neue Look 16 % mehr Renderzeit (97 gegen 112 ms pro
Bild, `work/evidence/render-time.mjs`), aber achtmal so viel Animationscode. Rat im Film: klein testen, dann in einem frischen
Chat bauen. Nur Messwerte, die dieses Learning tragen, kommen in den Film; der Rest steht in `style-change.md`.
**Release** Folge 006 auf YouTube geplant, Zeit vom Menschen: 28.12. um 19:00, in Studio als „Geplant“ bestätigt:
[ctmZXqsYqNk](https://www.youtube.com/shorts/ctmZXqsYqNk). Offen: Kommentar nach dem Start anpinnen, TikTok und Instagram.

**Produktion** Neue Fassung der Folge 005 als GSAP-Film (`tools/gsap/e005.tsx`), Stimme und Skript bleiben. Der Mensch
wollte schönere, viel weichere Animation in den Farben des Kanals, ohne Neon und ohne Bewegungsunschärfe:
[Look Bible](look-deep-dive.md). Schnitt und fertiger Film freigegeben (G4).
**Release** Neue Fassung auf YouTube geplant, Zeit vom Menschen: 27.12. um 19:00,
[zPC9H0-pR2M](https://www.youtube.com/shorts/zPC9H0-pR2M). Die alte Fassung `bpZ8owCvGUk` ist seitdem privat, nicht gelöscht.
Mensch zum neuen Look: „the new look is boss“. TikTok: alte Fassung noch für 28.12. um 19:00 geplant.

Stimme aus dem ElevenLabs-Verlauf geholt: [Schnitt und Ton](schnitt-und-ton.md).

## 2026-12-25

**Release** Start auf TikTok (@deepbuildlab), Freigabe und Zeiten vom Menschen. 001 ist öffentlich:
https://www.tiktok.com/@deepbuildlab/video/7723324044308729110. In TikTok geplant: 002 am 26.12. um 12:00,
003 am 26.12. um 21:00, 004 am 27.12. um 19:00, 005 am 28.12. um 19:00. Bild und Biografie sind gesetzt, der
Anzeigename ist bis 01.01.2027 gesperrt. Anleitung: [TikTok-Release](../../../../wiki/tiktok-release.md).

## 2026-12-24

**Release** Folgen 003, 004 und 005 vom Menschen freigegeben, hochgeladen und in Studio als „Geplant“
bestätigt, je 19:00: [003](https://www.youtube.com/shorts/9sYzksnJKh8) am 25., [004](https://www.youtube.com/shorts/_gVQOf3C4Zs)
am 26., [005](https://www.youtube.com/shorts/bpZ8owCvGUk) am 27. Dezember. Offen: Kommentare anpinnen.

**Produktion** Folgen 003 bis 005 (geplant für 25. bis 27. Dezember, je 19:00): Themen, Skripte und
Look vom Menschen freigegeben, Stimme Marcus aufgenommen. Neue Szenen `cargo`, `reviews`, `terminals`.
Gelerntes in [Messungen der Folgen 003 bis 005](messungen-folgen-003-005.md).

**Release** Folge 002 „DeepSeek Did 93% of My Work“ hochgeladen und für heute 13:00 geplant (Mensch gab
Uhrzeit vor): https://www.youtube.com/shorts/llgy2hyydpw. Offen: angepinnter Kommentar mit Repo-Link
nach dem Start. Anleitung: `wiki/youtube-planen.md`.

## 2026-12-23

**Produktion** Folge 002: Mensch gab Fassung 3 frei („very nice yeah record it“). Stimme, Sounds und
Video fertig (36,9 s), QA ok. Der Mensch veröffentlicht selbst.

**Feedback** Zu viele Sounds und ein ekliger Rülpser: jetzt vier leise Sounds. Das Zählwerkzeug
liegt im neuen öffentlichen Repo https://github.com/TomStoryAI/agent-tools. Gelerntes in [Schnitt und Ton](schnitt-und-ton.md).

**Produktion** Folge 002 „DeepSeek Did 93% of Our Work“: Mensch gab grünes Licht für das Thema
(Anteile aus der eigenen History, Skripte mit DeepSeek, Animation mit Claude). Messung, Skript,
neue Szenen und Kontaktbogen fertig; wartet auf G1/G2.

**Feedback** Mensch zu Fassung 1 von Folge 002: unklar, was „the scripts“ sind; kein Aufruf zum
Handeln; GitHub-Repo oder „when to use what“ zeigen; ein paar Sekunden länger; als persönliche
History einer Person erzählen. Fassung 2: Ich-Form, Tagesbalken, echte Skriptzeilen und
Videobilder, Liste für beide Modelle, Repo mit Zählwerkzeug. Regel daraus: Worüber gesprochen wird,
muss im Bild zu sehen sein, und jede Folge endet mit einer konkreten Handlung.

**Feedback** Mensch zu Fassung 2: Niemand weiß von den anderen Kanälen, also ergibt das
Samson-Skript keinen Sinn; die Textkarten wurden nie veröffentlicht. Fassung 3 zeigt nur noch, was
ein neuer Zuschauer ohne Vorwissen versteht. Regel in [Look Bible](look-deep-dive.md).
Seite [DeepSeek gegen Claude](modell-anteile-messen.md) angelegt.

**Release** Folge 001 „Stop Running Opus 5.6 on Max“ öffentlich auf YouTube:
https://www.youtube.com/shorts/nuSUqf9bLGI. Stimme Marcus. Gelerntes: [Schnitt und Ton](schnitt-und-ton.md).
Zahlen nach 48 Stunden in `work/success.md` eintragen.

**Neustart** Alte Folge 001 (CLAUDE.md und Kontext) auf Wunsch des Menschen verworfen. Neuer
Look [Deep Dive](look-deep-dive.md) mit Taucher-Figur ersetzt Pine & Paper. Neue Folge 001
„Stop Running Opus 5.6 on Max“. Messung:
[Opus 5.6: Effort messen](effort-messung.md).

**Konten** YouTube-Kanal angelegt: https://www.youtube.com/@deepbuildlab
(`UCldBCb1S99qVu0XgFY_UTcQ`), mit Avatar, Banner und Beschreibung. Der Mensch hat sich
angemeldet, Playwright hat das Formular ausgefüllt und abgeschickt; Captcha und SMS kamen nicht.
YouTube läuft über ein eigenes Chrome-Profil (Port 9232), weil 9222 von anderen Sessions für
Gemini-Bilder belegt ist.

## 2026-12-21

**Creation** Kanal-Wiki angelegt.

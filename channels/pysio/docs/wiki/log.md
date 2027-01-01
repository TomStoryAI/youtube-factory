# Log

## 2027-01-01

**Veröffentlicht am 2027-01-01** auf TomStorAIStudios, als „speziell für Kinder“ und mit KI-Kennzeichnung: Deutsch
https://www.youtube.com/watch?v=qAJOo872_CU, Polnisch https://www.youtube.com/watch?v=9ps76hTlzzo, je eine Playlist
(„Tuli auf Deutsch“, „Tuli po polsku“). Logo: gestreiftes T ohne Filmfigur, weil der Kanal ein Studio für vieles ist.
Hochladen: `work/upload.<sprache>.json` nach `work/upload.json` kopieren, danach `release.json` umbenennen.
Im Studio-Fenster „Videos hinzufügen“ nimmt das Kästchen nur einen echten Mausklick an.

**Shorts** Erster Entwurf „Wo ist meine Möhre?!“ (`tools/shorts/short.py 1 de`, Vorschau; fertig mit `60 1` dahinter), aus dem fertigen Film geschnitten.
Die Möhre bleibt im Bild sichtbar, Tuli sieht sie nicht. Vom Nutzer freigegeben, seit 2027-01-01 öffentlich: Deutsch
https://www.youtube.com/shorts/3viMegqd_4A, Polnisch https://www.youtube.com/shorts/-7zKP_1riB8.
Zweiter Short, das Feuerwehrauto mit dem Dino, freigegeben und für 2027-01-02, 17:00 Uhr eingeplant: Deutsch
https://www.youtube.com/shorts/meHyJ4MR8O8, Polnisch https://www.youtube.com/shorts/EDnVdjCbD44 (Texte: `content/channel/short-2.json`).
Dritter Short, die Möhre unter dem Kissen, freigegeben und für 2027-01-03, 17:00 Uhr eingeplant: Deutsch
https://www.youtube.com/shorts/XgHE3ntoj3o, Polnisch https://www.youtube.com/shorts/S51ApA5d9sU (Texte: `content/channel/short-3.json`).
Vor dem Schneiden messen, wann die nächste Stimme anfängt: Hier spricht die Oma 0,4 Sekunden nach „Tschüss!“, deshalb `fade=0.35`.
Bei Videos „speziell für Kinder“ ist der Link „Ähnliches Video“ abgeschaltet (steht so im Studio). Der Weg zum ganzen Film
führt deshalb über den Hinweis im Bild und die Playlist; dort steht der älteste Film, also der ganze, zuerst.

**Kanal, Festivals, Fernsehen** Tuli geht auf TomStorAIStudios, Deutsch und Polnisch als zwei Videos mit eigener Playlist (Titel im Bild und Mund sind je Sprache anders).
Logo, Banner, Vorschaubilder und Texte: `content/channel/`. Fristen und Regeln: [Festivals und Fernsehen](/festivals-and-tv.md).

**Hand auf der Treppe** Der Nutzer: beim Winken auf der Treppe „the hand goes behind his scarf“. Die Hand schwang innen hoch; jetzt geht sie außen am Körper vorbei
(`moves.raised_beside`), frei von Schal, Gesicht und Pfosten. Immer den ganzen Weg einer Hand ansehen, nicht nur die Haltung am Ende.

## 2026-12-31

**Qualitätsrunde, Zzz, Logo am Ende, Polnisch** Der Nutzer: „finalen QUALITÄTSRUN … um tulis mund auf die stimme zu synchronisieren“, „sanftes zzzs“ beim Schnarchen, am Ende
„nochmal das logo für die letzten 2 Sekunden“, polnische Variante, abends der Film mit 60 Bildern. Neu: `hear_letters.py` findet jeden Laut in Tulis Aufnahmen; die Lippen sind
jetzt bei jedem m, b, p zu (vorher bei 67 %). `zzz.py` und das Logo legt `compose.py` darüber, ohne neue Zeichnungen. Polnisch: Oma Hilde und Quirky, mit Zustimmung,
geschnitten auf die gleichen Einsätze wie im Deutschen (`voices.pl.json`). `trial_music.py --fine` legt Musik unter den fertigen Film.

**Anmerk-Seite und Aufspringen** Der Nutzer hat das Gefühl, „immer wieder feedback zu spät zu geben“. Seitdem gibt es `anmerken.html` (`review_page.py`): beim Gucken
anhalten, Notiz schreiben, Lautstärke je Gruppe selbst einstellen. Ab Folge 2 wird Szene für Szene freigegeben. Außerdem: Am Feuerwehrauto stand Tuli in einer halben
Sekunde ohne Schwung auf („sehr plötzlich“), jetzt duckt er sich, springt, landet und federt nach (`pb.seated(..., hop=)`); ein Boing bei jedem Sprung; Schritte auf
beiden Treppen; Bettdecke 12 dB, Schritte 4 dB leiser.

**Musik dezent, Schritte leiser** Der Nutzer: Musik „eeetwas aufdringlich am anfang insgesamt jetzt zu laut soll dezent sein“, Schritte „noch leiser“. Gemessen:
ohne Stimme lag die Musik nur 3 dB unter den Stimmen, jetzt 13 dB; am Filmanfang nur Melodie und ein tiefer Ton je Takt, langsam eingeblendet. Schritte 7 dB
leiser. `kids_check.py` prüft die Musik jetzt auch in den Sprechpausen.

**Echte Geräusche, echte Instrumente** Der Nutzer: Titel „einfach alles auf einmal nich so krass einfach fade in und fade out“; Schnarchen nicht geändert (die
Dateien lagen seit 08:29 in Downloads und wurden übersehen: immer erst dort nachsehen); bei Bettdecke und Händen hoch fehlt „HÖ oder sound“; „das kingeln
bei gedanken“ schlecht; Boing aus dem Bett zu laut; Schritte „super scheisse“; Musik „schon ganz ok“, aber höherwertig; Tropfen über dem Hahn; in der Gedankenblase
lieber das Zimmer; Kinderlachen, wenn er die Möhre findet. Neu: Schritte im Schnee von Corsica_S, Stoff von Kenney, Schnarchen E2, Boing G2 leise, Blasen und Tropfen
aus eigenen CC0-Beständen; vorher waren die Schritte etwa 10 dB lauter als die Musik, jetzt nicht mehr. „Hö?!“, „Hepp!“, „Hihihi!“ von Quirky (mit Zustimmung).
Musik: gleiche Melodie, gespielt mit Einzeltönen echter Instrumente (Harfe, Glockenspiel, Marimba, Flöte, Kontrabass, Shaker; Versilian, CC0).

**ElevenLabs-Soundtrack geprüft, nichts gekauft** Der Nutzer fragte danach. Ein Versuch über 225 s: rund 3.094 Punkte (`eleven_music_v2_5`, geschätzt). Die
Musikbedingungen (Stand 09.10.2026) erlauben in den normalen Tarifen kommerzielle Nutzung „except film, TV, radio“; ob ein YouTube-Trickfilm „Film“ ist, steht nicht
da: <https://elevenlabs.io/eleven-music-model-specific-terms>. Vor einem Kauf bei ElevenLabs schriftlich fragen.

**Alte Musik zurück, Schriftzug** Der Nutzer wählte erst A3, B1, C2, D3 (Silverman Sound), hörte sie im Film und sagte: „viel zu viel musik die musik
früher war besser“, „Ich mochte das gegdudel früher mehr“. Die berechnete Musik ist wieder drin. Geräusche gewählt: E2 (s0929), G2 (s2279), I3 (s0181,
„obwohl I3 noch was hart ist“); BigSoundBank erlaubt kein Laden durch Programme, der Nutzer lädt selbst. Wunsch: ganz am Anfang ein Schriftzug
„Tuli und seine Möhre“. Gewählt: Nummer 3 (bunt, Grandstander), Mütze nicht auf dem T
(„das ist komisch davor“), dafür „etwas wie sein weihnachtsbaum nur ganz dezent“. Eingebaut mit `tools/title/` und `title.py`.

**Neue Geräusche** Der Nutzer: sanftes „boing boing“, wenn Tuli sich an die Nase packt; „Sound für bettdecke weg“; Schritte „etwas mehr
schneestampfer“; ein Geräusch beim Hinsetzen; „gaaaanz leise“ Tropfen im Bad, passend zu den Tropfen. Alles in `trial_sounds.py` berechnet
(`nose`, `step`, `tup`, `sit`, `drip`); die Tropfen fallen genau, wenn `drip()` in Szene 03 sie zeichnet.

## 2026-12-30

**Münder und echte Musik** Der Nutzer zum Film mit den echten Stimmen: Die Musik klingt „ai generiert“, Schnarchen, Bettdecke, Springen und Schritte
klingen billig, „Die sprecheinlagen von tuli passen nicht perfekt zum gesprochenen“, beim Feuerwehrauto „hat er den mund auf“, bei „was hast du gestern
gemacht“ mehr „hmmm“. Neu: Die Mundöffnung wird aus der Aufnahme gemessen (offen in Stille 18 % → 0 %, zu bei lauter Stimme 38 % → 8 %), ohne Text bleibt
der Mund zu, dazu „Hmm... Hm?“ aus vorhandenen Aufnahmen. Musik: „NOT KEVIN MACLEOD JEDER NUTZT DEN“, gewählt sind „It's Mouse Business“ und „Dawn's
Break“ von Shane Ivers (silvermansound.com), gratis nur mit Nennung in der Videobeschreibung. Offen: echte Geräusche.

**Echte deutsche Stimmen im Film** Der Nutzer zu den Proben: „alle bis auf q1 sind schon ziemlich cool“, Oma Hilde soll auch Polnisch probieren (o1 bis o3,
Urteil steht aus), zum Film „ansonsten super“, „Unter dem kissen muss tuli natürlich überrascht sagen“. Alle 36 deutschen Zeilen mit Oma Hilde und Quirky
sind da: neun Aufnahmen mit je drei oder vier Zeilen, dazu h1, h2, h3 und q2 aus den Proben. Es wurde teurer als angekündigt.
Regel daraus: vorher mit `estimate_only` fragen, die Summe der Schätzungen zählt, nicht der kleinere Preis je Aufnahme.
Tuli zuckt bei „Unter dem Kissen?!“ hoch und macht große Augen. Die Badematte bleibt in der Gedankenblase, der Dino liegt mitten zwischen den Rädern.

**60 Bilder pro Sekunde** Der Nutzer: „was mirn och wichtig ist ist dass wir das mit blender auf 60 FPS und richtig schön smooth bekommen“. Probe mit
10 s in 30 und 60 (`work/probe-30-und-60.mp4`): „mega“. `RATE` ist jetzt 60, die Kamerafahrten haben doppelt so viele Bilder. Reihenfolge: weich machen,
Stimmen, dann ein Mal alles in 60 rendern. Weich gemacht: 18 harte Stellen in den Szenen 01 bis 04, jetzt keine mehr; dazu ein Sprung zur Seite beim
Hereinkommen ins Bad. Der Hüpfer aus dem Bett ist etwas flacher. Regeln: [Pysio animieren in Blender](blender-animation.md).

**Stimmen gewählt** Deutsch: Oma Hilde und Quirky (Tuli). Polnisch: Tomasz, der Märchenerzähler, weil es keine gute polnische Oma gibt. Neun
bezahlte Probesätze mit Zustimmung erzeugt (`eleven_v4`, `work/stimmproben.html`), das Urteil steht aus. Echte Aufnahmen statt berechneter Töne: Hüpfen und „Aha!“; Ente, Vögel und Schritte bleiben berechnet.

**Im Bad** Der Nutzer: „"aha" dann muss ich wieder schnell ins schlafzimmer is besser“. Tuli sagt das jetzt, bevor er losläuft; die Oma stimmt dort
nicht mehr zu. Er überlegt dafür 2 s länger. 36 Zeilen.

**Stimmen und Geräusche** Der Nutzer: „erstmal alles gratis lass mich stimmproben hören bevor wir credits ausgeben“. Fertige Hörproben der
ElevenLabs-Stimmen und freie CC0-Geräusche stehen zum Anhören in `work/hoerproben.html` (nichts erzeugt). „Hauruck! Oho, ist der stark!“ ist raus.

**Vierzehnte Durchsicht** Der Nutzer: auch „Huch! Da hat sich ja der kleine Dino versteckt!“ raus. Am Dino sagt die Oma jetzt nichts mehr, er brummt nur
leise, wenn das Auto wieder unten ist. Auch „Und schon sind wir im Badezimmer!“ raus. 38 Zeilen.
Tuli fragt „so richtig süß“: „Meinst du wirklich, sie schläft noch?“ Am Töpfchen sind die Füße ganz weg („man sieht die füße weiterhin“).

**Dreizehnte Durchsicht** Der Nutzer zur zwölften: „KRass ansonsten super“, nur „Nein das ist ein dino ist doof“ und ein „AH JAA das kann sein dass
die möhre da ist“ beim Badezimmer. Neu: „Huch! Da hat sich ja der kleine Dino versteckt!“ (der Dino antwortet), und die Oma stimmt beiden Ideen zu, bevor
er losgeht. 40 Zeilen (PL, DE, EN).

**Zwölfte Durchsicht, die Oma erzählt** Der Nutzer: Der Erzähler soll „kinder amüsant“ mit Pysio reden, eine „super sympathische Oma stimme“, Witze mit dem
Publikum am Feuerwehrauto, beim Pipi „gucken die füße raus“, nach der Ente „hier ist die möhre auch nicht“ und ein lustiger Grund fürs Schlafzimmer,
Tipp mit dem Kissen oder die Kinder einbeziehen, Töne für die wichtigsten Sachen, schönere Stimmen. ElevenLabs auf Nachfrage: „Nein, nur Windows“. Neu:
38 Zeilen (PL, DE, EN); die Oma neckt ihn, fragt die Kinder und zählt vor dem Hüpfer; Grund: „Vielleicht schläft deine Möhre ja noch!“ In Bad und Bett wartet er dafür
3,4 s und 8,6 s (`timing.later`). Beide Erinnerungen passen mit Füßen ganz in die Denkblase. Neue Geräusche: Schnarchen, Vogel, Hupe, Dino, Wackeln, Tada.

**Neuer Name: Tuli** Der Nutzer: Pysio „funktioniert nur im polnischen“. Zur Wahl standen Tuli, Pompi, Lumi und Miko, gewählt: Tuli (wie „tulić“,
kuscheln). @tuli ist bei YouTube vergeben, frei waren @tulischnee, @tulisnow, @tulipom, @tulitup. Ordner, Code und Kanal-Ordner heißen weiter pysio.

## 2026-12-29

**Elfte Durchsicht, neuer Text** Der Nutzer hat das Skript gelesen: Weg zur Treppe kürzer, auf der Treppe sagt Pysio zu uns „Komm, lass uns suchen!“,
„Psssst“ beim Aufwachen, er gähnt „Uuuuh“, dann „Oh... Moment! Da fehlt was...“, Möhre statt Karotte, im Spielzimmer schaut er „neugierig unter das
Feuerwehrauto“; den Rest in dieser Art. Alle 28 Zeilen neu (PL, DE, EN): Pysio spricht mit den Kindern, der Erzähler sagt kurz, was man gerade sieht.
Nach dem Hüpfer aus dem Bett sieht man nur noch wenige Schritte (17 s auf 10,5 s), dann die Treppe; dort dreht er sich um und zeigt nach oben
(`moves.on_step`). Beide Arme weit ausgebreitet ging dort nicht: Türrahmen und Pfosten schnitten die Hände ab. Noch nicht vom Nutzer abgenommen.

**Zehnte Durchsicht, nur Ton** Der Nutzer: Stimmen und Geräusche grob an den jetzigen Film anpassen, fröhliche Kindermusik, noch einmal prüfen, ob ganz
kleine Kinder ihn sehen können. Neu: Der Erzähler sagt „berührt sein Gesicht“ (0:33) und „steht auf“ (1:11) erst, wenn Pysio es tut. Im Skript
schubst er das Kissen weg, er hebt es nicht mehr hoch (PL, DE, EN). Leise Schritte aus den echten Auftritten, dazu kleine Geräusche. Eigene Musik
mit Stimmungen (`trial_music.py`), Prüfung mit `kids_check.py`. In der alten Tonprobe war es bis zu 14 s ganz still. Die Vorschau zeigt jedes
dritte Bild, ihre Teile dauern etwas länger: Der Ton richtet sich jetzt danach. Noch nicht vom Nutzer abgenommen.

**Neunte Durchsicht** Der Nutzer: den ganzen Film Bild für Bild auf Hände und Bildfehler prüfen, weißes Flimmern an der Karotte im Bett, „maybe he
doesnt need a thumb“. Neu: Pysio hat keinen Daumen mehr. Beim Umdrehen liegt kein Arm mehr auf seinem Rücken (`ac.arms_with`). Er springt mit
ausgebreiteten Armen aufs Bett, beide Hände bleiben zu sehen; am Bettpfosten, an der Tür zur Treppe und an der Denkblase verschwindet keine Hand
mehr. Hände gehen in weitem Bogen hoch und runter. Schatten der Karotte nur noch auf dem Laken, kein gelber Schein. `test_moves.py` misst jetzt auch,
wie schnell sich die Hand dreht. Danach alle Bilder einzeln angesehen und nachgebessert: Schulterzucken am Bettpfosten, Hand über der Decke beim
Aufstehen, Hand am Geländer (der Arm schwingt um den Ellbogen, `moves.raised`), Schattenrest der Karotte, und am Ende passt er ganz in eine
Fensterscheibe. Noch nicht vom Nutzer abgenommen.

**Achte Durchsicht** Der Nutzer: Hand dreht sich beim Aufstehen, bei 1:14 und 1:34; beim Heben „a bad 180“; der Daumen seiner rechten Hand gehört
UNTER die Hand (1:59); Schluss mit Zoom nach hinten; das Grün der Karotte weg; Tonprobe mit Windows-Stimmen, kein ElevenLabs. Ursache der Drehungen:
`ps.natural` ließ den Daumen je nach Fingerrichtung die Seite der Hand wechseln. Neu: Der Daumen behält immer seine Seite, vor dem Körper ist er
unten; der Ellbogen bleibt beim Heben auf einer Seite; Arme gehen in weitem Bogen hoch (`WIDE_*`). `test_moves.py` misst jetzt Drehungen
(vorher 82, jetzt 0). Karotte ohne Grün, sie schaut weiter unter dem Kissen hervor. Ende: nah an seinem Gesicht, dann nur noch nach hinten, auch in
Szene 05. Tonprobe: `windows_voice.py` und `trial_sounds.py`, deutsch, weil Windows hier keine polnische Stimme hat. Dabei gefunden: drei Sätze in
Szene 01 hingen an der falschen Uhr (19 s zu früh), zwei Sätze hatten gar keinen Einsatz. Noch nicht vom Nutzer abgenommen.

## 2026-12-28

**Siebte Durchsicht** Der Nutzer: Wegschieben der Decke „still terrible“ (1:09), Hand verschwindet am Gesicht (1:35), weiße Schulter und verdrehte
Hände in der ersten Denkblase (2:02), Feuerwehrauto und Matte lieber mit der offenen Hand, Schal beim Gehen schlecht (2:47), Schnitt nach dem Jubeln
zu hart. Neu: Die rechte Hand tippt die Decke an, sie rutscht als Ganzes ans Fußende (`props.bed_blanket`); Nachdenken mit der Hand an der Wange
(`THINK` statt `CHIN`); beim Becher liegt die Schulter hinter dem Becher; das Hinterrad steht auf der flachen Hand, die Matte lehnt an ihr; der Schal
bleibt beim Drehen vor der Brust; das Bett wirft ihm die Karotte ins Gesicht, dann fährt die Kamera zum Fenster und blendet nach draußen über.
Noch nicht vom Nutzer abgenommen.

**Sechste Durchsicht** Der Nutzer: Alles ist gut, nur die Hände nicht (Nase, Nachdenken, Feuerwehrauto, Matte, Kissen); die hochgeworfenen Arme bei
2:09 und das fliegende Kissen sind „perfect“. Neu: Er tippt die Decke mit der rechten Hand an, dann rutscht sie; am Gesicht liegt der Daumen hinter
der Hand (`tuck`), der Ellbogen steht ab; beim Heben hängt der Ellbogen und die Hand bleibt in der Linie des Unterarms; das Kissen schlägt er mit dem
Handrücken weg. Karotte nehmen und Nase aufsetzen sind gestrichen: harter Schnitt vom Jubeln auf dem Bett zum Fenster, seine beiden Sätze
spricht er dort (Szene 05). Noch nicht vom Nutzer abgenommen.

## 2026-12-25

**Creation** [Von den besten Kanälen](/top-kanaele.md): Vorbilder der Nische mit Zahlen und Folgerungen für uns.

## 2026-12-24

**Fünfte Durchsicht** Der Nutzer: Aufstehen noch komisch (er hält kurz die Decke fest), seine rechte Schulter überdeckt den Schal, schwarze
Linie über dem Entenkopf. Neu: Er setzt sich in einem Zug auf und die Decke rutscht von allein; der Schal liegt über den Schultern, aber hinter
Unterarm und Hand; die Ente sitzt weiter weg vom Knick der Matte. Mit „rechte Hand“ meint der Nutzer die von Pysio aus gesehen rechte
(links im Bild); das Heben mit der anderen findet er „ok“, es bleibt. Noch nicht vom Nutzer abgenommen.

## 2026-12-23

**Zweite Durchsicht des Films** Der Nutzer findet die Fassung vom 22.12. an einigen Stellen schlechter als die davor: Aufstehen (Handschuhe
ohne Arme auf der Decke), Hand zur Nase und zum Kinn (dreht sich), Decke und Fuß, Hand hinter ihm auf der Treppe, schiefe Mütze, platter
Dino, Feuerwehrauto von oben gehalten. Die Hände findet er sonst deutlich besser. Ursachen und Lösungen stehen bei den Fehlerbildern in
[Pysio animieren in Blender](blender-animation.md). Lehre: Bewegungen von Händen und Decken mit mindestens sechs Bildern je Sekunde ansehen.

**Dritte Durchsicht** Der Nutzer: Er bewegt Dinge mit der Handkante, Loch unter der Mütze, Sprung aufs Bett schlimm, Kissen wie ein
Lappen, Arme beim Aufstehen starr, schwarze Kante über der Ente. Neu: Greifhand und flache Hand, Tragen mit beiden Händen, echter
Sitzplatz auf dem Bett in Metern, Kissen als festes Ding, Matte Streifen für Streifen gezeichnet. Ursachen bei den Fehlerbildern in
[Pysio animieren in Blender](blender-animation.md). Noch nicht vom Nutzer abgenommen.

**Vierte Durchsicht** Vorbild ist das Seedance-Video (`work/prototypes/el-seedance25-beat03.mp4`): Der Arm ist ein weicher Schlauch, der ohne
Linie aus der Schulter wächst, die Hand liegt immer vor Schal und Körper. Neu: `poses.arm` so gezeichnet, Arme immer vor Brust und Schal, Decke und
Feuerwehrauto nur mit einer Hand, das Kissen fliegt hinter ihm vorbei, die Karotte liegt in der Faust. Sprung aufs Bett und Ente unter der
Matte findet der Nutzer jetzt gut. Vorschau mit 10 Bildern pro Sekunde (Wunsch: schneller). Noch nicht vom Nutzer abgenommen.

**30 statt 24 Bilder pro Sekunde** Entscheidung des Nutzers, weil ihm der Film etwas ruckelig vorkam. Die Zahl steht nur noch in
`parts.py`; die Kamerafahrten sind in Sekunden angegeben, ihre Zimmerbilder wurden dafür neu gerendert.

## 2026-12-22

**Erste Durchsicht des ganzen Films eingearbeitet** Neue Fassung `film.stumm.mp4` (207,6 s, 6 Szenen), noch nicht vom
Nutzer abgenommen. Zuletzt noch: Drehungen dauern länger (`linger`), der hintere Arm liegt beim Drehen hinter dem Körper,
die Ente kommt weich unter der Matte hervor. Fehlerbilder: [Pysio animieren in Blender](blender-animation.md).

**Weniger Lesestoff für die nächste Folge** Neuer Einstieg [Neue Pysio-Folge anfangen](new-episode.md) und Nachschlageseite
[Szenen-Baukasten](scene-kit.md), damit der Code nicht mehr gelesen werden muss. Der Teil über das 3D-Set steht jetzt in
[Räume bauen](blender-rooms.md), die abgelehnte 3D-Figur und die ersten Versuche in der
[Produktions-Pipeline](production-pipeline.md).

**Absturz und Überlastschutz** Der ganze Rechner fiel aus (schwarzer Bildschirm), weil zu viele Blender gleichzeitig
liefen: Die Grenze galt je Befehl, nicht für den Rechner. Neu: `tools/blender/guard.py`, durch das jeder Blender-Start
läuft, und ein Hook gegen direkte Starts. Regeln: [Pysio animieren in Blender](blender-animation.md).

**Neu** [Pysio animieren in Blender](blender-animation.md): Auf Wunsch des Nutzers entstehen die Bilder nur
noch in Blender. Schlafzimmer, Requisiten und Pysio sind als 3D-Modelle neu gebaut, die Szene (30,5 s) ist neu
animiert.

**Bewertung** Der Nutzer lehnt die 3D-Figur ab (gruselig, wie Paw Patrol, kein Asterix-Gefühl). Neuer Ansatz: Pysio
flach mit Tusche und Aquarell in Blender gezeichnet, Zimmer als stehendes Bild. Der Nutzer hat diesen Figurenstil
freigegeben („THAT IS AMAZING") und daran erinnert, dass es um die Suche nach der Karotte geht. Schlüsselbilder und
ein kurzer Bewegungstest liegen zur Bewertung vor.

**Nutzer-Wünsche** Pysio trägt den Schal schon im Bett; im Schlafzimmer liegen Rutschauto, Bausteine und Dino; zwei
Gedankenblasen passend zum Sprechtext: erst „Wo ist meine Karotte?" (Karotte), dann „Hmm... vielleicht im Spielzimmer"
(Spielzimmer). Bibel, Skript und Sprechtexte angepasst.
Arme voller und weicher; Spielzeug steht jetzt in allen Bildern am selben Ort (Bodenposition in Metern statt je Bild).
Die zehn Schlüsselbilder sind freigegeben („perfect"). Stand und nächster Schritt:
`docs/superpowers/plans/2026-12-22-pysio-schlafzimmer-animation.md`.

**Animation** Die ganze Schlafzimmer-Szene ist als Zeichentrick animiert, noch stumm (sieben Teile, etwa 77 s):
Schlafen, Aufwachen, Nase, Frage, Idee, Aufbruch, Treppe. Der Nutzer findet die Bewegung aus dem Bewegungstest gut
(ruhig, wie ein klassischer Zeichentrickfilm). Vor dem Fenster stehen jetzt gezeichnete Tannen, es schneit.
Werkzeuge, Befehle und Fehlerbilder: [Pysio animieren in Blender](blender-animation.md).

**Nutzer-Feedback zur ersten Fassung** Schnitt bei Sekunde 8 stört (jetzt gleitet die Kamera), 24 statt 12 Zeichnungen
pro Sekunde, schönere gezeichnete Karotte, Gang langsamer und wackeliger statt rennend, Decke wird umgeschlagen,
Pupillen bleiben in den Augen, nur eine Hand sucht die Nase. Neu: Szene 0, der Zoom in den Weihnachtsbaum
(`scene_tree.py`), weich überblendet ins Schlafzimmer. Die zweite Fassung ist noch nicht vom Nutzer abgenommen.

**Baukasten** Auf Wunsch des Nutzers: schnelle Vorschau, nur Geändertes neu rendern, Bibliothek mit Pysios Bewegungen,
Mund aus der echten Stimme, und pro Folge ein Ordner je Szene (Skript, Stimme, Bilder, Video). Das Skript ist auf die
Szenen aufgeteilt; `spoken.*.md` werden daraus geschrieben. Anleitung: [Pysio animieren in Blender](blender-animation.md).

**Erste Durchsicht der ganzen Folge durch den Nutzer** Der Zoom in den Baum ist „perfekt“. Bemängelt: verdrehte Hände in
fast jeder Szene, Drehung vorne/hinten, Aufstehen, Kissen und Karotte, Dino erscheint plötzlich, Teppich über dem Spiel,
Mattenlinie über der Ente; er soll die Treppe sichtbar heraufkommen. Ursachen und Regeln stehen jetzt in der Fehlertabelle von
[Pysio animieren in Blender](blender-animation.md); `test_moves.py` findet sie von allein.

**Ganze Folge** Spielzimmer, Badezimmer, Karotten-Fund und Abspann sind animiert (stumm); der Nutzer prüft den Film als
Ganzes am Ende. Neue Fehlerbilder und `check_layers.py`: [Pysio animieren in Blender](blender-animation.md).

**Entfernt** Der Weg über KI-gezeichnete Posen: Sprite-Kit-Anleitung, Cel-Animations-Seite und -Werkzeug, alte
Specs/Pläne und Bild-Prompts. Kopien liegen lokal in `archive/pysio-2026-12-22/`. Die Regeln aus dem
Nutzer-Feedback zu den ersten Fassungen stehen jetzt in der neuen Anleitung.

## 2026-12-21

**Struktur** Kanal-Wiki auf OKF v0.3 gebracht: Frontmatter (`type`, `title`,
`description`, `tags`, `sources`, `generated`, `status: draft`) für
[Produktions-Pipeline](production-pipeline.md) und
1080p-Sprite-Kit-Instruktion (inzwischen entfernt) ergänzt
und dieses `log.md` angelegt. `npm run wiki:check` prüft jetzt alle Kanal-Wikis
und `wiki/`.

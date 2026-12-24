# Log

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

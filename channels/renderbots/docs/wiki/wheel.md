---
type: Workflow Rule
title: Hamsterrad, Film 022
description: Wie der Film mit Katze, Hamster und Laufrad gebaut ist, was der Rat geändert hat und welche Teile ein nächster Film mit dem Hamster wieder benutzt.
tags: [renderbots, three, katze, hamster, figur]
sources:
  - id: modell
    resource: repo:channels/renderbots/tools/wheel/model.mjs
  - id: skript
    resource: repo:channels/renderbots/episodes/022-the-hamster-was-the-brake/script.md
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-28T16:30:00Z"
status: draft
---

# Hamsterrad, Film 022

Die Katze stößt das Rad an, der Hamster hält es mit einer Pfote an, die Katze dreht sich. Bau: `node tools/wheel/make.mjs`.

- **Hamster als Figur:** `tools/wheel/hamster.js`, läuft in Richtung +z. `pose()` kennt Schritt, Kopf, Lider, Wind in den Backen und eine
  Hand, die etwas berührt. Sein Witz ist die Ruhe: Je schlimmer es wird, desto zufriedener ist er. Er leidet nie.
- **Alles aus einer Uhr:** `model.mjs` hält Stöße, Tempo, Radumdrehungen, Schritte und Drehung der Katze. Bild und Ton lesen dieselben
  Zahlen. Summen werden so gestreckt, dass am Ende ganze Umdrehungen herauskommen; dann schließt die Schleife.
- **Auf den Takt schneiden:** Bei 120 Schlägen liegen Stöße, Stopp und Drehung auf vollen oder halben Sekunden.
- **Stille als Pointe:** Rad, Musik und Hall enden im selben Moment, danach nur ein Ton.
- **Ursache zeigen:** Im ersten Schnitt drehte sich die Katze einfach so. Gemini verstand den Grund nicht. Jetzt läuft ein
  glühender Streifen (`LEAP`) vom Hamster über den Rand in die Pfote. Was die Pointe auslöst, muss man ohne Text sehen.
- **Leiser Ton:** Der erste Schnitt war dem Menschen zu laut (-12,5 LUFS). Jetzt sind Stöße, Turbine und Wirbel deutlich leiser gemischt und
  der Film liegt bei -19 LUFS (`finish(out, -19)`). Nicht jeder Knall braucht Vollausschlag.
- **Böser Blick:** `sly` in `tools/table/cat.js` stellt die Lider schräg. Ohne ihn sah die Katze nur müde aus.
- **Schmutziges Fell:** Die braune Haut unter dem Fell machte weiße Stellen fleckig. Hellere Haut behebt das, siehe `film.js`.
- **Arme nicht aus Kugeln ziehen:** Eine gestreckte Kugel wird zur Spindel. Stumpfe Enden und eine Schulter tief im Körper helfen.
- **Behauptungen im Bild:** Ein Test prüft, dass jeder Vergleich unter der Zahl stimmt.

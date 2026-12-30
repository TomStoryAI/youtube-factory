---
type: Workflow Rule
title: Das Zimmer, das sich dreht
description: Folge 035; ein ganzes Zimmer dreht sich in echter Physik, nur die Katze bleibt sitzen, bis ihr eigenes Sofa sie einen Zentimeter schiebt.
tags: [renderbots, three, physik, ton, katze]
sources:
  - id: modell
    resource: repo:channels/renderbots/tools/tilt/model.mjs
  - id: auftrag
    resource: chat:2026-12-30
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-30T19:20:00Z"
status: draft
---

# Das Zimmer, das sich dreht

Folge 035, gebaut mit `node tools/tilt/bake.mjs` (Physik) und `node tools/tilt/make.mjs` (Bild und Ton).

- **Eine Figur, eine Einstellung.** Die Katze ist die aus Folge 032 und sitzt den ganzen Film. Sitzen und Starren kann unser Modell; Quetschen und Klettern nicht.
- **Eine Beschreibung für Bild und Stoß:** Jedes Ding in `THINGS` besteht aus Kugeln, Kästen und Röhren, die gezeichnet werden **und** anstoßen. Darum steckt nichts ineinander.
  Das reicht aber nicht: siehe der nächste Punkt.
- **Fehler: nur die Katze geprüft.** Die erste Fassung ging mit „nichts steckt in ihr“ hinaus, und ein Berater sah Bücher in der Wand. Gemessen: 69 Paare zu tief, ein Buch 0,64 im Boden.
  Rapiers Voreinstellung für Berührungen (30) ist zu weich, wenn sich das Zimmer schnell dreht; mit `STIFF` 360 und `INNER` 4 bleiben 0,07. `clip.mjs` misst jetzt **jedes** Paar und jede Wand,
  `bake.mjs` lehnt über 0,1 ab, und auch mit harten Berührungen fliegt in manchem Wurf ein Buch durch die Wand.
- **Alle Orte im Zimmer gemessen:** Die Physik rechnet in der Welt, gespeichert wird im Zimmer. Das Bild dreht nur noch eine Gruppe.
- **Zweite Hälfte braucht etwas Neues:** Beide Berater sagten voraus, dass die Leute nach einer halben Drehung gehen („I get it“). Darum wird das Zimmer immer schneller, bis alles an
  den Wänden klebt, und die Zahl, auf die man wartet, ist die der Katze.
- **Mehrere Würfe, drei Prüfungen:** `takes.mjs` lässt dieselbe Physik mit einem Haar Unterschied laufen und meldet je Wurf, wie tief etwas ineinander steckt, wie lange etwas vor ihrem
  Gesicht ist (`covers`) und ob man sie am Ende sieht. Ohne die zweite Prüfung hing ihr ein Stuhl von Sekunde 1,3 bis 5 vor dem Gesicht. Von über zwanzig Würfen bestand einer.
- **Die Pointe dem Wurf ablesen:** Im gewählten Wurf kippt das Sofa bei 17,25 s auf sie. Der Zentimeter liegt genau auf diesem Stoß; vorher war eine Murmel geplant, die sie gar nicht berührte.
- **Musik an der Drehung:** Die Uhr des Walzers (`when`) läuft mit der Wurzel der Geschwindigkeit. Im gleichen Maß wäre er am Ende unhörbar schnell.
- **Klopfen aus der Physik:** Von vielen Stößen zugleich hört man die zwei stärksten verschiedenen Dinge (`chosen`), alle in der Tonart der Musik.
- **Rückweg:** Dieselbe Bahn rückwärts, aber das Zimmer steht dabei fast still. Sonst sieht man bei vier Umdrehungen in zwei Sekunden nur Streifen.
- **Das Fell zählt, nicht die Kugeln der Physik:** `render.mjs tilt measure` misst an der sichtbaren Haut mit Ohren und Kopfhaltung. So fiel auf, dass das Sofa zwei Sekunden lang 0,06 im
  Ohr steckte. Jetzt schlägt es ihr den Kopf schief; das ist sauber **und** lustiger. Übrig ist ein Lampenfuß, der im Schleudern für ein Bild 0,11 in eine Ohrspitze gerät.

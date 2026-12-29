---
type: Workflow Rule
title: "Ein Faden"
description: "Folge 026: Eine Welt aus echtem Garn, Reihe für Reihe gewickelt, damit sich alles wirklich aufribbeln lässt."
tags: [renderbots, three, katze, garn]
sources:
  - id: modell
    resource: repo:channels/renderbots/tools/yarn/model.mjs
  - id: film
    resource: repo:channels/renderbots/tools/yarn/film.js
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-29T07:40:00Z"
status: draft
---

# Ein Faden

Die Katze zieht an einem Faden: Socke, Sofa, Schaf, Haus, Auto, Mond, Sonne, Erde, zuletzt ihr eigener Schwanz. Bau: `node tools/yarn/make.mjs`.

- **Jedes Ding ist eine Spirale.** `wind()` wickelt Garn von unten nach oben um eine Liste von Querschnitten (Kasten, Kugel, Wurm). Aufribbeln
  heißt dann nur: weniger Punkte zeichnen (`drawRange`). Rückwärts abgespielt entsteht die Welt neu, das ist die Schleife.
- **Etwas versteckt sich in jedem Ding:** rosa Schaf, Hamster im Rad als Motor des Autos, Mond aus Käse, Badewanne mit der Ente aus Folge 024, Glühbirne in der Sonne.
- **Wer auf etwas sitzt, das verschwindet, fällt nach dem Garn, nicht nach der Uhr.** Die Fallzeit kommt aus der Höhe der letzten Reihe, sonst
  sinken die Pfoten ins Sofa. Ein Test prüft das.
- **Sterne am Himmel gehören nicht in die Tiefenunschärfe.** Sie wurden zu Punktmustern, und das Leuchten verschmierte helle Sterne am
  Bildrand zu Streifen. Der Himmel bekommt jetzt eine ruhige Kamera und bleibt unter der Leuchtschwelle (0,84).
- **Eine Pointe braucht Zeit.** Das Zurückwickeln in 0,5 s hat Gemini gar nicht bemerkt. Jetzt eine ganze Sekunde, rückwärts in der Reihenfolge
  der Dinge, mit weiterem Bild.
- **Schwebt der Kopf?** Unter der Wolle fehlte dem Schaf der Hals. Alles, was freigelegt wird, einzeln in voller Größe ansehen.

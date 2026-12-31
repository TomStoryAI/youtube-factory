---
type: Workflow Rule
title: Wenn diese Katze einschläft, sinken alle
description: Wie Folge 041 gebaut ist; aufgeschnittenes Meer, Insel auf Schildkröte auf Riesenkatze, mit einer Anzeige, wie viel noch aus dem Wasser schaut.
tags: [clanker, folge-041, riesenkatze, wasser, 3d]
sources:
  - id: auftrag
    resource: chat:2026-12-31
  - id: modell
    resource: repo:channels/renderbots/tools/deep/model.mjs
generated:
  by: claude-code/claude-opus-5-6
status: draft
---

# Wenn diese Katze einschläft, sinken alle

Folge 041, gebaut mit `node tools/deep/make.mjs`. Die Riesin aus [Folge 032](nap.md) trägt eine Schildkröte, die ein Kätzchen trägt.

- **Ein Film im Kreis darf überall anfangen.** Zuerst begann er bei der schlafenden Schildkröte, und die Riesin war das Geheimnis am Ende. Die blinde Jury setzte diesen
  Anfang über nur 1 von 22 bekannten Filmen, ein ruhiges Bild der schläfrigen Riesin über 8. Der Sekundenschlaf, bei dem alle nur ein Stück absacken, kam über 5,
  der ganze Sturz über 8. Fünf weitere Runden waren zu schwach (0,20 bis 0,32) und entschieden nichts. `story(film)` verschiebt den Anfang, die Geschichte selbst blieb stehen.
- **Der Sekundenschlaf** sagt in einer halben Sekunde, was auf dem Spiel steht: Augen zu, alle stürzen drei Meter bis
  6 cm über das Meer, Schreck. Die Kamera stürzt mit und endet dicht vor dem Kätzchen: So sieht man in derselben Sekunde die Riesin und die, um die es geht.
- **Worte und eine Zahl ab dem ersten Bild:** Neben unseren besten Anfängen gelegt, fehlte hier jeder Hinweis, worum es geht. Seitdem zeigt `dry(t)`, wie viele Zentimeter das
  Kätzchen über dem Wasser sitzt, und die Kamera hält seinen Kopf unter den Worten.
- **Das Wasser steht still, die Insel sinkt**, in Atemzügen von 2,1 Sekunden. Alles, was sich hebt, hängt an einer einzigen Zahl: `level(t)`. So bleiben Steine, Pfoten und
  Wasserlinie immer zusammen, und `deep.test.mjs` prüft, dass das Meer sie nie erreicht.
- **Meer als aufgeschnittener Block:** kein Volumen, sondern die Nebelstelle von three.js. `sea.js` färbt damit jedes Material unter der Welle, davor liegt nur eine helle
  Linie. Eigene Shader brauchen die `logdepthbuf`-Teile, sonst sind sie bei logarithmischer Tiefe unsichtbar (so fehlten zuerst alle Blasen).
- **Münder nicht aus der Form schneiden:** der Schnitt wird zackig. Ein dünnes Rohr, mit Strahlen auf die Haut gelegt, ist glatt.
- **Ein Gedanke, dreimal:** Schildkröte, Flosse und Riesin zeigen jedes Mal, dass oben anders aussieht, was unten ist. Die Flosse kam erst dazu, als der Rat die Zeit ab
  Sekunde 4 leer fand.
- **Nichts vor ihr Gesicht:** Die Ente bleibt neben ihr, bis die Kamera weit weg ist.
- **Das Auflösen darf nicht der lauteste Moment sein:** Lautstärke in Stücken von 0,3 Sekunden messen und mit den ersten acht Sekunden vergleichen.
- **Jede Zahl braucht ihr Wort daneben, in jedem Bild:** Ohne „above the water“ konnte der Rat zweimal nicht sagen, was die Zentimeter messen.
- **Der blinde Richter sah in acht Runden nicht, was der Mensch mag** (Bild 52 gegen 48, Ton 52 gegen 50 bei seinen guten und schlechten Filmen). Dann entscheidet der Mensch, darum ihm
  einen fertigen Film zeigen, bevor er schlafen geht.

---
type: Workflow Rule
title: Die Formel, auf die wir hinarbeiten
description: Eine Zahl je Film (Bleiben mal Gesehen), was sie an Aufrufen verspricht, wie sicher das ist und welche Regeln daraus für Tests folgen.
tags: [factory, analyse, formel, messung, pipeline]
sources:
  - id: auftrag
    resource: chat:2026-12-30
  - id: befehl
    resource: repo:packages/platforms/tools/lab/formula.mjs
  - id: jury
    resource: repo:packages/platforms/tools/lab/jury.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2027-01-01T09:48:25Z"
status: draft
---

# Die Formel, auf die wir hinarbeiten

Auftrag des Menschen (30.12.2026): mehr Sicherheit im Ablauf und eine Formel, gegen die wir optimieren. `npm run formula -- renderbots` rechnet sie bei jedem Aufruf neu.

```text
E             = Bleiben × Gesehen          Anteil, der nicht wegwischt × mittlerer gesehener Anteil (mit Schleife über 1)
log10(Views)  = a + b · E                  gerade Linie durch unsere eigenen Filme, heute a ≈ 2,4 und b ≈ 1,9
P(22.000)     = Anteil der Glockenkurve um diese Linie, der über dem ersten Tor liegt
P(100.000)    = P(22.000) · g              g = 0,10 unter 1.000 Abos, 0,33 darüber (Markt, siehe Film-Pipeline)
P(mind. ein Treffer in n Filmen) = 1 − (1 − P(100.000))^n
```

**Ziel: E von mindestens 1,0.** Dort liegt das erste Tor (22.000) nach der Linie bei etwa 50 %. Zum Beispiel bleiben 75 % und sehen im Mittel 135 %. Folge 032 ging
mit weniger weit über 100.000: Die Linie ordnet Filme, sie verspricht keine Zahl. Jedes Zehntel mehr bringt rund die Hälfte mehr Aufrufe.

## Aussehen und Ton

Sie zählen auf zwei Arten (Mensch, 30.12.2026: Bild und Ton gehören in die Rechnung, ob ein Film groß wird):

- **Sperre:** Ohne den Blick fremder Augen auf jede Sekunde gelten die Chancen nicht, und der Film geht nicht hinaus ([Film-Pipeline](/film-pipeline.md)). `npm run formula -- renderbots --film 034` zeigt beides zusammen.
- **Gewicht:** Die Note verschiebt die Vorhersage erst, wenn sie ungesehene Filme besser vorhersagt als der Durchschnitt. Der Befehl prüft das jedes Mal neu. Stand 30.12.2026: noch kein Gewicht.
  Unser stärkster Film liegt in der Note nur im oberen Drittel. Gutes Handwerk allein macht also keinen Treffer, schlechtes verdirbt ihn.

## Wie sicher ist das?

- **Geprüft an Filmen, die die Linie nicht kannte** (jeder der 17 einmal weggelassen): Sie liegt im Schnitt um den Faktor 2,2 daneben, „so wie unser Durchschnitt“ um 3,4.
  Rangverbindung 0,83. Bleiben allein und Gesehen allein sagen weniger vorher als ihr Produkt.
- **Faktor 2,2 ist viel.** Der Dominofilm lief sechsmal so gut wie die Linie, 022 viermal schlechter. Die Formel sagt, worauf man bauen soll, nicht wie ein einzelner Film läuft.
- **Zusammenhang ist kein Beweis.** Die Form wurde aus wenigen Versuchen an denselben 17 Filmen gewählt. Der echte Test sind die nächsten Filme. Sagt der Befehl `DOES NOT HOLD`, gilt sie nicht mehr.
- **Über E 0,94 wissen wir nichts**, dort gibt es keinen eigenen Film. Auch g ist eine Schätzung aus fremden Kanälen.

## Was daraus für den Bau folgt

- Beide Hebel zählen: **Der Anfang macht das Bleiben, Länge und Schleife machen das Gesehen.** Ein starker Anfang vor einem Film, den man nach der Hälfte verlässt, reicht nicht.
- Filme um 14 Sekunden wurden am weitesten gesehen. Die Grenze von 20 Sekunden bleibt (Mensch), also braucht jeder Film eine echte Schleife und keine Sekunde Leerlauf.
- 1.000 Abos verdreifachen die Chance eines Films, der über das erste Tor kommt.

## Wie sicher sind unsere blinden Tests?

Gemessen an neun Runden mit denselben 18 Filmen:

- **Derselbe Anfang schwankt von Runde zu Runde um 7 Punkte.** Zwei Entwürfe sind erst wirklich verschieden, wenn ihre Mittel nach zwei Runden 15 Punkte auseinanderliegen, nach vier Runden 10.
  Alles darunter ist ein Unentschieden und kein Sieger.
- **Mehr Runden machen die Jury ruhiger, aber nicht klüger.** Mit fünf Runden sagt sie die Wahrheit nicht besser vorher als mit einer: im Mittel 9 Punkte daneben, der Durchschnitt 10.
  Sie sortiert grob, sie sagt keinen Treffer voraus.
- **Regel für den Vergleich zweier Entwürfe:** vier Runden, beide Entwürfe immer in derselben Runde, Marke 10 Punkte, vorher aufgeschrieben. Bei Unentschieden entscheidet, was der Mensch
  oder das eigene Auge sieht.
- **Wer eine Idee mehrmals zum Test schickt, erhöht ihre Chance durch Glück.** Jeder Versuch wird mitgezählt und aufgeschrieben, höchstens zwei je Idee.

Zusammenhang und Marken: [Film-Pipeline](/film-pipeline.md).

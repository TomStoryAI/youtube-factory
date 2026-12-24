# Warum Regen nach Erde riecht — Shot Sheet

| Shot | Beat | Source | Scene / Capture | Hint (s) | SFX |
|---|---|---|---|---|---|
| 01 | Hook: Regen riecht nicht | scene | walter | 3.2 | rain-tap, sniff |
| 02 | Geosmin aus Bakterien | scene | walter | 4.4 | water-drip |
| 03 | Streptomyces & Sporen | scene | walter | 5 | micro-pop |
| 04 | Nase: 4 ng/L | scene | walter | 6 | spoon-tink, ding |
| 05 | Regentropfen auf trockenem Boden | scene | walter | 5.2 | rain-pat |
| 06 | Bläschen platzen | scene | walter | 5.6 | bubble-burst |
| 07 | Pflanzenöle | scene | walter | 5.2 | leaf-rustle |
| 08 | 1964 Petrichor | scene | walter | 5 | pencil-tick |
| 09 | Ehrlich: 58 Duftstoffe | scene | walter | 5.6 | soft-whoosh |
| 10 | Payoff & Loop | scene | walter | 4.2 | rain-tap, sniff |

## Capture checklist (G2)

- [ ] Save every capture as `work/shots/picked/<id>.png` (e.g. picked/03.png), 1080×1920 or cropped to fit
- [ ] Redact secrets, tokens, API keys, private paths/names/e-mails and Chrome profiles before picking
- [ ] No DeepSeek/Claude logo, no browser chrome with personal data
- [ ] Note the screenshot source and redaction confirmation in `work/captures-notes.md`

## Scene props (JSON)

### 01 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "rainHook",
    "lines": [
      "Regen riecht nicht."
    ],
    "highlightIndex": 0
  }
}
```

### 02 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "geosminSource",
    "lines": [
      "Was du riechst:",
      "Geosmin aus Bakterien"
    ],
    "highlightIndex": 1,
    "labels": [
      "Streptomyces",
      "Geosmin"
    ]
  }
}
```

### 03 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "streptoSpores",
    "lines": [
      "Streptomyces:",
      "Geosmin-Macher"
    ],
    "highlightIndex": 1,
    "labels": [
      "Sporen",
      "Geosmin"
    ]
  }
}
```

### 04 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "noseSpoon",
    "lines": [
      "Deine Nase findet:",
      "4 Nanogramm pro Liter"
    ],
    "highlightIndex": 1,
    "source": "Ball et al., 2024",
    "labels": [
      "4 ng/L",
      "1 Teelöffel",
      "200 Olympia-Becken"
    ]
  }
}
```

### 05 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "rainDrop",
    "lines": [
      "Regentropfen",
      "auf trockenem Boden"
    ],
    "highlightIndex": 1,
    "labels": [
      "trockener Boden"
    ]
  }
}
```

### 06 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "bubbleBurst",
    "lines": [
      "Luftbläschen platzen:",
      "Sprühnebel"
    ],
    "highlightIndex": 1,
    "source": "Joung & Buie, 2015",
    "labels": [
      "Luftbläschen",
      "Sprühnebel"
    ]
  }
}
```

### 07 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "dryOils",
    "lines": [
      "Pflanzenöle",
      "aus der Trockenzeit"
    ],
    "highlightIndex": 1,
    "labels": [
      "Trockenzeit",
      "Pflanzenöle"
    ]
  }
}
```

### 08 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "petrichorCard",
    "lines": [
      "1964 getauft:",
      "Petrichor"
    ],
    "highlightIndex": 1,
    "source": "Bear & Thomas, 1964",
    "year": "1964",
    "labels": [
      "petra = Stein",
      "ichor = Götterblut",
      "PETRICHOR"
    ]
  }
}
```

### 09 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "scentMix",
    "lines": [
      "Ehrlich:",
      "über 50 Duftstoffe"
    ],
    "highlightIndex": 1,
    "source": "Ghirardo et al., 2026",
    "labels": [
      "Geosmin",
      "2-MIB",
      "Terpene",
      "Pflanzenöle",
      "58 Duftstoffe"
    ]
  }
}
```

### 10 — walter

```json
{
  "kind": "walter",
  "props": {
    "act": "rainHook",
    "lines": [
      "Riech noch mal hin:",
      "Das war kein Regen."
    ],
    "highlightIndex": 1,
    "payoff": true
  }
}
```


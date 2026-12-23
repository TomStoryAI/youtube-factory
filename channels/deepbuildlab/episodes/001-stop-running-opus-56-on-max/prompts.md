# Stop Running Opus 5.6 on Max — Shot Sheet

| Shot | Beat | Source | Scene / Capture | Hint (s) | SFX |
|---|---|---|---|---|---|
| 01 | Hook | scene | story | 2.6 | error-buzz |
| 02 | The test | scene | story | 3 | glitch |
| 03 | Setup | scene | story | 3 | - |
| 04 | Result | scene | story | 3 | success-ding |
| 05 | The bill | scene | story | 3.8 | - |
| 06 | Rule 1 | scene | story | 2.4 | keyboard-clack |
| 07 | Rule 1, how | scene | story | 2.4 | keyboard-clack |
| 08 | Rule 2 | scene | story | 3 | whoosh |
| 09 | Rule 3 | scene | story | 3.2 | whoosh |
| 10 | Rule 3, proof | scene | story | 2.8 | - |
| 11 | Loop | scene | story | 2.8 | - |

## Capture checklist (G2)

- [ ] Save every capture as `work/shots/picked/<id>.png` (e.g. picked/03.png), 1080×1920 or cropped to fit
- [ ] Redact secrets, tokens, API keys, private paths/names/e-mails and Chrome profiles before picking
- [ ] No DeepSeek/Claude logo, no browser chrome with personal data
- [ ] Note the screenshot source and redaction confirmation in `work/captures-notes.md`

## Scene props (JSON)

### 01 — story

```json
{
  "kind": "story",
  "props": {
    "act": "dial",
    "lines": [
      "Stop running",
      "Opus 5.6",
      "on max"
    ],
    "highlightIndex": 2,
    "level": 4
  }
}
```

### 02 — story

```json
{
  "kind": "story",
  "props": {
    "act": "game",
    "lines": [
      "One broken",
      "tower defense"
    ],
    "highlightIndex": 0,
    "source": "Our test: 9 runs, 1 small repo",
    "note": "2 of 11 hidden checks pass",
    "checks": {
      "from": 2,
      "pass": 2,
      "total": 11
    }
  }
}
```

### 03 — story

```json
{
  "kind": "story",
  "props": {
    "act": "race",
    "lines": [
      "Same task",
      "3 effort levels"
    ],
    "highlightIndex": 1,
    "source": "Our test: 9 runs, 1 small repo",
    "items": [
      {
        "label": "low",
        "value": "71 s",
        "amount": 14
      },
      {
        "label": "medium",
        "value": "71 s",
        "amount": 14,
        "highlight": true
      },
      {
        "label": "max",
        "value": "8:19",
        "amount": 100
      }
    ]
  }
}
```

### 04 — story

```json
{
  "kind": "story",
  "props": {
    "act": "game",
    "lines": [
      "All fixed.",
      "Every run."
    ],
    "highlightIndex": 1,
    "source": "Our test: 9 runs, 1 small repo",
    "note": "11 of 11 on low, medium and max",
    "checks": {
      "from": 2,
      "pass": 11,
      "total": 11
    }
  }
}
```

### 05 — story

```json
{
  "kind": "story",
  "props": {
    "act": "bars",
    "lines": [
      "Max cost",
      "almost 5x"
    ],
    "highlightIndex": 1,
    "source": "Our test: 9 runs, 1 small repo",
    "items": [
      {
        "label": "low",
        "value": "$0.39",
        "amount": 20
      },
      {
        "label": "medium",
        "value": "$0.41",
        "amount": 21,
        "highlight": true
      },
      {
        "label": "max",
        "value": "$1.97",
        "amount": 100
      }
    ]
  }
}
```

### 06 — story

```json
{
  "kind": "story",
  "props": {
    "act": "dial",
    "lines": [
      "1. Start",
      "on medium"
    ],
    "highlightIndex": 1,
    "source": "Anthropic docs, Opus 5.6",
    "level": 1,
    "fromLevel": 4
  }
}
```

### 07 — story

```json
{
  "kind": "story",
  "props": {
    "act": "command",
    "lines": [
      "Go deeper",
      "when it fails"
    ],
    "highlightIndex": 1,
    "command": "claude --effort medium"
  }
}
```

### 08 — story

```json
{
  "kind": "story",
  "props": {
    "act": "route",
    "lines": [
      "2. Ask for",
      "the plan first"
    ],
    "highlightIndex": 1,
    "source": "Anthropic docs, Opus 5.6"
  }
}
```

### 09 — story

```json
{
  "kind": "story",
  "props": {
    "act": "swarm",
    "lines": [
      "3. Run slow",
      "checks together"
    ],
    "highlightIndex": 1,
    "source": "Anthropic docs, Opus 5.6"
  }
}
```

### 10 — story

```json
{
  "kind": "story",
  "props": {
    "act": "bars",
    "lines": [
      "About 15%",
      "less time"
    ],
    "highlightIndex": 0,
    "source": "Anthropic's own testing",
    "note": "sent after a slow command",
    "items": [
      {
        "label": "without the reminder",
        "value": "100%",
        "amount": 100
      },
      {
        "label": "with the reminder",
        "value": "~85%",
        "amount": 85,
        "highlight": true
      }
    ]
  }
}
```

### 11 — story

```json
{
  "kind": "story",
  "props": {
    "act": "dial",
    "lines": [
      "Hard bug?",
      "Turn it up."
    ],
    "highlightIndex": 1,
    "level": 4,
    "fromLevel": 1
  }
}
```


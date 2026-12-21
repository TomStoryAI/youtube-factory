# Your CLAUDE.md is eating your context — Shot Sheet

| Shot | Beat | Source | Scene / Capture | Hint (s) | SFX |
|---|---|---|---|---|---|
| 01 | Hook | scene | hook | 3 | keyboard-clack |
| 02 | Proof | scene | terminal | 2.6 | - |
| 03 | Proof | scene | terminal | 2.6 | - |
| 04 | Tax | scene | statement | 2 | error-buzz |
| 05 | Why | scene | bars | 2.6 | - |
| 06 | Why | scene | statement | 2 | - |
| 07 | Move | scene | bars | 2.4 | success-ding |
| 08 | Move | scene | file-tree | 2.6 | - |
| 09 | How-to | scene | statement | 2 | - |
| 10 | How-to | scene | file-tree | 2.6 | - |
| 11 | Payoff | scene | statement | 2 | whoosh |
| 12 | Loop | scene | loop | 3.6 | glitch |

## Capture checklist (G2)

- [ ] Save every capture as `work/shots/picked/<id>.png` (e.g. picked/03.png), 1080×1920 or cropped to fit
- [ ] Redact secrets, tokens, API keys, private paths/names/e-mails and Chrome profiles before picking
- [ ] No DeepSeek/Claude logo, no browser chrome with personal data
- [ ] Note the screenshot source and redaction confirmation in `work/captures-notes.md`

## Scene props (JSON)

### 01 — hook

```json
{
  "kind": "hook",
  "props": {
    "eyebrow": "01 · The hook",
    "tag": "Real run",
    "terminal": [
      "$ claude -p \"Reply OK.\"",
      "› input 38,669 tok",
      "› extra 16,305 tok"
    ],
    "lines": [
      "Your CLAUDE.md",
      "is eating",
      "your context."
    ],
    "highlightLast": true,
    "sticker": "Same model. Same prompt."
  }
}
```

### 02 — terminal

```json
{
  "kind": "terminal",
  "props": {
    "eyebrow": "02 · The proof",
    "tag": "Real run",
    "title": "claude -p (one turn)",
    "badge": "Measured",
    "lines": [
      {
        "segments": [
          {
            "text": "$ claude -p \"Reply OK.\"",
            "tone": "gold"
          }
        ],
        "atMs": 120
      },
      {
        "segments": [
          {
            "text": "› ",
            "tone": "dim"
          },
          {
            "text": "thin: ",
            "tone": "default"
          },
          {
            "text": "22,364 input tok",
            "tone": "gold"
          }
        ],
        "atMs": 420
      },
      {
        "segments": [
          {
            "text": "› ",
            "tone": "dim"
          },
          {
            "text": "fat:  ",
            "tone": "default"
          },
          {
            "text": "38,669 input tok",
            "tone": "orange"
          }
        ],
        "atMs": 820
      },
      {
        "segments": [
          {
            "text": "delta: ",
            "tone": "dim"
          },
          {
            "text": "+16,305 tokens / request",
            "tone": "orange"
          }
        ],
        "atMs": 1220
      }
    ],
    "callout": "One prompt. Same model. One diff."
  }
}
```

### 03 — terminal

```json
{
  "kind": "terminal",
  "props": {
    "eyebrow": "03 · The cost",
    "tag": "Real run",
    "title": "CLAUDE.md (three pages inlined)",
    "badge": "29,723 bytes",
    "lines": [
      {
        "segments": [
          {
            "text": "› ",
            "tone": "dim"
          },
          {
            "text": "fat CLAUDE.md: ",
            "tone": "default"
          },
          {
            "text": "29,723 bytes",
            "tone": "orange"
          }
        ],
        "atMs": 80
      },
      {
        "segments": [
          {
            "text": "› ",
            "tone": "dim"
          },
          {
            "text": "thin map: ",
            "tone": "default"
          },
          {
            "text": "149 bytes",
            "tone": "gold"
          }
        ],
        "atMs": 420
      },
      {
        "segments": [
          {
            "text": "› ",
            "tone": "dim"
          },
          {
            "text": "3 wiki pages inlined, every request",
            "tone": "default"
          }
        ],
        "atMs": 760
      }
    ],
    "bar": {
      "label": "extra share of input tokens",
      "valueLabel": "42%",
      "fillPct": 42,
      "atMs": 900
    },
    "callout": "Paid again on every request"
  }
}
```

### 04 — statement

```json
{
  "kind": "statement",
  "props": {
    "eyebrow": "04 · The tax",
    "tag": "Animated",
    "lines": [
      "Every session",
      "starts with",
      "the same tax."
    ],
    "highlightIndex": 2,
    "note": "Paid before you type",
    "star": true
  }
}
```

### 05 — bars

```json
{
  "kind": "bars",
  "props": {
    "eyebrow": "05 · Why it happens",
    "tag": "Animated",
    "title": "Context is rent.",
    "highlightWord": "rent",
    "rows": [
      {
        "label": "Turn 1",
        "fillPct": 70,
        "tone": "orange",
        "tag": "re-sent",
        "atMs": 150
      },
      {
        "label": "Turn 2",
        "fillPct": 70,
        "tone": "orange",
        "tag": "re-sent",
        "atMs": 500
      },
      {
        "label": "Turn 3",
        "fillPct": 70,
        "tone": "orange",
        "tag": "re-sent",
        "atMs": 850
      }
    ],
    "legend": [
      "Orange = CLAUDE.md · loaded every turn"
    ]
  }
}
```

### 06 — statement

```json
{
  "kind": "statement",
  "props": {
    "eyebrow": "06 · No memory",
    "tag": "Animated",
    "lines": [
      "The model doesn't",
      "remember.",
      "It re-reads."
    ],
    "highlightIndex": 2,
    "note": "Stateless between requests"
  }
}
```

### 07 — bars

```json
{
  "kind": "bars",
  "props": {
    "eyebrow": "07 · The move",
    "tag": "Animated",
    "title": "Load one page, on demand.",
    "highlightWord": "one page",
    "rows": [
      {
        "label": "Wiki",
        "fillPct": 20,
        "tone": "pine",
        "tag": "on demand",
        "atMs": 200
      }
    ],
    "legend": [
      "Green = wiki page · loaded only when needed"
    ]
  }
}
```

### 08 — file-tree

```json
{
  "kind": "file-tree",
  "props": {
    "eyebrow": "08 · The move",
    "tag": "Real file",
    "fileName": "CLAUDE.md",
    "badge": "Keep it short",
    "lines": [
      {
        "segments": [
          {
            "text": "## Repo memory",
            "tone": "gold"
          }
        ],
        "atMs": 100
      },
      {
        "segments": [
          {
            "text": "→ ",
            "tone": "gold"
          },
          {
            "text": "Start at ",
            "tone": "default"
          },
          {
            "text": "wiki/index.md",
            "tone": "mark"
          }
        ],
        "atMs": 400
      },
      {
        "segments": [
          {
            "text": "→ ",
            "tone": "gold"
          },
          {
            "text": "Read only the page you need",
            "tone": "default"
          }
        ],
        "atMs": 750
      },
      {
        "segments": [
          {
            "text": "→ ",
            "tone": "gold"
          },
          {
            "text": "Record what you learn",
            "tone": "default"
          }
        ],
        "atMs": 1100
      }
    ],
    "tree": {
      "root": "wiki/index.md",
      "leaves": [
        "hooks.md",
        "marketing-100k.md",
        "context-und-token-sparen.md"
      ],
      "pickIndex": 0,
      "note": "One short index · the rest waits",
      "atMs": 1450
    }
  }
}
```

### 09 — statement

```json
{
  "kind": "statement",
  "props": {
    "eyebrow": "09 · How-to",
    "tag": "Animated",
    "lines": [
      "One short index.",
      "Load deep only",
      "when needed."
    ],
    "highlightIndex": 2,
    "note": "CLAUDE.md = map only"
  }
}
```

### 10 — file-tree

```json
{
  "kind": "file-tree",
  "props": {
    "eyebrow": "10 · On demand",
    "tag": "Real file",
    "fileName": "wiki/index.md",
    "badge": "Read on demand",
    "lines": [
      {
        "segments": [
          {
            "text": "→ ",
            "tone": "gold"
          },
          {
            "text": "Start here: ",
            "tone": "dim"
          },
          {
            "text": "wiki/index.md",
            "tone": "mark"
          }
        ],
        "atMs": 100
      },
      {
        "segments": [
          {
            "text": "→ ",
            "tone": "gold"
          },
          {
            "text": "Follow one link only",
            "tone": "default"
          }
        ],
        "atMs": 450
      },
      {
        "segments": [
          {
            "text": "→ ",
            "tone": "gold"
          },
          {
            "text": "Not the whole shelf",
            "tone": "default"
          }
        ],
        "atMs": 800
      }
    ],
    "tree": {
      "root": "wiki/index.md",
      "leaves": [
        "hooks.md",
        "marketing-100k.md",
        "context-und-token-sparen.md"
      ],
      "pickIndex": 2,
      "note": "One page loaded · 149-byte map",
      "atMs": 1050
    }
  }
}
```

### 11 — statement

```json
{
  "kind": "statement",
  "props": {
    "eyebrow": "11 · Payoff",
    "tag": "Animated",
    "lines": [
      "A wiki beats",
      "a wall of text."
    ],
    "highlightIndex": 1,
    "star": true
  }
}
```

### 12 — loop

```json
{
  "kind": "loop",
  "props": {
    "eyebrow": "12 · Loop back",
    "tag": "Loop · 0.8 s",
    "lines": [
      "So your CLAUDE.md",
      "stops eating",
      "your context."
    ],
    "highlightLast": true,
    "ringLabel": "0.8s",
    "note": "Last frame = frame 0 · same picture, same sound"
  }
}
```


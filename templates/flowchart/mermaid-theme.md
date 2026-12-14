# Mermaid theme: Bluethroat dark

For quick diagrams in docs, READMEs, GitHub issues and Notion, where a hand-built 1920×1080 flowchart is too much. It gets close to the brand: the same greys as `flowchart.css`, square corners, Geist Mono, one inverted "result" node. It will never be as polished as the HTML kit, so anything going into a deck, report or post is built with `flowchart.html` instead (see `references/flowcharts.md`).

> Status: written against Mermaid 11's documented `themeVariables`. It was **not render-tested here** (no local Mermaid build). Check the first diagram you make on GitHub, and fix this file if a value doesn't take.

## Contents
1. The init block (paste at the top of any diagram)
2. Classes for result / muted / group nodes
3. Worked example: the validation pipeline
4. Sequence diagrams
5. Rules and limits

## 1. The init block

Paste this as the **first lines** of the diagram, inside the ```` ```mermaid ```` fence. GitHub, GitLab, Notion and the Mermaid live editor all read `%%{init}%%`.

```text
%%{init: {
  "theme": "base",
  "themeVariables": {
    "darkMode": true,
    "background": "#0A0A0A",
    "fontFamily": "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace",
    "fontSize": "14px",
    "primaryColor": "#292929",
    "primaryTextColor": "#FAFAFA",
    "primaryBorderColor": "#454545",
    "secondaryColor": "#1F1F1F",
    "secondaryTextColor": "#E6E6E6",
    "secondaryBorderColor": "#454545",
    "tertiaryColor": "#191919",
    "tertiaryTextColor": "#A9A9A9",
    "tertiaryBorderColor": "#2E2E2E",
    "mainBkg": "#292929",
    "nodeBorder": "#454545",
    "nodeTextColor": "#FAFAFA",
    "textColor": "#A9A9A9",
    "titleColor": "#FAFAFA",
    "lineColor": "#666666",
    "arrowheadColor": "#666666",
    "clusterBkg": "#191919",
    "clusterBorder": "#2E2E2E",
    "edgeLabelBackground": "#0A0A0A",
    "actorBkg": "#292929",
    "actorBorder": "#454545",
    "actorTextColor": "#FAFAFA",
    "actorLineColor": "#454545",
    "signalColor": "#A9A9A9",
    "signalTextColor": "#E6E6E6",
    "labelBoxBkgColor": "#1F1F1F",
    "labelBoxBorderColor": "#454545",
    "labelTextColor": "#E6E6E6",
    "loopTextColor": "#A9A9A9",
    "noteBkgColor": "#191919",
    "noteBorderColor": "#2E2E2E",
    "noteTextColor": "#A9A9A9",
    "activationBkgColor": "#1F1F1F",
    "activationBorderColor": "#454545",
    "sequenceNumberColor": "#0A0A0A"
  },
  "flowchart": { "curve": "linear", "padding": 16, "nodeSpacing": 40, "rankSpacing": 56 },
  "themeCSS": ".node rect, .cluster rect, .actor, .note, .labelBox { rx: 0 !important; ry: 0 !important; }"
}}%%
```

What each choice maps to:

| Mermaid | Value | Brand source |
|---|---|---|
| canvas | `#0A0A0A` | ground (Primary - Dark) |
| node fill / border / text | `#292929` / `#454545` / `#FAFAFA` | Figma flowchart step node |
| subgraph fill / border | `#191919` / `#2E2E2E` | Figma group containers |
| lines and arrowheads | `#666666` | the kit's edge grey (Figma's #454545 is too faint on #191919) |
| edge labels | `#A9A9A9` on `#0A0A0A` | intro grey |
| font | Geist Mono | all UI and diagram text |
| `rx: 0` | square corners | brand: square everywhere |

`"curve": "linear"` gives straight segments. For right-angle routing like the Figma flowchart, try `"curve": "step"`; Mermaid's step routing can kink on busy graphs, so check it.

The font only renders where Geist Mono is installed (it isn't on GitHub's servers or most readers' machines); elsewhere the monospace fallback is used. That's fine: the greys and shapes carry the look.

## 2. Classes

Add these at the bottom of a flowchart and tag nodes with `:::result` or `:::muted`.

```text
  classDef result fill:#E6E6E6,stroke:#E6E6E6,color:#0A0A0A,font-weight:600
  classDef muted  fill:#0A0A0A,stroke:#2E2E2E,color:#7D7D7D
```

- **result**: the flow's outcome, inverted like the primary button. Once per diagram.
- **muted**: a branch that leaves the flow (dropped, out of scope, optional).
- Dotted edges (`-.->`) for optional or failure paths; solid (`-->`) for the main flow; `==>` is never used (no heavy lines).

## 3. Worked example: the validation pipeline

````text
```mermaid
%%{init: { ...the block from section 1... }}%%
flowchart LR
  subgraph agents [Domain agents]
    tee[TEE]
    con[Consensus]
    zk[ZK proofs]
  end
  subgraph pipe [Validation pipeline]
    council[01 Adversarial validation council] --> judge[02 Judge model]
    judge --> poc[03 POC development]
    poc --> review[04 Human expert review]
  end
  tee & con & zk -- Potential findings --> council
  judge -. False positives .-> dropped[Dropped]:::muted
  review --> done[Validated findings]:::result
  review -- Needs more evidence --> poc

  classDef result fill:#E6E6E6,stroke:#E6E6E6,color:#0A0A0A,font-weight:600
  classDef muted  fill:#0A0A0A,stroke:#2E2E2E,color:#7D7D7D
```
````

## 4. Sequence diagrams

The same init block styles sequence diagrams: actors are #292929 boxes, messages are #A9A9A9 lines with #E6E6E6 text, notes are #191919.

````text
```mermaid
%%{init: { ...the block from section 1... }}%%
sequenceDiagram
  autonumber
  participant R as Researcher
  participant A as Agent
  participant J as Judge model
  R->>A: Scope the codebase
  A->>J: Potential findings
  J-->>A: Drop false positives
  Note over A,J: Every run makes the next one smarter
  J->>R: Findings to review
```
````

## 5. Rules and limits
- **Labels**: sentence case, two to four words per node, no full stops. Step numbers go in the label ("02 Judge model"), as in the HTML kit.
- **No colour.** No severity colours, no blue. If a node needs to stand out, use `:::result`.
- **No emoji, no Font Awesome icons** (`fa:`). Mermaid can't load lucide; leave icons out.
- **Left to right** (`flowchart LR`) for processes; top-down (`TD`) only for hierarchies.
- Keep it under about 12 nodes. Past that, build it in `flowchart.html`, where you control the layout.
- Light pages (a GitHub README in light mode) will show the dark diagram as a dark block. That's intended: the brand's diagrams are dark.

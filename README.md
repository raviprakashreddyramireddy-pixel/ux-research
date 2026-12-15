# UX Research (`ux-research`)

> Test your entire website as a real first-time user. Find every friction point. Get an exact change report.

Just like `unslop` polishes visual slop, **`ux-research`** acts as a pure first-time user on any live website across **desktop (`1440×900`)** and **mobile (`390×844`)**, finds what users struggle with, and outputs:

1. **`ux-report.html`** — A self-contained interactive visual report with Usability Score (`0–100`), severity filters (`P0`/`P1`/`P2`), and clickable desktop/mobile screenshots.
2. **`CHANGES.md`** — A prioritized, engineer/AI-ready checklist of exact fixes (`What the user experienced → Why it hurts → Exact change`).

## Usage

### As an AI Skill (Antigravity, Claude Code, Cursor, Codex, OpenCode)
Prefix any prompt with `/ux-research`, `ux research`, or `/web-research`:

```text
/ux-research https://example.com
ux research https://example.com "check if a first-time user can find pricing and sign up"
/web-research roofing company websites in Austin TX
```

### As a 1-Command CLI

```bash
# Single-site pure-user audit -> ux-report.html + CHANGES.md
node scripts/ux-research.mjs https://example.com --max-pages 6

# Multi-site niche/competitor benchmark -> market-report.html + MARKET-BENCHMARK.md
node scripts/compare.mjs https://site1.com https://site2.com https://site3.com --topic "Roofing in Austin"
```

> Requires Node 18+ and Playwright (`npm install -D playwright && npx playwright install chromium`).

## What It Checks Automatically

- **Blockers (`P0`):** Broken routes (`4xx`/`5xx`), runtime JS crashes, broken images, horizontal overflow on mobile.
- **High Friction (`P1`):** Missing H1, zero CTAs above the fold, navigation choice overload (`>7` links), unlabelled form inputs, mobile tap targets `< 44×44px`, low text contrast (`< 4.5:1`).
- **Polish (`P2`):** Slow page loads (`> 3.5s`), missing image `alt` attributes, heading hierarchy skips, micro-text `< 12px`.
- **Qualitative Walkthrough:** Agents also inspect the rendered screenshots using `references/pure-user-heuristics.md` and `references/flows/` and log copy/flow confusion into `.uxprobe/notes.json`, which merges automatically into the final report.

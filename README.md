# UX Research (`ux-research`)

> **Test any live website as a pure first-time user—or benchmark an entire niche of competitors—and get an exact UX change report.**

Most UI/UX tools only judge static screenshots or source code. **`ux-research`** acts as a real first-time user across **desktop (`1440×900`)** and **mobile (`390×844`)**, uncovers where users get stuck, and generates interactive HTML & Markdown reports ready for UX designers, founders, and engineers.

---

## Two Ways to Use It

| Command | Best For | What You Get |
| --- | --- | --- |
| **`/ux-research <url>`** | Auditing your own live website or app as a pure first-time user | **`ux-report.html`** (interactive screenshot + `P0`/`P1`/`P2` report) + **`CHANGES.md`** |
| **`/web-research <niche & location>`** | Researching live competitor websites *before* designing a new UI/UX site | **`market-report.html`** (ranked visual leaderboard) + **`MARKET-BENCHMARK.md`** |

### Example Prompts
```text
/ux-research https://example.com
/ux-research https://example.com "check if a new user can find pricing and sign up"
/web-research roofing company websites in Austin TX
```

---

## How to Use in AI Assistants

Clone this repository into your AI assistant's skills folder so `/ux-research` and `/web-research` work in any project:

| AI Assistant | Install Command | How to Trigger |
| --- | --- | --- |
| **Antigravity** | `git clone https://github.com/raviprakashreddyramireddy-pixel/ux-research.git ~/.gemini/config/skills/ux-research` | `/ux-research <url>` or `/web-research <topic>` |
| **Claude Code** | `git clone https://github.com/raviprakashreddyramireddy-pixel/ux-research.git ~/.claude/skills/ux-research` | `/ux-research <url>` or `"ux research <url>"` |
| **OpenAI Codex CLI** | `git clone https://github.com/raviprakashreddyramireddy-pixel/ux-research.git ~/.codex/skills/ux-research` | `$ux-research <url>` (uses `agents/openai.yaml`) |
| **OpenCode** | `git clone https://github.com/raviprakashreddyramireddy-pixel/ux-research.git ~/.config/opencode/skills/ux-research` | `/ux-research <url>` |
| **Cursor** | `git clone https://github.com/raviprakashreddyramireddy-pixel/ux-research.git .cursor/skills/ux-research` | Mention `@ux-research` or `"ux research <url>"` |

*(On Windows PowerShell, replace `~` with `$HOME`.)*

---

## Standalone CLI Usage (No AI Required)

Requires **Node.js 18+** and **Playwright** (`npm install -D playwright && npx playwright install chromium`):

```bash
# 1. Pure-user audit of a single website -> ux-report.html + CHANGES.md
node scripts/ux-research.mjs https://example.com --max-pages 6

# 2. Multi-site competitor UX benchmark -> market-report.html + MARKET-BENCHMARK.md
node scripts/compare.mjs https://site1.com https://site2.com https://site3.com --topic "Roofing in Austin"
```

---

## What It Checks Automatically

- **Blockers (`P0`):** Broken routes (`4xx`/`5xx`), runtime JS crashes, broken images, horizontal overflow on mobile.
- **High Friction (`P1`):** Missing `<h1>`, zero CTAs above the fold, navigation choice overload (`>7` links), unlabelled form inputs, mobile tap targets `< 44×44px`, low text contrast (`< 4.5:1`).
- **Polish (`P2`):** Slow page loads (`> 3.5s`), missing image `alt` attributes, heading hierarchy skips, micro-text `< 12px`.
- **Flow-Specific Playbooks (`references/flows/`):** Lazy-loaded UX heuristics for SaaS onboarding, pricing pages, e-commerce checkout, signup forms, and competitive market benchmarks.

See [`examples/sample-CHANGES.md`](examples/sample-CHANGES.md) for a sample output report.

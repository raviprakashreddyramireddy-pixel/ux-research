# UX Research (`ux-research`)

[![npm version](https://img.shields.io/npm/v/ux-research.svg)](https://www.npmjs.com/package/ux-research)
[![npm downloads](https://img.shields.io/npm/dm/ux-research.svg)](https://www.npmjs.com/package/ux-research)

**Check any website like a brand-new visitor—or research all your competitors in one go—and get a simple report telling you what to fix.**

### Try It Right Now in 1 Line (No Setup Needed)
```bash
npx ux-research https://example.com
```

When you build a website, it's hard to see what confuses a first-time visitor. And when you're about to design a new website, opening 10 competitor sites one by one takes hours.

This AI skill opens the live websites on both **laptop (`1440×900`)** and **phone (`390×844`)**, walks through them like a real user, and gives you an easy-to-read report showing **what's broken, what's confusing, and what to change**.

---

## What Problem Does This Solve?

1. **You built a site, but users leave without signing up or buying:**
   It finds the exact friction—tiny buttons on mobile, missing labels on forms, slow pages, broken images, or a confusing first screen where nobody knows what to click.
2. **You are designing a new site and want to see what already works in that industry:**
   Instead of guessing, it checks real, live competitor websites in that niche and location, ranks them, and shows you why the best ones get customers and why the bad ones lose people.

---

## Where Can You Use This AI Skill?

- **Designing a new website for a client or startup:** Research similar live websites in that city or industry first (e.g., roofing companies, cafes, SaaS tools, clinics) before you open Figma or write code.
- **Before launching your own website:** Run a quick check to catch mobile layout bugs, hard-to-read text, and broken links before real visitors see them.
- **Freelance UI/UX audits:** Generate a clean visual report (`ux-report.html`) you can share directly with a client or teammate.
- **Fixing an existing site with AI:** Hand the generated `CHANGES.md` checklist to your AI coding assistant and let it fix the issues step by step.

---

## How to Use It (Just 2 Commands)

### 1. Check one website (`/ux-research`)
Use this when you want to test a website as a first-time user:
```text
/ux-research https://example.com
/ux-research https://example.com "check if a new user can find pricing and sign up"
```
**You get:**
- **`ux-report.html`** — A visual report with desktop & phone screenshots and a 0–100 score.
- **`CHANGES.md`** — A simple checklist of what to fix first (`P0` urgent, `P1` annoying, `P2` small polish).

### 2. Research competitor websites (`/web-research`)
Use this when you are building a new website and want to study live websites in the same business & area:
```text
/web-research roofing company websites in Austin TX
```
**You get:**
- **`market-report.html`** — Side-by-side screenshots and scores of live competitors.
- **`MARKET-BENCHMARK.md`** — Why the top websites work well and where the weaker ones lose visitors.

---

## Which AI Tools Support This?

You can add this skill to any of these AI coding assistants by running one command:

| AI Tool | Copy & Paste This Command | What to Type in Chat |
| --- | --- | --- |
| **Antigravity** | `git clone https://github.com/raviprakashreddyramireddy-pixel/ux-research.git ~/.gemini/config/skills/ux-research` | `/ux-research <url>` or `/web-research <topic>` |
| **Claude Code** | `git clone https://github.com/raviprakashreddyramireddy-pixel/ux-research.git ~/.claude/skills/ux-research` | `/ux-research <url>` |
| **OpenAI Codex** | `git clone https://github.com/raviprakashreddyramireddy-pixel/ux-research.git ~/.codex/skills/ux-research` | `$ux-research <url>` |
| **OpenCode** | `git clone https://github.com/raviprakashreddyramireddy-pixel/ux-research.git ~/.config/opencode/skills/ux-research` | `/ux-research <url>` |
| **Cursor** | `git clone https://github.com/raviprakashreddyramireddy-pixel/ux-research.git .cursor/skills/ux-research` | `@ux-research <url>` |

*(On Windows PowerShell, use `$HOME` instead of `~`.)*

---

## Run Without an AI Assistant (1-Line Terminal Command)

Requires **Node.js 18+**:

```bash
# Check one website (creates ux-report.html + CHANGES.md)
npx ux-research https://example.com --max-pages 6

# Compare multiple websites side by side (creates market-report.html + MARKET-BENCHMARK.md)
npx --package=ux-research ux-compare https://site1.com https://site2.com https://site3.com --topic "Roofing in Austin"
```

See [`examples/sample-CHANGES.md`](examples/sample-CHANGES.md) and [`examples/sample-ux-report.html`](examples/sample-ux-report.html) to preview what a finished report looks like.

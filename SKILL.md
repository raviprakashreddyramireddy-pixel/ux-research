---
name: ux-research
description: "Tests an entire website as a pure first-time user across desktop and mobile, uncovers every usability friction point, or benchmarks multiple live competitor websites in a niche/location (`/web-research`). Generates interactive HTML & Markdown change reports."
argument-hint: "<url> [goal] | /web-research <niche and location>"
version: 1.1.0
metadata:
  opencode/slash: "true"
---

# UX Research (`ux-research`)

Act as a **pure first-time user** visiting the website for the first time—not as a developer reading source code, and not as a visual-only critic. Walk the whole website, attempt real user goals, record every moment of confusion or friction, and produce a clear, prioritized change report that UX designers and engineers can act on immediately.

## The Pure User Rules

1. **Experience first, never guess.** Never invent friction points or assume how a page behaves without running `probe.mjs` and inspecting the rendered screenshots and telemetry.
2. **Whole website, not just the hero.** Crawl and test key internal routes (navigation, pricing, signup/login, search, forms, footer links) across both **desktop (`1440×900`)** and **mobile (`390×844`)**.
3. **Think like a non-technical user.** Flag jargon, unclear next steps, hidden navigation, tiny mobile tap targets, silent errors, dead ends, and overwhelming choices.
4. **Every finding needs proof and an exact fix.** Every issue in the report must state:
   - **Where** (page URL, viewport, element/area)
   - **What the user experienced** (the exact difficulty)
   - **Why it hurts** (usability/heuristic impact)
   - **Exact change to make** (concrete copy, layout, interaction, or code fix)
5. **Severity discipline.**
   - `P0` **Blocker:** User cannot complete the task (broken link/form, console crash, hidden CTA, horizontal overflow blocking UI, unreadable contrast).
   - `P1` **High Friction:** User hesitates, gets confused, or has to work too hard (unclear value prop, >7 nav items, unlabelled form inputs, `< 44px` mobile tap targets, missing feedback).
   - `P2` **Polish:** Minor drag on clarity or comfort (heading skips, dense text blocks, inconsistent spacing/labels).

## Flow

### 1. Define the User & Goal
If the user gave a URL and a goal, proceed immediately. If only a URL was given, infer the 2–3 most likely first-time user goals (e.g., *understand what the product does in 5 seconds*, *find pricing/details*, *sign up or contact*) and state them briefly.

### 2. Crawl & Walk the Website (`probe.mjs`)
Run the multi-page, multi-viewport pure-user crawler:

```bash
node <skill-dir>/scripts/probe.mjs <url> --max-pages 6
```

- Visits the landing page and discovers key internal routes.
- Captures desktop (`1440×900`) and mobile (`390×844`) screenshots in `.uxprobe/screens/`.
- Records console errors, failed network requests, broken images, horizontal overflow, above-the-fold CTA visibility, tap target sizes, form label/field friction, contrast samples, and navigation density into `.uxprobe/probe.json`.
- If the user has a specific interactive flow (e.g., opening a modal, submitting a search, clicking a pricing toggle), inspect the live screenshots and test those states.

### 3. Diagnose User Friction (`diagnose.mjs`)
Run the deterministic UX friction analyzer:

```bash
node <skill-dir>/scripts/diagnose.mjs
```

Read `.uxprobe/diagnosis.json` and inspect the captured screenshots in `.uxprobe/screens/`. Combine the mechanical findings with your **pure-user cognitive walkthrough**:
- Always load `references/pure-user-heuristics.md`.
- Lazy-load only the flow playbooks in `references/flows/` that match the pages you visited (`saas-onboarding.md`, `pricing-page.md`, `ecommerce-checkout.md`, `signup-forms.md`).
- Match the output tone and specificity of `examples/sample-CHANGES.md`.

If you discover additional qualitative friction from viewing the screenshots (e.g., confusing value proposition, misleading button label, buried primary action), append them to `.uxprobe/notes.json` using the schema in `references/pure-user-heuristics.md` so they appear in the final report.

### 4. Generate the Perfect Change Report (`report.mjs`)
Build both the interactive UX designer report and the engineer-ready action plan:

```bash
node <skill-dir>/scripts/report.mjs
```

This writes:
- `ux-report.html` — Self-contained interactive visual report with usability score, desktop/mobile screenshot switcher, severity filters (`P0`/`P1`/`P2`), and side-by-side "User Struggle → Exact Change" cards.
- `CHANGES.md` — Prioritized, copy-pasteable change checklist grouped by page and severity.

### 5. Hand Over & Verify
Summarize:
1. Overall Usability Score & top 3 blockers (`P0`) a real user hits first.
2. Links to `ux-report.html` and `CHANGES.md`.
3. Offer to apply the `CHANGES.md` fixes directly (if the user has the site's codebase) and re-run `probe.mjs` + `diagnose.mjs` to verify the score improvement.

---

## Mode 2: Market & Competitor Benchmark (`/web-research <niche & location>`)

Use this mode when a UI/UX designer is building a new site and wants to research live competitors in a specific industry and city/region (e.g., `/web-research roofing company websites in Austin TX`).

1. **Discover Live Competitors:** Load `references/flows/market-benchmark.md` and use web search to find 4–6 real, live websites in that niche and location.
2. **Probe & Rank All Competitors:** Run `compare.mjs` across the discovered URLs:
   ```bash
   node <skill-dir>/scripts/compare.mjs <url1> <url2> <url3> ... --topic "<niche and location>" --max-pages 3
   ```
3. **Explain Winners vs. Losers (Observable Signals Only):** Combine the generated `market-report.html` and `MARKET-BENCHMARK.md` with your live walkthrough of each site's screenshots. Report only observable conversion, trust, and activity signals (never invent private traffic or revenue figures), and deliver a concrete UI/UX blueprint for the new website.

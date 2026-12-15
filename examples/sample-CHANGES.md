# UX Change Report — https://example-saas.test

- **Usability Score:** 54/100
- **Pages Tested:** 3 (Desktop 1440×900 & Mobile 390×844)
- **Findings:** 1 P0 Blocker · 4 P1 High Friction · 1 P2 Polish

## P0 — Blockers (Fix Immediately)

### [P0] Horizontal scrolling detected on mobile
- **Where:** `/pricing` (mobile) · *Mobile & Touch Ergonomics*
- **What the user experienced:** On `390×844`, the 4-column pricing comparison table overflows past the right edge of the screen, hiding the "Start Trial" button.
- **Why it hurts:** Mobile visitors cannot see or tap the primary purchase action without awkward sideways panning.
- **Exact change to make:** Set `overflow-x: clip` on `html, body`, wrap the table in a scrollable container or stack plan cards vertically under `768px`.

## P1 — High Friction

### [P1] Headline uses vague jargon instead of stating the product
- **Where:** `/` (desktop) · *First-5-Seconds Clarity*
- **What the user experienced:** First-time visitor reads "AI-powered synergy for modern velocity" and cannot tell what the product actually does.
- **Why it hurts:** Visitors bounce within 5 seconds when they cannot map the headline to their own problem.
- **Exact change to make:** Replace the H1 with a plain-English outcome statement: "Turn customer support tickets into prioritized product specs in 2 minutes."

### [P1] 3 form input(s) missing visible or accessible labels
- **Where:** `/signup` (desktop) · *Task & Form Friction*
- **What the user experienced:** Placeholders vanish as soon as the user starts typing, leaving 3 blank boxes with no label.
- **Why it hurts:** Users forget which field is "Workspace Slug" vs "Team Name" mid-entry and make validation errors.
- **Exact change to make:** Add persistent `<label for="...">` elements above every input.

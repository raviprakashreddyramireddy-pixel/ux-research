# Pure-User UX Heuristics & Notes Schema

Use these 7 dimensions when walking a website as a first-time user:

1. **First-5-Seconds Clarity**
   - Can a stranger tell *what this is*, *who it is for*, and *what to do next* without scrolling?
   - Are there competing headlines, vague hype ("Revolutionize your workflow"), or buried primary actions?

2. **Navigation & Information Scent**
   - Do nav labels match what a user expects to find (no internal jargon)?
   - Are there more than 7 top-level links competing for attention?
   - Does every page tell the user where they are and how to get back?

3. **Task & Form Friction**
   - How many clicks and fields stand between the user and their goal?
   - Are inputs clearly labeled *outside* the placeholder? Are errors specific and inline?
   - Are users forced to create an account before seeing basic value or pricing?

4. **Mobile & Touch Ergonomics**
   - Is any content cut off or causing horizontal scroll on `390×844`?
   - Are buttons and links at least `44×44px` with breathing room so thumbs don't mis-tap?

5. **Feedback, Errors & Dead Ends**
   - Do buttons give immediate visual feedback?
   - Are there broken links (`4xx`/`5xx`), broken images, silent JS errors, or empty states with no next step?

6. **Accessibility & Readability**
   - Is body text readable (`>= 14px`, strong contrast `>= 4.5:1`), with clear heading hierarchy (`h1 → h2 → h3`)?
   - Can a keyboard-only user see `:focus-visible` rings and navigate without getting trapped?

7. **Trust & Cognitive Load**
   - Is pricing transparent? Are surprises hidden until the last step?
   - Is the page visually calm enough to scan, or is every section shouting for attention?

---

## Optional Qualitative Notes Schema (`.uxprobe/notes.json`)

When you spot qualitative friction in the screenshots that mechanical DOM checks cannot see, write an array of objects to `.uxprobe/notes.json` before running `report.mjs`:

```json
[
  {
    "id": "qual-hero-clarity",
    "severity": "P1",
    "dimension": "First-5-Seconds Clarity",
    "page": "/",
    "viewport": "desktop",
    "title": "Headline uses vague jargon instead of stating the product",
    "userExperience": "A first-time visitor reads 'Next-gen synergy engine' and cannot tell what the product actually does.",
    "whyItHurts": "Users leave within 5 seconds if they cannot map the headline to their problem.",
    "exactChange": "Replace the H1 with a plain-English outcome statement: '[Product] helps [audience] do [outcome] in [timeframe].'"
  }
]
```

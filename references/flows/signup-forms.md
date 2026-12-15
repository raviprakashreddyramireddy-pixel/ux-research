# Pure-User Playbook: Signup, Login & Contact Forms

When testing any form as a first-time user:
- **Visible Labels:** Placeholders disappear as soon as the user types—every field needs a persistent `<label>` above it (`P1`).
- **Password Rules Upfront:** Never wait until after submit to tell the user "Password must include a symbol" (`P1`).
- **Inline Error Recovery:** Errors should appear next to the exact broken field and preserve everything else the user typed (`P0`/`P1`).
- **Unnecessary Fields:** Ask only for what is needed right now (e.g., asking for phone number + company size on a newsletter or trial form adds friction) (`P2`).

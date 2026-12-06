# Claude Code instructions

Follow the repository-wide rules in [AGENTS.md](AGENTS.md). This file adds no conflicting rules.

Before editing, read `AGENTS.md`, the relevant source files, tests, and product documentation. Confirm whether the request affects local persistence, Firebase Authentication, Firestore rules, or deployment configuration.

Engineering requirements:
- Think through failure modes before coding.
- Prefer the smallest safe change; do not add speculative features.
- Preserve localStorage keys and serialized data shapes.
- Keep guest/local calculator functionality independent of optional Firebase sign-in.
- Never expose service-account credentials in browser code or `VITE_*` variables.
- Firebase Authentication is distinct from data storage. Only explicit manual Firestore backup/restore is implemented; local storage remains primary and automatic sync is excluded.
- Do not change production settings, deploy, or merge unless explicitly asked.

Verification:
- Run `npm test`, `npm run lint`, and `npm run build`.
- Run `npm run test:rules` when Firestore rules are changed.
- Report actual results; do not claim checks passed if they were not run.

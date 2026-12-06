# Gemini / AI Studio agent instructions

Follow [AGENTS.md](AGENTS.md) as the repository-wide source of truth.

- Preserve the existing React + TypeScript + Vite architecture.
- Keep navigation state-based; do not add a router without approval.
- Keep voyage, profile, and document data local to the browser unless a separately approved feature changes that model.
- Google sign-in is optional authentication, not cloud backup or synchronization.
- Keep the calculator usable without Firebase configuration.
- Vite `VITE_*` values are public and injected at build time. Never add service-account credentials or private keys.
- Preserve local data formats and test financial-year/date boundaries.
- Make focused changes and verify with `npm test`, `npm run lint`, and `npm run build`.
- Never claim a preview or production deployment works without checking the browser-rendered application.

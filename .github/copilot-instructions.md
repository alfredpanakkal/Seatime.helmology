# GitHub Copilot instructions

Apply [AGENTS.md](../AGENTS.md) as the repository-wide engineering contract.

For every change:
- Inspect existing patterns and tests first.
- Make a minimal, focused patch; avoid unrelated cleanup.
- Preserve localStorage keys, profile/voyage data shapes, and date calculation semantics.
- Keep guest mode and local calculations usable when Firebase is not configured.
- Treat `VITE_*` Firebase settings as public client configuration; never commit private credentials.
- Google sign-in does not currently sync voyage records.
- Use shared design tokens and retain responsive and accessible behaviour.
- Run tests, TypeScript checking, and the production build; report any unrun checks honestly.
- Do not deploy, merge, or alter production configuration unless explicitly requested.

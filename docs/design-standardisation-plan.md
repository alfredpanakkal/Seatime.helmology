# Helm.Seatime design standardisation audit and implementation plan

**Audit baseline:** `main` at `0b2f37455431c662d2d515b39df9fddf0a44aab5` (13 December 2026)
**Reference:** `helmology/docs/HELM-DESIGN-STANDARD.md` v1.0, `helmology/DESIGN.md`, and the live Helm.Ports source implementation.
**Scope:** visual system, themes, shared interface components, responsive behaviour, accessibility and design documentation. No calculator, persistence, routing, offline or cloud-sync redesign.

## Phase 1 — Findings

### Genuine design inconsistencies

1. **Brand tokens are stale.** `src/index.css` and `design-system.md` still define the Ports blue palette (`#1DA1F2`, `#1688CC`, `#0879B9`, `#147DBA`) as shared brand colours. The central standard now defines Moss green. The dark palette also uses the older slate-green values rather than the central dark canvas, surfaces, text and accent.
2. **Theme is not applied before first paint.** `src/App.tsx` applies `data-theme` in a React effect. The HTML loading shell in `index.html` independently follows OS preference with stale slate colours and Cinzel typography. A stored explicit Light/Dark preference can therefore flash the wrong appearance.
3. **Theme documentation is obsolete.** `design-system.md` describes only `slate-green` and `dark-night`, says the theme model follows Ports blue, and omits the existing System option. The app already defaults new users to `system` and stores the preference under `seafarer_theme_preset`.
4. **Font implementation is inconsistent with the standard.** Inter is already the app font, but `index.html` also downloads Cinzel and uses it in the loading shell. Remove the extra display family from ordinary application UI.
5. **Shared controls have inconsistent minimum sizes.** Global form primitives target 44px, but the page-level CSS overrides form controls to 42px. Several small icon/dialog/settings controls use 36–40px targets. Review shared controls and frequent actions without forcing every compact metadata chip to 44px.
6. **Error handling exposes implementation diagnostics.** `src/main.tsx` renders raw error messages, stack traces, React component stacks, browser details and page metadata directly on the failure screen. This is not a user-safe recovery experience.
7. **Standalone 404 is out of date.** `public/404.html` has an independent slate/blue-green palette, ignores the saved theme choice, and uses older surface/text colours rather than the shared Moss roles.
8. **Some interface hierarchy is over-carded / over-rounded.** Multiple pages combine nested bordered panels, `shadow-sm`, 16–24px radii and very small labels. Treat this as a targeted consistency issue; retain panels where they group calculator data or editable workflows.
9. **Numeric data formatting is partly correct already.** Many metrics and date values use `font-mono` and `tabular-nums`. Preserve these patterns; add tabular numerals only where calculated numeric output currently lacks them.

### Intentional product-specific choices to preserve

- State-based navigation and the mobile bottom navigation.
- Dense calculator panels, voyage ledger tables, NRI thresholds, financial-year summaries, chart colour series and tax result presentation.
- Amber, red and rose for expiry, tax, validation, destructive and threshold states; these are semantic, not brand accents.
- Monospace/tabular numerals for dates, currency and calculated day counts.
- Font-scale setting (90/100/110), existing page structure, charting and modal workflows.
- The existing branded 404 illustration and Seatime-specific logbook copy, after its palette/theme is aligned.

### Technical and accessibility issues to verify/fix

- Add a pre-hydration theme bootstrap using the existing storage key and legacy values; default invalid/missing values to System. Keep `slate-green` and `dark-night` as persisted compatibility values.
- Ensure imported backup settings accept `system` as well as the two legacy explicit values; current import code accepts only `dark-night` and `slate-green`.
- Keep the current theme storage key and all other localStorage keys/data shapes unchanged.
- Align CSS tokens and root `color-scheme` with selected System/Light/Dark theme.
- Check the fixed desktop/mobile navigation, dialogs, forms and data tables at 320px, common Android widths, tablet and desktop. Do not globally remove overflow clipping that currently protects the layout.
- Ensure focus rings, labels, dialog names, keyboard actions and reduced-motion rules remain present.
- Use automated contrast checks on the semantic Moss text/accent/focus pairs and manual review for semantic warning/error/result colours.
- Review `src/main.tsx` startup failure screen and `public/404.html` separately; both must work without the React bundle.

### Files requiring changes

| File | Planned work |
|---|---|
| `src/index.css` | Replace stale shared blue/slate tokens with semantic Moss light/dark roles; align 44px form controls and shared focus/number styles; preserve semantic status colours and existing component-specific layout rules. |
| `index.html` | Add a small pre-hydration theme bootstrap using the established key; update static theme colours and loading shell to Moss/Inter; remove Cinzel request. Preserve SEO, structured data, PWA metadata and entry point. |
| `src/App.tsx` | Preserve theme state/key; allow System when importing existing backup settings; keep export compatibility and all data structures untouched. |
| `src/components/About.tsx` | Ensure appearance choices remain System/Light/Dark and meet minimum target size; retain text-scale control and existing settings workflow. |
| `src/components/Dashboard.tsx` | Replace the legacy blue chart fallback with the shared Moss accent; retain the chart data and semantic status colours. |
| `src/components/SeatimeAnalytics.tsx` | Replace legacy blue chart fallbacks with the shared Moss accent; retain chart series and numeric presentation. |
| `src/main.tsx` | Replace raw-diagnostic failure UI with a plain-language, branded recovery screen; keep technical details in developer console only. |
| `public/404.html` | Align standalone 404 with Moss and the saved System/Light/Dark preference; retain Seatime recovery copy and standalone resilience. |
| `design-system.md` | Replace obsolete Ports-blue/2-theme guidance with the central Helm Moss contract and document Seatime-specific exceptions. |
| `tests/theme-standard.test.mjs` (new) | Add focused source-level regression checks for theme bootstrap, legacy storage key/values, System import compatibility and semantic theme tokens. |
| `tests/startup-error.test.mjs` (new, if source checks remain useful) | Guard against rendering stack traces/technical diagnostics in the user-facing failure view. |

### Explicitly protected files and behaviour

Do not modify `src/utils/calc.ts`, `src/types.ts`, `src/utils/safeStorage.js`, `src/utils/contractProjection.js`, Firestore rules, Firebase configuration, `src/lib/cloudSave.ts`, service-worker caching logic, route/navigation identifiers, storage keys, serialized profile/voyage/document shapes, import/export payload shape, SEO metadata, sitemap, robots or guide content. Changes to `src/App.tsx` are limited to theme setting compatibility.

No dependency additions, authentication changes, cloud synchronisation, telemetry, backend changes or calculation rewrites.

## Prioritised implementation sequence

1. **Phase 2 — Foundation:** Moss semantic tokens; Inter-only interface; pre-hydration System/Light/Dark resolution; preserve stored values and imported backup settings.
2. **Phase 3 — Components and states:** Shared control sizing/focus; align About theme controls; make startup failure and 404 pages theme-aware and user-safe; update this design-system document.
3. **Phase 4 — Responsive/accessibility:** Fix only confirmed 320px/mobile/tablet overflow and undersized primary controls; validate keyboard/focus, contrast, reduced motion and text scaling.
4. **Phase 5 — Verification:** Existing Node tests, focused new regression tests, TypeScript, production build, Firestore rules suite where environment permits, source/diff checks for protected calculation/storage/SEO/offline files, and responsive/theme review.
5. **Phase 6 — Delivery:** One focused PR to `main`; inspect complete diff, wait for CI, review and resolve findings, merge only if all gates pass, then verify the merged SHA on `main`.

## Measurable acceptance criteria

- Light tokens: canvas `#FAFAF7`, surface `#FFFFFF`, subtle surface `#F0F2EE`, text `#1D211E`, muted `#5D665F`, accent `#2F6B4F`, accent surface `#DDEFE0`, focus `#2F6B4F`.
- Dark tokens: canvas `#0E1210`, surface `#151A17`, subtle surface `#1B211E`, text `#E9EDE9`, muted `#9FA69F`, accent/focus `#8FCBA8`, accent surface `#1C2A22`.
- New users resolve to System; saved Light/Dark choices override OS preference; System tracks OS changes; old stored values continue to work.
- Correct theme is applied before React hydration and to the standalone 404 page.
- All ordinary interface typography uses Inter/system sans; tabular values retain tabular numerals.
- Shared text inputs/selects/textareas and primary/common actions are at least 44px high; keyboard focus is visible.
- No page-level horizontal overflow at 320px, 360px, 390px, 768px, 1024px and 1440px; intentional table scrolling remains contained.
- Startup failures show a useful explanation and recovery action without exposing stack traces to users.
- Existing test suite, new regression tests, TypeScript check and production build pass. Firestore emulator suite passes where the emulator can run.
- No changes to calculation algorithms, persisted schemas/keys, cloud/offline behaviour, SEO metadata or routes.

## Impeccable skill availability

The Impeccable design skill is not installed in the available skill catalogue for this session. The existing branded 404 is therefore assessed against the central standard and the repository's existing design guidance; no Impeccable skill pass is claimed.

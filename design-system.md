# Helm.Seatime design system

> **Version:** 3.0 — Helm Moss aligned  
> **Reference:** [Helmology Unified Design Standard](https://github.com/alfredpanakkal/helmology/blob/main/docs/HELM-DESIGN-STANDARD.md)  
> **Product:** Sea-time, voyage and Indian NRI calculator for seafarers.

This document defines Seatime's application-level implementation of the shared Helm design standard. It is subordinate to the central standard; it preserves Seatime-specific calculator, ledger and data-presentation patterns.

## 1. Design principles

- Use the shared Helm Moss foundation: warm neutral light canvas, low-glare dark canvas, restrained green accent and semantic status colours.
- Prioritise calculation accuracy, readable numeric output and clear next actions over decoration.
- Preserve the existing Seatime navigation, calculator workflows, chart layouts and mobile bottom navigation.
- Use semantic tokens in `src/index.css`; do not introduce another theme system or hardcode brand colours in shared controls.
- Use cards and recessed panels only to group meaningful calculator or record content.
- Keep local-first operation, offline access and existing data formats unchanged.

## 2. Theme behaviour

The root `data-theme` attribute supports these persisted values:

| Setting | Stored value | Behaviour |
|---|---|---|
| System (default) | `system` | Follows the operating-system appearance and updates when it changes. |
| Light | `slate-green` | Explicit Helm Moss light appearance. |
| Dark | `dark-night` | Explicit Helm Moss dark appearance. |

The existing `seafarer_theme_preset` localStorage key and legacy values are retained for compatibility. A small inline bootstrap in `index.html` applies the selected theme before the loading shell and React application render. The standalone 404 page uses the same key and behaviour.

The application must not replace a saved explicit choice with the system preference. The document `color-scheme` and browser theme colour follow the resolved appearance. Imported backup settings may include System, Light or Dark.

## 3. Semantic colour tokens

| Role | Light | Dark |
|---|---|---|
| Canvas | `#FAFAF7` | `#0E1210` |
| Surface | `#FFFFFF` | `#151A17` |
| Recessed surface | `#F0F2EE` | `#1B211E` |
| Primary text | `#1D211E` | `#E9EDE9` |
| Muted text | `#5D665F` | `#9FA69F` |
| Primary accent | `#2F6B4F` | `#8FCBA8` |
| Accent surface | `#DDEFE0` | `#1C2A22` |
| Focus | `#2F6B4F` | `#8FCBA8` |
| Border | `rgb(0 0 0 / 10%)` | `rgb(255 255 255 / 8%)` |

Shared semantic roles are exposed as `--app-bg`, `--app-surface`, `--app-recessed`, `--app-border`, `--app-text`, `--app-muted`, `--app-primary`, `--app-primary-hover`, `--app-primary-contrast`, `--app-light-accent`, `--app-link`, `--app-focus`, `--app-success`, `--app-warning`, `--app-error` and `--app-info`.

Use green for brand actions, links and selected navigation. Keep amber for warnings and thresholds, red/rose for errors, destructive actions and expiry, and blue for genuine informational content. These colours must be paired with text or icons; they are not alternate brand accents.

## 4. Typography and numeric data

- Inter is the interface family, followed by system sans-serif fallbacks.
- System monospace is reserved for technical labels and tabular data.
- Use tabular numerals for dates, currency, day counts and calculated metrics.
- The existing 90%, 100% and 110% text-scale setting remains available.
- Avoid display fonts in application screens and avoid meaningful text below 12px where layout permits.

## 5. Layout and components

- Keep the established responsive shell: desktop sidebar, compact mobile header and bottom navigation.
- Use the existing 4px spacing rhythm and 12px panel / 8px control radii.
- Cards use the shared surface and border tokens without default shadows.
- Primary actions use `.btn-primary-cta`; secondary actions remain neutral.
- Inputs have persistent labels, theme-aware surfaces and a 44px minimum height.
- Common actions and icon-only controls target at least 44px.
- Keep data tables readable; constrain horizontal scrolling to the table region rather than the page.
- Preserve calculator-specific charts, progress indicators, tax breakdowns and NRI threshold presentation.

## 6. Responsive behaviour

- Phones: 320–430px, compact content with a single consistent 16px page gutter, safe-area-aware bottom navigation and contained table scrolling.
- The mobile bottom bar shows four primary destinations plus More (five visible controls); secondary destinations remain accessible from More.
- The dashboard uses a full-width NRI summary with a two-column grid for supporting metrics where content permits. NRI and financial-year summaries use compact empty states, and analytics cards reduce padding on phones while keeping table scrolling contained.
- Tablets: 768–1023px, collapse multi-column content in a logical reading order.
- Desktop: 1024px and wider, retain the sidebar and readable content width.
- Test 320px, 360px, 390px, 430px, 768px, 1024px and 1440px viewports.
- Browser zoom and the font-scale control must remain usable.

## 7. Accessibility and motion

- Target WCAG 2.2 AA: 4.5:1 normal text contrast and 3:1 large text / meaningful control boundaries.
- Maintain a visible 2px focus outline with 2px offset.
- Keep keyboard access, accessible names, persistent form labels and status announcements.
- Do not communicate status by colour alone.
- Respect `prefers-reduced-motion`.
- Verify dialogs, menus, tables and charts in all themes; automated checks do not replace keyboard and visual review.

## 8. Product-specific exceptions

- The mobile bottom navigation is retained because it supports frequent voyage and calculator tasks.
- Dense numeric panels, financial-year tables, tax calculations and chart series remain domain-specific.
- Amber, red, rose and informational blue remain semantic result/status colours.
- Monospace/tabular numerals remain appropriate for dates, currency and calculated values.

## 9. Protected behaviour

Design changes must not alter calculation algorithms, voyage records, financial-year boundaries, NRI day-count rules, storage keys or serialized data shapes, localStorage/IndexedDB behaviour, import/export payloads, Firebase backup/restore, service-worker caching, offline operation, navigation identifiers, URLs, SEO metadata or structured data.

## 10. Verification

Use `npm test`, `npm run lint` and `npm run build`. Run `npm run test:rules` when Firestore rules change. Check System/Light/Dark persistence, theme bootstrap, backup import, startup recovery, 404 rendering, reduced motion, keyboard focus and responsive layouts. Record any environment-dependent check that could not be run.

 
## Simple and Advanced interface modes

- The default interface mode is **Simple**. It keeps the dashboard and Sailing Log as the primary destinations and prioritises the active-contract calculator.
- **Advanced** reveals the full navigation, dashboard quick actions, voyage-history panel and financial-year charting without changing the underlying page identifiers or calculation behaviour.
- Store this presentation preference separately from voyage/profile data. It must never be included in the voyage backup schema or cloud backup payload.
- Switching back to Simple from an advanced-only page returns the user to Dashboard; it must not clear, migrate or rewrite their voyage records.
- Keep the mode selector keyboard-operable, visibly selected, and available at mobile and desktop widths.


## 11. Mobile-first content and density rules

- Mobile working views are calculator-first: hide the long-form homepage SEO guide, article collection and FAQ block below the application at widths below 768px. Keep dedicated guide URLs intact and retain the long-form guide on desktop.
- Do not hide essential calculator instructions, validation, legal/tax disclaimers or contextual warnings. Those belong beside the relevant input or result.
- Use compact mobile card padding (normally 12–16px) and tighter section gaps. Apply exceptions where a complex form or result needs additional breathing room.
- Group related metrics into compact grids when labels remain readable. Avoid forcing three narrow columns on small phones; use two columns where that improves scanning.
- Keep primary calculator inputs, action and result in one clear workflow. Secondary details may follow, but do not add nested menus for simple choices.
- Preserve minimum 44px interactive targets even when surrounding cards are reduced.
- Simple/Advanced controls and responsive content visibility are independent: Advanced must not restore long-form articles or FAQs on mobile.
- Desktop retains educational content and detailed reading areas; do not remove dedicated guide routes or their content as part of mobile simplification.

# Universal UI/UX Design System

> **Version:** 2.3 — Ports-aligned, mobile-first, contrast-aware  
> **Target devices:** Phones (320–430px), tablets (768–1023px), desktop (1024px+)  
> **Design principle:** Less, but better. Prioritize clarity, useful hierarchy, and predictable interaction over decoration.

This document is the source of truth for the visual tokens and shared component conventions used by Helm.seatime. Its light palette follows the live Helm.Ports interface; its dark palette is adapted for comfortable maritime use.

---

## 1. Core principles

- **Shared Helm identity:** Use the same warm-neutral canvas, clean white surfaces, blue primary accent, muted sage secondary accent, and restrained borders as Helm.Ports.
- **Content first:** Use whitespace and surface contrast to group related information. Avoid unnecessary nested cards and decorative borders.
- **One visual language:** Use the shared CSS variables in `src/index.css`; do not introduce per-screen theme palettes.
- **Flat surfaces:** Cards use a 1px border and no default shadow. Elevation should be exceptional and communicate a real layer.
- **Clear action hierarchy:** Give each primary workflow one visually dominant action. Secondary actions should remain visually quieter.
- **Progressive disclosure:** Keep infrequent tools, export options, and detailed records out of the primary visual path until needed.
- **Accessible by default:** Preserve visible keyboard focus, sufficient contrast, reduced-motion support, and usable touch targets.

## 2. Theme tokens

The application switches themes using the `data-theme` attribute on the root element. Supported values remain `slate-green` (light) and `dark-night` (dark), preserving existing stored theme preferences.

### Light theme — Helm.Ports aligned

| Token | Value | Purpose |
|---|---|---|
| `--app-bg` | `#FAFAF7` | Warm page canvas |
| `--app-surface` | `#FFFFFF` | Cards and dialogs |
| `--app-recessed` | `#F3F5F1` | Insets and grouped controls |
| `--app-border` | `#E1E1DE` | Dividers and boundaries |
| `--app-text` | `#1D211E` | Primary text |
| `--app-muted` | `#5D665F` | Secondary text |
| `--app-primary` | `#1DA1F2` | Ports blue accent |
| `--app-primary-hover` | `#1688CC` | Hover accent |
| `--app-primary-contrast` | `#10212B` | Accessible text on blue actions |
| `--app-light-accent` | `#E8F3EC` | Soft sage surface |
| `--app-secondary` | `#A9D3BB` | Sage secondary accent |
| `--app-link` | `#0879B9` | Text links with AA contrast |\n| `--app-focus` | `#147DBA` | Keyboard focus and control boundary |
| `--overlay-bg` | `rgba(18, 25, 22, 0.48)` | Modal backdrop |

### Dark theme — maritime adaptation

| Token | Value | Purpose |
|---|---|---|
| `--app-bg` | `#101715` | Page canvas |
| `--app-surface` | `#18211D` | Cards and dialogs |
| `--app-recessed` | `#202B25` | Insets and grouped controls |
| `--app-border` | `#34433B` | Dividers and boundaries |
| `--app-text` | `#F2F5F3` | Primary text |
| `--app-muted` | `#A5B2AA` | Secondary text |
| `--app-primary` | `#55B8EE` | Accessible blue accent |
| `--app-primary-hover` | `#78C9F3` | Hover accent |
| `--app-primary-contrast` | `#10212B` | Text on blue actions |
| `--app-light-accent` | `#263B30` | Soft sage surface |
| `--app-secondary` | `#A9D3BB` | Sage secondary accent |
| `--app-link` | `#78C9F3` | Links |\n| `--app-focus` | `#78C9F3` | Keyboard focus and control boundary |
| `--overlay-bg` | `rgba(3, 8, 6, 0.78)` | Modal backdrop |

The blue and sage values are shared brand cues. The dark surfaces are an adaptation, not a claim that Helm.Ports currently exposes a complete dark theme. Use `--app-primary-contrast` for text placed on primary-action backgrounds; do not hardcode white text.

The root `color-scheme` follows the active theme so native form controls use the appropriate browser appearance.

JavaScript components that render theme-dependent visuals (including Chart.js) must read the selected application theme from the root `data-theme` attribute. Do not use the operating-system preference as a substitute for the user's in-app appearance setting.

## 3. Typography

Keep the existing **Inter** family and font-scale control. Use the system monospace stack only where tabular or technical values benefit from it. This visual alignment does not require a font change.

| Role | Size | Weight |
|---|---:|---:|
| Primary metric | 28–32px | 800–900 |
| Screen title (H1) | 20–22px | 700–800 |
| Section title (H2) | 14–16px | 700 |
| Body | 14px | 400–500 |
| Secondary label | 12–13px | 400–500 |

Prefer 12px or larger for meaningful information. Smaller text is reserved for non-essential metadata.

The font-scale control supports 90%, 100%, and 110% through the root font-size multiplier. It must not use browser zoom.

## 4. Spacing and shape

Use a 4px spacing scale: `4px`, `8px`, `12px`, `16px`, `20px`, `24px`, and `32px`.

- Screen padding: 16px on phones; 24–32px on larger screens.
- Section spacing: 16–20px.
- Card padding: 16–20px.
- Control spacing: 8–12px.

| Element | Radius |
|---|---:|
| Outer cards | 12px |
| Inputs and controls | 10px |
| Insets | 10px |
| Pills and chips | 9999px |

These radii follow the compact, restrained treatment observed in Helm.Ports; preserve larger radii only where an existing interaction clearly requires them.

## 5. Responsive layout

### Phones (320–430px)

- Use a compact header and fixed bottom navigation.
- Keep interactive targets at least 44px high and wide where practical.
- Use a single-column content flow.
- Avoid page-level horizontal scrolling; constrain intentional horizontal scrolling to data tables or filter strips.
- Account for device safe areas around fixed navigation and bottom actions.

### Tablets and desktop (768px+)

- Use the icon sidebar at medium widths and the expanded sidebar at large widths.
- Use responsive content grids with a sensible maximum width.
- Preserve a clear reading order when columns collapse.

## 6. Shared components

### Primary action — `.btn-primary-cta`

- Background: `var(--app-primary)`.
- Foreground: `var(--app-primary-contrast)`.
- Minimum height: 44px.
- Radius: `var(--app-control-radius)`.
- Use a restrained hover transition and press feedback.
- Disabled actions must be visually distinct and must not animate as active actions.

### Cards and insets

- Cards use `var(--app-surface)`, `var(--app-border)`, and `var(--app-card-radius)`.
- Insets use `var(--app-recessed)`, `var(--app-border)`, and `var(--app-control-radius)`.
- Do not add shadows by default.

### Progress indicators

- Track: `var(--app-light-accent)`.
- Progress: `var(--app-primary)`.
- Typical diameter: 116–140px, subject to available space.
- The center value must remain readable and should not rely on color alone.

### Chips and filters

- Selected: primary background with the matching contrast token for text.
- Unselected: surface background with the standard border.
- Minimum height: 36px; use 44px where the chip is a primary touch target.
- Horizontal overflow should be deliberate and usable on touch devices.

## 7. Accessibility and interaction

- Aim for WCAG 2.2 AA contrast: 4.5:1 for normal text and 3:1 for large text and meaningful UI boundaries.
- Use `--app-primary-contrast` for text placed on primary-action backgrounds.
- Preserve a visible 2px keyboard focus outline with a 2px offset using `--app-focus`; keep text links on `--app-link` rather than the lighter decorative accent.
- Provide at least 44px touch targets for primary navigation and common actions.
- Do not communicate status through color alone.
- Respect `prefers-reduced-motion`.
- This token specification does not certify every screen. Individual components still require contrast, keyboard, and touch-target verification.

## 8. Existing product components

- **Sea Time Transcript:** Print-ready sea-service summary in `SailingLog.tsx`.
- **Active Contract Tracker and NRI Predictor:** Dashboard tools in `Dashboard.tsx`.
- **Maritime Document Vault:** Document tracking in `About.tsx`.

These components must follow the shared tokens and interaction rules above.

# Universal UI/UX Design System

> **Version:** 2.2 — Mobile-first, minimal, contrast-aware  
> **Target devices:** Phones (320–430px), tablets (768–1023px), desktop (1024px+)  
> **Design principle:** Less, but better. Prioritize clarity, useful hierarchy, and predictable interaction over decoration.

This document is the source of truth for the visual tokens and shared component conventions used by the Seafarer NRI Seatime & Tax Calculator.

---

## 1. Core principles

- **Content first:** Use whitespace and surface contrast to group related information. Avoid unnecessary nested cards and decorative borders.
- **One visual language:** Use the shared CSS variables in `src/index.css`; do not introduce per-screen theme palettes.
- **Flat surfaces:** Cards use a 1px border and no default shadow. Elevation should be exceptional and communicate a real layer.
- **Clear action hierarchy:** Give each primary workflow one visually dominant action. Secondary actions should remain visually quieter.
- **Progressive disclosure:** Keep infrequent tools, export options, and detailed records out of the primary visual path until needed.
- **Accessible by default:** Preserve visible keyboard focus, sufficient contrast, reduced-motion support, and usable touch targets.

---

## 2. Theme tokens

The application switches themes using the `data-theme` attribute on the root element. The supported values are `slate-green` (light) and `dark-night` (dark).

### Light theme

| Token | Value | Purpose |
|---|---|---|
| `--app-bg` | `#F7F9F8` | Page canvas |
| `--app-surface` | `#FFFFFF` | Cards and dialogs |
| `--app-recessed` | `#F3F6F4` | Insets and grouped controls |
| `--app-border` | `#E7ECE9` | Dividers and boundaries |
| `--app-text` | `#172033` | Primary text |
| `--app-muted` | `#667085` | Secondary text |
| `--app-primary` | `#1F7A3B` | Primary accent |
| `--app-primary-hover` | `#17632F` | Hover accent |
| `--app-primary-contrast` | `#FFFFFF` | Text on primary actions |
| `--app-light-accent` | `#EAF7EE` | Soft accent surface |
| `--overlay-bg` | `rgba(15, 20, 30, 0.45)` | Modal backdrop |

### Dark theme

| Token | Value | Purpose |
|---|---|---|
| `--app-bg` | `#0F172A` | Page canvas |
| `--app-surface` | `#1E293B` | Cards and dialogs |
| `--app-recessed` | `#0A0F1D` | Insets and grouped controls |
| `--app-border` | `#334155` | Dividers and boundaries |
| `--app-text` | `#F8FAFC` | Primary text |
| `--app-muted` | `#94A3B8` | Secondary text |
| `--app-primary` | `#22C55E` | Primary accent |
| `--app-primary-hover` | `#4ADE80` | Hover accent |
| `--app-primary-contrast` | `#0F172A` | Text on primary actions |
| `--app-light-accent` | `#14532D` | Soft accent surface |
| `--overlay-bg` | `rgba(2, 6, 23, 0.75)` | Modal backdrop |

The primary-action foreground is theme-specific. Do not hardcode white text on the dark-theme green accent: use `var(--app-primary-contrast)`.

The root `color-scheme` follows the active theme so native form controls use the appropriate browser appearance.

JavaScript components that render theme-dependent visuals (including Chart.js) must read the selected application theme from the root `data-theme` attribute. Do not use the operating-system preference as a substitute for the user's in-app appearance setting.

---

## 3. Typography

Use **Inter** for headings, body text, and controls. Use the system monospace stack only where tabular or technical values benefit from it.

| Role | Size | Weight |
|---|---:|---:|
| Primary metric | 28–32px | 800–900 |
| Screen title (H1) | 20–22px | 700–800 |
| Section title (H2) | 14–16px | 700 |
| Body | 14px | 400–500 |
| Secondary label | 12–13px | 400–500 |

Prefer 12px or larger for meaningful information. Smaller text is reserved for non-essential metadata.

The font-scale control supports 90%, 100%, and 110% through the root font-size multiplier. It must not use browser zoom.

---

## 4. Spacing and shape

Use a 4px spacing scale: `4px`, `8px`, `12px`, `16px`, `20px`, `24px`, and `32px`.

- Screen padding: 16px on phones; 24–32px on larger screens.
- Section spacing: 16–20px.
- Card padding: 16–20px.
- Control spacing: 8–12px.

| Element | Radius |
|---|---:|
| Outer cards | 16px |
| Insets | 12px |
| Primary buttons | 16px |
| Pills and chips | 9999px |

---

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

---

## 6. Shared components

### Primary action — `.btn-primary-cta`

- Background: `var(--app-primary)`.
- Foreground: `var(--app-primary-contrast)`.
- Minimum height: 44px.
- Radius: 16px.
- Use a restrained hover transition and press feedback.
- Disabled actions must be visually distinct and must not animate as active actions.

### Cards and insets

- Cards use `var(--app-surface)`, `var(--app-border)`, and a 16px radius.
- Insets use `var(--app-recessed)`, `var(--app-border)`, and a 12px radius.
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

---

## 7. Accessibility and interaction

- Aim for WCAG 2.2 AA contrast: 4.5:1 for normal text and 3:1 for large text and meaningful UI boundaries.
- Use `--app-primary-contrast` for text placed on primary-action backgrounds.
- Preserve a visible 2px keyboard focus outline with a 2px offset.
- Provide at least 44px touch targets for primary navigation and common actions.
- Do not communicate status through color alone.
- Respect `prefers-reduced-motion`.
- This token specification does not certify every screen. Individual components still require contrast, keyboard, and touch-target verification.

---

## 8. Existing product components

- **Sea Time Transcript:** Print-ready sea-service summary in `SailingLog.tsx`.
- **Active Contract Tracker and NRI Predictor:** Dashboard tools in `Dashboard.tsx`.
- **Maritime Document Vault:** Document tracking in `About.tsx`.

These components must follow the shared tokens and interaction rules above.

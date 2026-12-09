# Design Tokens Sheet — Ethiopian School Management ERP

All components and layout primitives consume CSS custom properties defined in `src/index.css` so that any school network ("tenant") can inject its brand colour at runtime without rebuilding or modifying component code.

## 1. Colour Tokens

### Brand Accent (Runtime-Configurable)
Default tenant preset uses **Teal (`#0f766e`)**. Never hard-code hex values inside components.

| Token | Default Value | Purpose |
| :--- | :--- | :--- |
| `--brand-primary` | `#0f766e` | Primary CTAs, active navigation indicators, focus rings |
| `--brand-primary-hover` | `#0d665f` | Hover state for primary buttons |
| `--brand-primary-active` | `#115e59` | Pressed state for primary buttons |
| `--brand-primary-soft` | `#f0fdfa` | Subtle tinted background for active nav items |
| `--brand-primary-border` | `#99f6e4` | Soft border paired with `--brand-primary-soft` |
| `--brand-primary-text` | `#0f766e` | Text accent on light neutral surfaces (contrast 5.4:1 on `#ffffff`) |
| `--brand-on-primary` | `#ffffff` | Foreground text/icons inside primary filled controls (contrast 5.4:1) |
| `--brand-ring` | `rgba(15, 118, 110, 0.35)` | Accessible focus halo |

### Neutral Surfaces & Text (60-30-10 Discipline)
| Token | Value | Contrast on `#ffffff` | Purpose |
| :--- | :--- | :--- | :--- |
| `--surface-ground` | `#f8fafc` | — | Page canvas (60%) |
| `--surface-card` | `#ffffff` | — | Primary cards, tables, drawers, dialogs (30%) |
| `--surface-subtle` | `#f1f5f9` | — | Table headers, secondary panels, skeletons |
| `--surface-border` | `#e2e8f0` | — | Hairline structural dividers & card borders |
| `--surface-border-strong` | `#cbd5e1` | — | Form control borders |
| `--text-primary` | `#0f172a` | `17.4:1` | Headings, table body values, form labels |
| `--text-secondary` | `#475569` | `7.5:1` | Subtitles, secondary descriptions |
| `--text-muted` | `#64748b` | `4.76:1` | Helper text, timestamps, Gregorian secondary dates |

### Semantic Status Colours (Paired with Icon + Text)
| State | Text Token | Background Token | Border Token | Contrast |
| :--- | :--- | :--- | :--- | :--- |
| Success | `--status-success-text` (`#15803d`) | `#f0fdf4` | `#bbf7d0` | `5.0:1` |
| Warning | `--status-warning-text` (`#92400e`) | `#fffbeb` | `#fde68a` | `6.8:1` |
| Danger | `--status-danger-text` (`#b91c1c`) | `#fef2f2` | `#fecaca` | `6.1:1` |
| Info | `--status-info-text` (`#0369a1`) | `#f0f9ff` | `#bae6fd` | `5.6:1` |

---

## 2. Typography Scale

- **Primary Font Stack**: `"Noto Sans Ethiopic", "Noto Sans", system-ui, sans-serif`
- **Monospace / Numeric Codes**: `"JetBrains Mono", ui-monospace, monospace`
- **Tabular Figures**: Applied to all ETB amounts, student IDs, attendance counts, and invoice totals (`font-variant-numeric: tabular-nums`).
- **Amharic Expansion & Line Height**: Amharic labels are 20–40% longer and require vertical room for Ethiopic script ascenders/descenders (`--lh-base: 1.6` in English, `--lh-ethiopic: 1.75` when `html[lang="am"]`).

| Token | Size | Typical Usage |
| :--- | :--- | :--- |
| `--text-xs` | `12px` (`0.75rem`) | Helper text, secondary Gregorian dates, table meta |
| `--text-sm` | `14px` (`0.875rem`) | Body copy, table cells, form inputs, nav items |
| `--text-base` | `16px` (`1rem`) | Primary mobile inputs (prevents iOS zoom), card prose |
| `--text-lg` | `18px` (`1.125rem`) | Card titles, dialog headers |
| `--text-xl` | `20px` (`1.25rem`) | Section headings |
| `--text-2xl` | `24px` (`1.5rem`) | Page titles |
| `--text-3xl` | `30px` (`1.875rem`) | KPI headline figures |

---

## 3. Spacing, Radius, Elevation & Breakpoints

- **Spacing (4px base grid)**: `4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`, `48px`.
- **Touch Targets**: `--touch-target-min: 44px` enforced on all interactive buttons, selects, tabs, and mobile bottom nav items.
- **Radius**: `4px` (sm: tags/checkboxes), `8px` (md: inputs, buttons), `12px` (lg: cards, dialogs), `16px` (xl: mobile drawers).
- **Elevation**: Single-elevation flat cards with `1px solid var(--surface-border)` + optional `--shadow-xs`. Overlays (`Dialog`, `Drawer`, `Toast`) use `--shadow-overlay`.
- **Breakpoints**:
  - Mobile baseline: `360px` (`< 768px`: single-column cards, bottom nav max 5 items + More drawer, zero horizontal scroll)
  - Tablet: `768px` (`md:`)
  - Desktop: `1024px` (`lg:`) & `1440px` (`xl:`: persistent `264px` sidebar + fluid workspace)

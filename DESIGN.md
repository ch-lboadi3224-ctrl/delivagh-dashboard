# Delivagh design system

Delivagh is a WhatsApp assistant for small businesses in Ghana: chop bars, pharmacies, boutiques, salons and provision shops. The look is **clean**: white space, neutral greys, one green, and the product itself as the picture. Leonard asked for this on 2026-12-23. Do not add patterns, textures or cultural motifs such as kente.

Corners are soft: 8px for controls, 12px for dashboard panels, 16 to 24px for homepage cards and the phone. Panels have a thin border and almost no shadow. Shadows are for things that float.

The same tokens drive every surface. They are CSS variables on `.dx` in `src/ui/dash.css`:
- **Homepage and legal pages**: `src/ui/site.css` (`st-`), sections in `src/landing/`
- **Sign in, sign up**: `src/ui/AuthShell.jsx`, `src/ui/auth.css`
- **Vendor dashboard**: `src/ui/dash.css`, `src/ui/assistant.css`, `src/dash/` (Today by the hour, board, charts, motion)
- **Admin console**: the same `dx-` classes

## Color

| Token | Light | Role |
|---|---|---|
| `--bg` / `--surface` / `--surface-2` | #f7f8f7 / #fff / #f1f3f2 | Page, panels, tinted areas |
| `--line`, `--line-strong` | #e6e9e7, #d2d8d4 | Borders |
| `--ink`, `--ink-2`, `--ink-3` | #121815, #505a55, #69736e | Text, secondary text, hints |
| `--accent` (+ soft, line) | #0a7a46 | Primary buttons, links, where you are, money that is yours |
| `--attn`, `--danger` (+ soft, line) | | Waiting on the owner; errors and rejecting |
| `--st-new`, `--st-active`, `--st-done`, `--st-off` | | Order status only |

Order status has one color everywhere: amber is new, blue is in progress, green is delivered, grey is cancelled. A label or legend always goes with it. The dashboard and admin have a dark theme (`data-theme="dark"`); the homepage is light only.

## Type

**Geist**, one variable font. Headings and big figures are weight 600 to 650 with tight tracking; body is 400. Money and counts use `.num`. Do not add small labels above headings, all-caps labels, monospace labels, or lists joined with middle dots.

## Dashboard pieces

- **Today by the hour** (`DayStrip`): one column an hour, one block an order, a line for now.
- **Tickets** (`.dx-ticket`): a plain card whose waiting time turns amber after 5 minutes and red after 10.
- **Board** (`.dx-board`): four columns, orders move with their buttons. Phones always get the list.
- **Charts** (`MoneyChart`, `HourMap`): few colors, values shown on hover, focus or tap.
- **Side sheet** (`.dx-overlay.is-side`): orders and customers open from the right on desktop and from the bottom on phones.

## Motion

- Motion shows what changed: an accepted order glides to its new column (`Flip`), the marker slides to the new page (`Marker`), figures count to their new value (`Ticker`).
- Dashboard motion stays under about 400ms. The homepage may take longer to explain something.
- Page changes, closing sheets and the light/dark sweep use view transitions (`src/dash/transition.js`). Browsers without them just switch.
- Animate `transform`, `opacity` and `clip-path`. Buttons press to 0.97. Hover effects sit inside `@media (hover: hover)`.
- `prefers-reduced-motion` removes travel and loops everywhere.

## Words

Plain, friendly English that a shop owner uses: "orders", "chats", "money". Avoid "AI-powered", "seamless" or "leverage". Prices are in GHS and come from `src/plans.js`. Never invent testimonials, customer counts or results.

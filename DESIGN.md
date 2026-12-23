# Delivagh design system

Delivagh is a WhatsApp assistant for small businesses in Ghana: chop bars, pharmacies, boutiques, salons and provision shops. The design is built on one idea, **woven cloth**: an assistant that weaves a shop's chats, orders and money into one piece. The red dot of the logo is one block of that cloth.

**Trade is square, talk is round.** Tickets, buttons, tags, switches and chart blocks have square corners (3 to 6px). Chat bubbles, avatars and the phone mock are round. Nothing else is.

The same tokens drive every surface. They are CSS variables on `.dx` in `src/ui/dash.css`:
- **Homepage and legal pages**: `src/ui/site.css` (`st-`), sections in `src/landing/`
- **Sign in, sign up**: `src/ui/AuthShell.jsx`, `src/ui/auth.css`
- **Vendor dashboard**: `src/ui/dash.css`, `src/ui/assistant.css`, `src/dash/` (Today's strip, board, charts, motion)
- **Admin console**: the same `dx-` classes

## Color

| Token | Light | Role |
|---|---|---|
| `--bg` / `--surface` / `--surface-2` | #f3f7f3 / #fff / #e6eee7 | Page, panels, tinted areas |
| `--ink`, `--ink-2`, `--ink-3` | #0c1f16, #41554a, #5c6f64 | Text, secondary text, hints |
| `--accent` | #0a7a46 | Primary buttons, links, money that is yours |
| `--forest` | #0a3325 | Sidebar, Today's strip, dark sections |
| `--gold` | #ffc21a | Where you are (nav marker), new orders |
| `--red` / `--red-deep` | #ff4a35 / #d9301d | The dot, the "now" needle, late orders, counts |
| `--blue` | #2743d9 | Orders in progress, the owner's own messages |
| `--attn`, `--danger` (+ soft, line) | | Waiting on the owner; errors and rejecting |

Order status has one color everywhere: gold is new, blue is in progress, green is delivered, grey-green is cancelled. A label or legend always goes with it. The dashboard and admin have a dark theme (`data-theme="dark"`); the homepage is light only.

## Type

**Archivo**, one variable font. Headings and big figures are wide and heavy (`font-stretch` 108 to 118%, weight 750 to 800, tight tracking). Body is normal width, weight 450. Money and counts use `.num`. Do not add small labels above headings, all-caps labels, monospace labels, or lists joined with middle dots.

## The cloth

`src/ui/Cloth.jsx` draws it with WebGL (`src/ui/weave.js`). Each kind of shop has its own pattern, and changing `kind` re-weaves it. Use it in the homepage hero and closing section and beside the sign-in forms, never inside the dashboard. Without WebGL it falls back to a CSS stripe.

## Dashboard pieces

- **Today's strip** (`DayStrip`): one column an hour, one block an order. Empty threads are hours still to come.
- **Tickets** (`.dx-ticket`): torn lower edge, top bar green, then gold after 5 minutes, then red after 10.
- **Board** (`.dx-board`): four columns, orders move with their buttons. Phones always get the list.
- **Charts** (`MoneyChart`, `HourMap`): few colors, values shown on hover, focus or tap.
- **Side sheet** (`.dx-overlay.is-side`): orders and customers open from the right on desktop and from the bottom on phones.

## Motion

- Motion shows what changed: an accepted order glides to its new column (`Flip`), the gold marker slides to the new page (`Marker`), figures count to their new value (`Ticker`).
- Dashboard motion stays under about 400ms. The homepage may take longer to explain something.
- Page changes, closing sheets and the light/dark sweep use view transitions (`src/dash/transition.js`). Browsers without them just switch.
- Animate `transform`, `opacity` and `clip-path`. Buttons press to 0.97. Hover effects sit inside `@media (hover: hover)`.
- `prefers-reduced-motion` removes travel and loops everywhere.

## Words

Plain, friendly English that a shop owner uses: "orders", "chats", "money". Avoid "AI-powered", "seamless" or "leverage". Prices are in GHS and come from `src/plans.js`. Never invent testimonials, customer counts or results.

# Delivagh design system

Delivagh is a WhatsApp AI assistant for small businesses in Ghana: chop bars, pharmacies, boutiques and salons. The look is calm, practical and warm, like a well-kept shop counter rather than a tech startup. It should feel trustworthy to a shop owner on a phone with a weak signal.

The same tokens drive three surfaces:
- **Homepage and legal pages**: `src/ui/site.css`, `st-` classes
- **Vendor dashboard**: `src/ui/dash.css`, `src/ui/assistant.css`, `dx-` classes
- **Admin console**: the same `dx-` classes as the dashboard

The tokens are CSS variables on `.dx` in `src/ui/dash.css`. Pages use the variable names and never raw values. The exceptions are the WhatsApp phone mock and the dark closing band and footer on the homepage, which use fixed colors.

## Color

The palette has one accent. Amber means "waiting on you" and red means a problem. Nothing else is colored.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--bg` | #f4f2ec | #12110f | Page background (warm paper) |
| `--surface` | #fcfbf8 | #1a1916 | Panels, cards, inputs |
| `--surface-2` | #f0ede5 | #22201c | Tinted sections, segmented controls, hover |
| `--line` / `--line-strong` | #e2ddd1 / #cfc8b8 | #2d2a25 / #3d3932 | Hairlines and input borders |
| `--ink` | #1b1a17 | #eeebe4 | Text and headings |
| `--ink-2` | #57534a | #b1ab9f | Secondary text |
| `--ink-3` | #8a8478 | #7f7a70 | Hints, labels, timestamps (large or small text only, never body copy) |
| `--accent` | #1f6b48 | #57b583 | Primary buttons, links, selected states, the bot |
| `--accent-soft` / `--accent-line` | tints | tints | Selected backgrounds, assistant bubbles |
| `--attn` (+ soft, line) | #a85a06 | #e5a24a | Waiting for the owner: new orders, chats handed over, expenses |
| `--danger` (+ soft, line) | #b3261e | #f08277 | Errors, cancel, delete, out of stock |

There are no gradients, except one faint radial highlight on the dark green closing band.

The homepage is light only. The dashboard and admin console have a dark theme through `data-theme="dark"`.

## Typography

- **Raleway** for everything. Weight 500 is the body weight, because Raleway's 400 looks thin. Headings use 700 to 800 with tight tracking (−0.02em to −0.045em). The `lnum` feature is on so numbers line up.
- **Geist Mono** only for small labels: step numbers, the "Made for" band, and code-like text.
- Money and counts use `.num`, which sets tabular figures.

Type scale:

| Use | Size | Line height |
|---|---|---|
| Homepage h1 | 40 to 68px (fluid) | 1.02 |
| Homepage h2 | 30 to 44px (fluid) | 1.06 |
| Dashboard page title | 32px (26px on phones) | 1.1 |
| Card or section heading | 18 to 20px | 1.25 |
| Homepage body | 16px (lede 16 to 18px) | 1.6 |
| Dashboard body | 14px | 1.45 |
| Hints and labels | 12 to 13px | 1.4 |

Homepage paragraphs are capped at 46 to 60 characters per line.

## Spacing and layout

- A 4px base, and in practice 4, 8, 12, 16, 20, 24, 28, 32, 44 and 56.
- Homepage sections have 64 to 112px of vertical padding, a 1180px content width and 20 to 40px side gutters.
- The dashboard has a 232px sidebar, collapsible to 64px. Below 860px it becomes a bottom tab bar with four tabs and a More sheet. Content padding is 18 to 32px.
- Sections are left-aligned with an asymmetric heading row, with the title on the left and the supporting text on the right. Sections are not centered.

## Shape and depth

- Radius: 5px for tags, 8px for inputs and small buttons, 12px for panels, 18px for homepage plan cards, 22px for the phone mock, and 999px for pills.
- There are two shadows. `--shadow` is a hairline plus a soft drop, for panels. `--shadow-pop` is for overlays, sheets and floating demo cards.
- Hairlines (1px `--line`) and the occasional 1px `--ink` rule at the top of a list do most of the separating. Cards are used only where something is a real object: an order ticket, a plan or a chat.

## Components

- **Buttons** (`.dx-btn`):
  - Default is outlined.
  - `.is-primary` is green and used for one per view.
  - `.is-ghost` is quiet.
  - `.is-danger` has red text.
  - `.is-sm` is the small size.
  - Heights are 36px by default and 30px small, rising to 40px on phones and 46 to 50px on homepage calls to action.
  - The focus style is a 2px accent outline. Disabled buttons drop to 50% opacity.
- **Segmented control** (`.dx-seg`): radio or toggle buttons on `--surface-2`. The selected one is raised onto `--surface`.
- **Tags** (`.dx-tag`): a small dot plus a label, in `is-accent`, `is-attn`, `is-danger`, `is-plain` or `is-outline`.
- **Inputs**: 16px text on phones, so iOS doesn't zoom in.
- **Panels** (`.dx-panel`): a head row with a title, plus a body. KPI strips are one panel split by hairlines, not a row of cards.
- **Chat bubbles**: the customer is white, the assistant is accent-soft and the owner is amber-soft. System notes are centered pills.
- **Sheets** (`.dx-sheet`): centered dialogs on desktop that become bottom sheets on phones.
- **Navigation**: a sticky, blurred top bar on the homepage, and a sidebar or bottom tabs in the app.

## Imagery and icons

- One icon set: `src/ui/Icon.jsx`, a 24px grid with a 1.7 stroke and round caps. Icons never stand in for words.
- There are no stock photos or illustrations. The product is shown through realistic WhatsApp chat mockups (`.dx-phone`) and real dashboard UI.
- Emoji appear only inside the example WhatsApp messages, where real customers would use them.

## Motion

- Entrances use 180 to 600ms with `cubic-bezier(0.2, 0.8, 0.2, 1)`: sections reveal as they scroll into view, and chat messages pop in.
- Hover and selection transitions take 120 to 160ms.
- All of it turns off under `prefers-reduced-motion`.

## Words

- Write plain, friendly English that a shop owner uses: "orders", "chats", "money".
- Avoid words like "AI-powered", "seamless" or "leverage".
- Prices are in GHS. Never invent testimonials, customer counts or results.

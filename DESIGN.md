# Design system — OC Vehicle Scheduling

<!-- impeccable:design-schema 1 -->

## World

**OC Campus Ops.** Operate UI for faculty fleet reservations. Official Oklahoma Christian brand colors: maroon shell, cream page ground, silver/white work surfaces, stamped status markers. Product name: **OC Vehicle Scheduling**.

## Platform

web

## Color

| Role | Token / hex | Use |
|------|-------------|-----|
| Page ground | `background` `#F4ECD0` | OC Cream canvas |
| Surface | `surface` `#FFFFFF` | Panels, tables |
| Ink | `on-surface` `#48111C` | OC Dark Maroon body/headings |
| Shell / primary | `primary` `#811429` | OC Maroon app bar, CTAs, links |
| Soft primary | `primary-container` `#F0D5DA` | Pending stamps, soft fills |
| Muted | `secondary` `#708E9A` | OC Storm labels |
| Soft ground / chrome | `secondary-container` `#D5DFE7` | OC Silver |
| Hairline | `surface-variant` `#E8EEF2` | Table rules, readonly fields |
| Stamp warning | `warning` `#C45C26` | Cancelled / denied / inactive |
| Accents (sparingly) | Marigold `#F9C634`, Ethos `#5EC4B6` | Only when maroon is also present |

## Typography

- Family: **Source Sans 3** (400/500/600/700)
- Headings: 700, slight negative tracking
- Schedule times: tabular numerals
- Status stamps: 0.75rem, 700, uppercase tracking

## Layout

- Top app bar shell (primary maroon) with OC logo + product title → home
- Page header pattern: title + primary CTA (`.oc-page-header`)
- Desktop lists: `.oc-schedule-table` with uppercase column headers on OC Salmon (`#F68D76`) bars with OC Maroon (`#811429`) text and hairlines
- Mobile: schedule strips / cards under `md`
- Cards: flat + border, not elevated stacks

## Components

- Primary: `v-btn.oc-cta` flat primary
- Secondary: text / outlined
- Fields: outlined, comfortable; readonly fields use `.oc-field-readonly`
- Status: `.oc-status--pending|approved|denied`
- Dialogs for create/confirm (product convention)
- Trip schedule: one date-range calendar + separate departure/return times

## Brand assets

- `frontend/public/brand/oc-logo-white.png` — app bar (on maroon)
- `frontend/public/brand/oc-logo-maroon.png` — login / light surfaces
- `frontend/public/brand/fleet-lot.jpg` — fixed blurred fleet-lot atmosphere behind the app shell (cream wash overlay)

## Motion

Minimal. Prefer opacity/state changes; no bounce. Signature is stamped status persistence, not animation.

## Do / Don't

- Do keep status visible when it changes (stamp, don’t vanish)
- Do use tabular times and schedule-column rhythm
- Do keep **OC Vehicle Scheduling** fully readable in the app bar
- Do lead with official OC maroon / cream / silver
- Don’t use purple neon or generic AI gradient themes
- Don’t costume the UI as tickets, murals, or darkroom sheets

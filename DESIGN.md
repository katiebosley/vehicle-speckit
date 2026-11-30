# Design system — OC Vehicle Scheduling

<!-- impeccable:design-schema 1 -->

## World

**Registrar Schedule Grid.** Operate UI for faculty fleet reservations. Daylight cool ground, slate-blue shell, requests as timed schedule blocks with stamped status markers. Seed `4cc37aec`; approved decision comp `.impeccable/mocks/decision/assigned.png`.

## Platform

web

## Color

| Role | Token / hex | Use |
|------|-------------|-----|
| Page ground | `background` `#F4F6F8` | App canvas |
| Surface | `surface` `#FFFFFF` | Panels, tables |
| Ink | `on-surface` `#1A2332` | Body and headings |
| Shell / primary | `primary` `#2F5D8A` | App bar, CTAs, links |
| Soft primary | `primary-container` `#D6E4F2` | Pending stamps |
| Muted | `secondary` `#5A6573` | Labels |
| Hairline | `surface-variant` `#E8ECF0` | Table rules |
| Stamp warning | `warning` `#C45C26` | Cancelled / denied / inactive |

## Typography

- Family: **Source Sans 3** (400/500/600/700)
- Headings: 700, slight negative tracking
- Schedule times: tabular numerals
- Status stamps: 0.75rem, 700, uppercase tracking

## Layout

- Top app bar shell (primary); mobile hamburger + drawer
- Page header pattern: title + primary CTA (`.oc-page-header`)
- Desktop lists: `.oc-schedule-table` with uppercase column headers and hairlines
- Mobile: schedule strips / cards under `md`
- Cards: flat + border, not elevated stacks

## Components

- Primary: `v-btn.oc-cta` flat primary
- Secondary: text / outlined
- Fields: outlined, comfortable
- Status: `.oc-status--pending|approved|denied`
- Dialogs for create/confirm (product convention)

## Motion

Minimal. Prefer opacity/state changes; no bounce. Signature is stamped status persistence, not animation.

## Do / Don't

- Do keep status visible when it changes (stamp, don’t vanish)
- Do use tabular times and schedule-column rhythm
- Don’t revive Inter + maroon Academic Edition as the identity
- Don’t use purple neon / cream-terracotta AI defaults
- Don’t costume the UI as tickets, murals, or darkroom sheets

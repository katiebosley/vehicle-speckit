# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are Oklahoma Christian University (OC) faculty who need to reserve a fleet vehicle for internal trips and work use — for example sport trips, band trips, long-term or summer usage, and other employee travel needs. Secondary operators (inferred from the shipped app, not separately confirmed in interview) include area admins who review requests for their areas and admins who manage users, vehicle types, and fleet.

## Product Purpose

OC Vehicle Scheduling is an internal web tool that lets OC faculty request and track fleet vehicle reservations, and lets authorized staff review requests, manage fleet inventory, and see assignment schedules. Success means a faculty member can get an approved vehicle for a trip without leaving OC’s owned system.

## Positioning

The product is intentionally a proprietary, OC-owned fleet reservation and calendar tool — not differentiated by novel mechanism from generic calendar/fleet software, but by institutional ownership, OC Google identity, and OC-specific roles and areas.

## Operating Context

Used as an internal campus workflow: sign in, request a vehicle (area, purpose, destination, dates, passengers, type), track requests, check availability, and (for staff) review/approve, manage fleet and destinations, and consult the assignment calendar. Trip check-out / check-in and mileage logging support completed usage.

## Capabilities and Constraints

- **Confirmed constraint:** Sign-in must remain Google authentication (Google Identity / OC accounts). Do not introduce alternate auth providers without an explicit product decision.
- Shipped capabilities (from current app/specs): role-based access (`requestor`, `area_admin`, `admin`); profile; vehicle types; fleet inventory and blocks; request lifecycle; review queue; destinations; calendar; availability check; trip logs / dashboard actions.
- **Undecided:** No additional brand, accessibility standard, or differentiator beyond OC ownership and Google auth was confirmed in interview.

## Brand Commitments

- Product name in UI: **OC Vehicle Scheduling**.
- Visual world: **OC Campus Ops** — official OC palette (maroon shell `#811429`, cream ground `#F4ECD0`, Source Sans 3, stamped status markers, OC logo in app bar/login) — see `DESIGN.md` and `.cursor/rules/ui-style-system.mdc`.

## Evidence on Hand

- Feature specs: `features/feature-1-*.md` through `features/feature-6-*.md`.
- UI style authority: `.cursor/rules/ui-style-system.mdc`.
- No external testimonials, marketing assets, or fabricated benchmarks — do not invent them.

## Product Principles

1. Serve OC faculty’s reservation job first; admin and review tooling support that job.
2. Keep the product OC-owned and internal — no requirement to out-feature commercial fleet SaaS.
3. Preserve Google auth as the identity gate.
4. Prefer clarity and reliability of request → review → trip over decorative differentiation.
5. Do not invent claims, customers, or differentiators the institution has not confirmed.

## Accessibility & Inclusion

No product-specific accessibility standard was confirmed in interview. App-wide a11y remains as documented in `docs/nfr/quality-attributes.md` (currently Deferred unless a feature or stakeholder promotes it).

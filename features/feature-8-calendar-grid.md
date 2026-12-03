# Feature: Calendar Month Grid

**Feature ID:** 8
**Branch pattern:** `feature-8-calender-grid`
**Status:** Ready
**Created:** 2026-12-02
**Input:** Replace the Feature 6 calendar event list with a real month grid. Admins and area admins navigate months, see vehicle reservations on each day they overlap, and open a read-only detail dialog. No edits from the calendar.
**Depends on:** [Feature 6 — Schedule, Calendar, Trip Logs & Dashboard](./feature-6-schedule-calendar-trip-logs-dashboard.md)
**Related:** Feature 6 calendar API and area/vehicle filters; Feature 2 `getManagedAreaIds`

---

## User Stories

### US-8.1: See reservations on a month grid

**As an** admin or area admin  
**I want** assignments shown on a month calendar grid on every day they overlap  
**So that** I can see who has which vehicle across the month

**Priority:** P1  
**Independent test:** Open Calendar for a month that has a multi-day assignment; the vehicle chip appears on each overlapped day  
**Acceptance scenarios:** see ### US-8.1 under Acceptance Criteria

### US-8.2: Change months

**As an** admin or area admin  
**I want** Previous, Next, and Today controls  
**So that** I can move between months and reload that range

**Priority:** P1  
**Independent test:** Click Next; month label advances and `GET /vehicle-t2/calendar` is called with a new `start`/`end`  
**Acceptance scenarios:** see ### US-8.2 under Acceptance Criteria

### US-8.3: Open read-only reservation detail

**As an** admin or area admin  
**I want** to click a reservation chip and see a read-only dialog  
**So that** I can inspect vehicle, driver, times, and purpose without editing

**Priority:** P1  
**Independent test:** Click a chip; dialog shows vehicle name and driver; no TripActions or save controls  
**Acceptance scenarios:** see ### US-8.3 under Acceptance Criteria

### US-8.4: Filter by area and vehicle

**As an** admin or area admin  
**I want** area and vehicle filters on the grid  
**So that** I can narrow which reservations appear

**Priority:** P1  
**Independent test:** Filter to one area and vehicle; only that assignment’s chips remain; API receives `areaId` and `vehicleId`  
**Acceptance scenarios:** see ### US-8.4 under Acceptance Criteria

### US-8.5: Calendar stays admin / area admin only

**As the** system  
**I want** requestor and maintenance roles blocked from Calendar  
**So that** scope matches Feature 6 access rules

**Priority:** P1  
**Independent test:** Requestor route redirects home; `GET /vehicle-t2/calendar` returns `403` for requestor  
**Acceptance scenarios:** see ### US-8.5 under Acceptance Criteria

---

## Requirements

### Functional Requirements

- **FR-001**: The Calendar view (`/calendar`) MUST render a **month grid** (Monday-start weeks) for `admin` and `area_admin` only. The Feature 6 week/month list toggle and card list MUST be removed.
- **FR-002**: The grid MUST show the current `anchor` month with leading/trailing days from adjacent months as needed to fill complete weeks. Cells for other months MUST be visually distinct (muted).
- **FR-003**: Controls MUST include **Previous**, **Today**, and **Next** that change the anchored month and refetch events. The header MUST show the month and year label (e.g. `December 2026`).
- **FR-004**: The client MUST request `GET /vehicle-t2/calendar` with `start`/`end` covering the **visible grid range** (first Monday cell through the day after the last Sunday cell), `view=month`, and optional `areaId` / `vehicleId` filters. Area admin API scope remains Feature 6 FR-004.
- **FR-005**: Each assignment event MUST appear as a clickable chip on every local calendar day it overlaps where `departureAt < endOfDay` and `returnAt > startOfDay` (half-open day windows). Chip label is the vehicle display name (truncated).
- **FR-006**: Each day cell MUST show at most **3** chips. If more exist, a **+N more** control MUST open a day-overflow dialog listing the remaining (or all) events for that day; choosing one opens the reservation detail dialog.
- **FR-007**: Clicking a chip MUST open a **read-only** dialog showing at least: vehicle name, license plate, driver name, purpose, departure, return, and request id when present. MUST NOT include TripActions, edit, approve, or save.
- **FR-008**: When there are no events in the loaded range, the UI MUST show `"No assignments in this range."`
- **FR-009**: `GET /vehicle-t2/calendar` event JSON MUST include `purpose` (from the related request) in addition to existing Feature 6 event fields.
- **FR-010**: Calendar MUST remain unavailable to `requestor` and `maintenance` (router `meta.roles` and API `requireRole("admin", "area_admin")`).
- **FR-011**: Area and Vehicle filter selects MUST remain; clearing filters restores the unfiltered scoped list.

---

## Assumptions

- Feature 6 calendar endpoint and assignment overlap query already exist on `dev`.
- Check-out / check-in remain on home / trip flows, not the calendar.
- Local browser timezone is used for day-cell placement.

---

## Edge Cases

- Assignment spanning month boundary → chips on both months when each month is viewed.
- Empty filter result → empty grid + empty copy.
- Area admin filters to unmanaged `areaId` → API `403` and error alert (Feature 6).
- Overflow day with exactly 3 events → no `+N more`.

---

## Success Criteria

- **SC-001**: Admin can open Calendar, navigate months, and see multi-day chips.
- **SC-002**: Clicking a chip opens a read-only dialog with vehicle and driver.
- **SC-003**: Filters and area_admin scope still work.
- **SC-004**: Mapped tests pass (`npm test`).

---

## Data Ownership & Isolation

Unchanged from Feature 6: `admin` sees all areas; `area_admin` sees managed areas only.

---

## Key Entities

- **Calendar event**: read-only view of a vehicle assignment with schedule and purpose (Feature 5/6 data).

---

## API Requirements

| Method | Endpoint | Auth | Change |
|--------|----------|------|--------|
| `GET` | `/vehicle-t2/calendar` | admin, area_admin | Response events MUST include `purpose` |

No new routes. No write endpoints.

---

## Screen Requirements

### [View: Calendar] — route `calendar` — `/calendar`

* Roles: `admin`, `area_admin`
* Heading: **Calendar**
* Month/year label; **Previous**, **Today**, **Next**
* Filters: Area, Vehicle (same as Feature 6)
* Monday-start month grid; muted out-of-month days
* Reservation chips (buttons); max 3 per day + **+N more**
* Read-only reservation dialog; Close only
* Empty: `"No assignments in this range."`
* No TripActions on this view

---

## Data Model Requirements

No new tables. Reads existing `vehicle_assignments`, `requests`, `vehicles`, `users`.

---

## Acceptance Criteria

### US-8.1 — See reservations on a month grid

#### Scenario: Multi-day assignment appears on each overlapped day
* **Given** I am signed in as admin
* **And** an approved assignment runs across two local calendar days this month
* **When** I open **Calendar**
* **Then** I see a month grid
* **And** that vehicle’s chip appears on each overlapped day

### US-8.2 — Change months

#### Scenario: Next advances the month and refetches
* **Given** I am signed in as admin on **Calendar** for the current month
* **When** I click **Next**
* **Then** the month label shows the following month
* **And** `GET /vehicle-t2/calendar` is called with `start`/`end` for that visible grid and `view=month`

### US-8.3 — Open read-only reservation detail

#### Scenario: Chip opens read-only dialog
* **Given** I am signed in as admin
* **And** a calendar event for **Van 2** driven by **Alex Nguyen** is visible
* **When** I click that chip
* **Then** a dialog shows vehicle **Van 2** and driver **Alex Nguyen**
* **And** the dialog has no check-out or check-in controls

### US-8.4 — Filter by area and vehicle

#### Scenario: Admin filters calendar by area and vehicle
* **Given** I am signed in as admin
* **And** assignments exist in Athletics and Maintenance
* **When** I filter Area to Athletics and Vehicle to Van 2
* **Then** only Van 2 appears
* **And** the API is called with that `areaId` and `vehicleId`

### US-8.5 — Access control

#### Scenario: Requestor cannot use calendar API
* **Given** I am signed in as a requestor
* **When** I `GET /vehicle-t2/calendar` with a valid range
* **Then** the API returns `403`

---

## Test Coverage Map

| Story | Scenario | Test file | Test name |
|-------|----------|-----------|-----------|
| US-8.1 | Multi-day assignment appears on each overlapped day | `frontend/tests/Calendar.test.js` | `Multi-day assignment appears on each overlapped day` |
| US-8.2 | Next advances the month and refetches | `frontend/tests/Calendar.test.js` | `Next advances the month and refetches` |
| US-8.3 | Chip opens read-only dialog | `frontend/tests/Calendar.test.js` | `Chip opens read-only dialog` |
| US-8.4 | Admin filters calendar by area and vehicle | `frontend/tests/Calendar.test.js` | `Admin filters calendar by area and vehicle` |
| US-8.5 | Requestor cannot use calendar API | `backend/tests/calendar.test.js` | `Requestor cannot use calendar API` |
| US-8.3 | Calendar event includes purpose | `backend/tests/calendar.test.js` | `Calendar event includes purpose` |

---

## Agent implementation request

```text
Implement Feature 8 from @features/feature-8-calendar-grid.md on branch `feature-8-calender-grid`.

Follow layer order in @features/framework.md.
Rewrite Calendar.vue as a read-only Monday-start month grid with Previous/Today/Next and a detail dialog.
Add `purpose` to calendar event JSON. Remove TripActions from Calendar.
Update tests and living reference. Do not add drag-drop or requestor calendar access.
```

**Reference updates for this feature:** `features/reference/api.md`, `features/reference/behavior.md`

---

## Definition of Done

* [x] Spec complete; catalog row added
* [x] Backend `purpose` on calendar events
* [x] Calendar month grid UI + dialog
* [x] Tests mapped above pass
* [x] Living reference updated

---

## Out of Scope

* Drag-and-drop reschedule or create-from-empty-cell
* Check-out / check-in from the calendar (Feature 6 trip flows)
* Expanding Calendar to `requestor` or `maintenance`
* Restoring the week list / card UI as the primary calendar

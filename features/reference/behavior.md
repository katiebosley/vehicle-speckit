# Behavior & Rules Reference

**Living snapshot** of product rules for Features 1 and 2.

## Vehicle types (Feature 3, US-3.1 and US-3.2)

| Rule | Enforcement |
|------|-------------|
| Any signed-in user may list types. Admins see inactive types. Requestors and area admins see active types only, ordered by name. | `GET /vehicle-t2/vehicle-types` |
| Only an admin may create or edit a type. | `403` `{ "message": "You do not have permission for this action." }` |
| A blank name is rejected. A name that matches another type ignoring case is rejected. | `400` with the messages in Feature 3 FR-005 |
| A type stays active when a vehicle of that type is not `retired`. | `400` `{ "message": "This vehicle type is still used by a vehicle that is not retired." }` |
| No session | `401` `{ "message": "Unauthorized! …" }` |

## Fleet (Feature 3, US-3.3 through US-3.7)

| Rule | Enforcement |
|------|-------------|
| Area admins create and edit vehicles only in areas from `getManagedAreaIds`. An admin may use any active area. | `403` `{ "message": "You do not manage this area." }` |
| A vehicle outside the caller's areas, including one id, is hidden. | `404` `{ "message": "Vehicle not found." }` |
| Requestors cannot call vehicle routes, and **Fleet** is not in their menu. `/fleet` sends them home. | `403` `{ "message": "You do not have permission for this action." }` |
| Retiring a vehicle that has a future approved trip is refused. Before `vehicle_assignments` exists, retire succeeds. | `409` `{ "message": "This vehicle is assigned to a future trip." }` |
| Blocks cannot overlap each other or an approved trip. Touching windows are allowed. | `400` / `409` messages in Feature 3 FR-017 and FR-018 |
| `npm run seed --prefix backend` adds Car, Truck, Van, and Golf Cart, plus sample vehicles, without overwriting existing rows. | `backend/scripts/seed.mjs` |

## Requests (Feature 4)

| Rule | Enforcement |
|------|-------------|
| Only a `requestor` may create, list, view, edit, or cancel requests. | `401` without a session; `403` `{ "message": "You do not have permission for this action." }` for other roles |
| `requesterId` is the signed-in user. The client cannot set it, and cannot set review fields or status on create. | `request.controller.js` |
| List and detail return only that user’s rows. Another user’s id is `404` `{ "message": "Request not found." }`. | `getOwnedRequestOrNull` |
| List order is `createdAt` descending. | `listOwnedRequests` |
| Create and update reject a blank required field, a return that is not after departure, a departure that is not in the future, a passenger count or vehicles-needed value below 1, and an inactive or unknown area or vehicle type. | `400` with the messages in Feature 4 FR-005 through FR-009 |
| `vehiclesNeeded` defaults to `1` when omitted. | `request.controller.js` |
| Edit is allowed only while `status` is `pending`, and it does not change review fields or `requesterId`. | `400` `{ "message": "Only pending requests can be edited." }` |
| Cancel is allowed for `pending`, and for `approved` when `departureAt` is still in the future. Other cases stay unchanged. | `400` `{ "message": "This request cannot be cancelled." }` |
| Detail includes review notes and assignment summaries when those values exist. Assignment rows are not written here. | `GET /vehicle-t2/requests/:id` |
| **My Requests** is in the menu for `requestor` only, at `/my-requests`. List leads with schedule (departure–return), then purpose, area, stamped status; error alert includes Retry. | `MenuBar.vue`, `router.js`, `MyRequests.vue` |

These files answer: *"What rules does the app enforce right now?"*  
They do **not** authorize new scope — implement only from `features/feature-*.md`.

| File | Role |
|------|------|
| [api.md](./api.md) | Routes / payloads |
| [data-model.md](./data-model.md) | Tables / columns (+ target ERD) |
| **This file** | Ownership, sort, validation, UI rules |

## Sign-in & sessions — Feature 1

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Google Identity Services is the only sign-in; no passwords or register screen | `Login.vue`, `auth.controller.js` | FR-001 |
| Google ID token verified with `GOOGLE_CLIENT_ID` as audience; unset ID refuses all sign-ins | `auth.controller.js` | FR-002 |
| Only `oc.edu` and `eagles.oc.edu` emails may sign in | `auth.config.js` `allowedEmailDomains` | FR-003 (domain list chosen pending clarification) |
| Lookup order: `google_id`, then email (links seeded users); else create `requestor` | `auth.controller.js` | FR-004 |
| Sign-in never changes an existing user's role | `auth.controller.js` | FR-004 |
| Sessions last 24 hours; an unexpired session is reused | `auth.controller.js`, `auth.config.js` | FR-005 |
| Inactive users: `403` at login, `401` on existing sessions | `auth.controller.js`, `authenticate` | FR-006 |
| Frontend clears `localStorage` `user` and routes to login on any `401` | `services/services.js` | US-1.1 |

## Roles & access — Feature 1

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Roles: `admin`, `area_admin`, `requestor`, `maintenance` | `user.model.js` `ROLES` | Feature 1 FR-008, Feature 7 FR-001 |
| `authenticate` sets `req.user = { id, role, email }`; `requireRole(...roles)` returns `403` | `authorization/authorization.js` | FR-007 |
| `/users…` is admin-only (API `403`, route redirect to `home`) | `user.routes.js`, `router.js` `meta.roles` | FR-010, FR-011 |
| Signed-out users are redirected to `login`; signed-in users are redirected away from `login` | `router.js` `authGuard` | FR-010 |
| `MenuBar` on every route; Profile for all roles, Users, Areas, and Vehicle Types for admin, My Areas for area admin, Fleet and Review for admin and area admin, My Requests for requestor, Maintenance requests for admin/area_admin/requestor/maintenance, nothing when signed out | `MenuBar.vue` | Feature 1 FR-009, Feature 2–5, Feature 7 FR-020 |

## User management — Feature 1

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Users list ordered by last name, then first name | `user.controller.js` | FR-011 |
| Search: trimmed, case-insensitive, matches first name, last name, or email; blank returns all | `user.controller.js` | FR-011 |
| Admin edits only `role`, `isApprovedDriver`, `licenseExpiration`, `isActive`; other fields ignored | `user.controller.js` | FR-012 |
| Admin cannot change their own role or active status (UI disables those fields) | `user.controller.js`, `EditUserDialog.vue` | FR-013 |
| Approved drivers need a valid license date; turning approval off keeps the date; past dates allowed | `user.controller.js`, `EditUserDialog.vue` | FR-014 |
| No user create/delete; accounts appear on first sign-in | — | Out of scope |
| First admin: `npm run promote-admin --prefix backend -- <email>` | `app/scripts/promote-admin.js` | FR-016 |

## Profile — Feature 1

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Users read/write only their own profile | `profile.controller.js` uses `req.user.id` | FR-015 |
| Editable: first name, last name (required, ≤100), phone (optional, ≤20); other fields ignored | `profile.controller.js`, `Profile.vue` | FR-015 |
| Saving updates the stored `user` name so `MenuBar` shows it | `Profile.vue` `user-changed` event | US-1.8 |
| Testing override: `PUT /profile/test-role` sets own role to `admin`, `area_admin`, `requestor`, or `maintenance` when `canSwitchTestRole` (email in `TEST_ROLE_EMAILS`, or empty allowlist outside production); leaving `area_admin` clears `area_admins`; Profile dropdown shown only when `canSwitchTestRole` is true | `testRole.js`, `profile.controller.js` `updateTestRole`, `Profile.vue` | Feature 4 FR-019, Feature 7 FR-024 |

## Maintenance requests — Feature 7

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Creators: `admin`, `area_admin`, `requestor`. Maintenance cannot create. | `maintenanceRequest.routes.js` | FR-003 |
| Create sets ticket `open` and vehicle `status` `maintenance` in one transaction | `maintenanceRequest.controller.js` | FR-010 |
| Resolve sets ticket `resolved` and vehicle `available` in one transaction | `maintenanceRequest.controller.js` | FR-015 |
| One active (`open`/`in_progress`) ticket per vehicle | create check → `409` | FR-009 |
| List/detail scope: maintenance+admin all; area_admin managed-area vehicles; requestor own tickets | controller `scopeWhere` | FR-012, FR-013 |
| Only `admin` and `maintenance` may set vehicle `available`/`maintenance` (`PUT .../status` or admin Fleet PUT). Area admin may still `retired`. | `vehicle.controller.js` | FR-017, FR-018 |
| Seed includes `maintenance@oc.edu` with role `maintenance` (find-or-create; does not overwrite existing role) | `scripts/seed.mjs` | FR-022 |

## Areas — Feature 2

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Admins see every area, ordered by name. Other roles see active areas only on the full list. | `GET /areas` | FR-002 |
| Area name is required, trimmed, at most 100 characters, and unique ignoring case. Deactivate with `isActive: false`; there is no delete. | Area handlers, `Areas.vue` | FR-003, FR-004, FR-005 |
| Only an active `area_admin` can be assigned, once per area. Many admins per area, many areas per person. | `POST /areas/:areaId/admins` | FR-006, FR-007 |
| Changing a user's role away from `area_admin` deletes their `area_admins` rows in that update. | `user.controller.js` transaction | FR-009 |
| `admin` manages every area. `area_admin` manages assigned areas, including inactive ones. `requestor` manages none. | `getManagedAreaIds` | FR-010, FR-012 |
| One area: admin, or an area admin who manages it. Non-integer id is 404. Other area admins get 403. | `requireAreaAccess` | FR-011, FR-013 |
| `/areas` is admin-only. `/my-areas` is area-admin-only. | `router.js` `meta.roles` | FR-014 |
| Areas list shows each admin's name, or **No admins**. My Areas shows **Inactive** on inactive areas. | `Areas.vue`, `MyAreas.vue` | US-2.3, US-2.4 |
| `npm run seed --prefix backend` loads sample users, areas, and assignments, and does not overwrite existing rows. | `backend/scripts/seed.mjs` | FR-015, FR-016 |
| Push to `main` runs Test before deploy. Backend `.env` gets `GOOGLE_CLIENT_ID`. Frontend build gets `VITE_GOOGLE_CLIENT_ID`. | `.github/workflows/deploy.yml` | FR-017, FR-018 |

## Review — Feature 5

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Review is one screen at `/review` for `area_admin` and `admin`. Requestors do not see **Review**. Unsigned users go to login; requestors who open `/review` go home | `ReviewQueue.vue`, `MenuBar.vue`, `router.js` | FR-019, FR-020 |
| An area admin sees and changes requests only in their areas. An admin sees every area. Out of area is `404`, not `403` | `review.controller.js` | FR-002 |
| A vehicle is unavailable when it is missing, not `available`, blocked, or on an overlapping approved trip. Touching windows do not overlap. Pending, denied, cancelled, and completed trips do not block | `vehicleAvailability.js` | FR-006, FR-008 |
| Every assignment write calls `checkVehicleAvailability` in the same transaction as the insert or update. The vehicle row is locked. There is no database overlap constraint | `review.controller.js` | FR-008, FR-009 |
| Capacity and vehicle-count shortfalls warn in the dialog and still save | `ReviewQueue.vue` | FR-013 |
| Assignments lock after departure. Completing requires the return time to have passed and one trip log per vehicle | `review.controller.js` | FR-014, FR-015 |
| Active destinations are listed to any signed-in user. Creating or editing one requires an area admin or admin. Names are unique ignoring case | `destination.controller.js` | FR-018 |

## Calendar, home, and trip logs — Feature 6

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Home at `/` shows the role dashboard from `GET /vehicle-t2/dashboard`. The screen does not add rows the API omitted | `Home.vue` | FR-007, FR-011 |
| A requestor sees their pending requests and upcoming trips (as requester or driver) with `departureAt` at or after now, soonest first. Empty copy is "No pending requests." and "No upcoming trips." | `schedule.controller.js`, `Home.vue` | FR-008 |
| An area admin sees pending requests and maintenance vehicles only for `getManagedAreaIds`. Empty copy is "No pending requests for your areas." and "No vehicles in maintenance." | `schedule.controller.js`, `Home.vue` | FR-009 |
| An admin sees every pending request, the pending count, the maintenance count, and a Calendar link. Empty pending copy is "No pending requests." | `schedule.controller.js`, `Home.vue` | FR-010 |
| Calendar at `/calendar` is `admin` and `area_admin` only. A requestor who opens it goes home. An area admin who filters to an unmanaged area gets `403` "You do not manage this area." Other callers see no events outside their scope | `router.js`, `schedule.controller.js`, `Calendar.vue` | Feature 6 FR-002–FR-004 |
| Calendar UI is a Monday-start **month grid** with Previous / Today / Next. Events appear as chips on each overlapped day (max 3 + “+N more”). Click opens a **read-only** detail dialog (no TripActions / no schedule edits). Area and vehicle filters remain. Empty copy: "No assignments in this range." Event JSON includes `purpose`. | `Calendar.vue`, `schedule.controller.js` | Feature 8 FR-001–FR-009 |
| Availability returns vehicles whose status is `available` and whose assignments do not overlap `[departureAt, returnAt)`. `returnAt` must be after `departureAt` | `schedule.controller.js`, `AvailabilityPanel.vue` | FR-005, FR-006 |
| Check-out and check-in are the assignment driver or an admin. A different driver gets `403`. An area admin outside the assignment's area gets `404` "Assignment not found." One trip log per assignment. Check-in sets the vehicle's `currentMileage` to `endMileage` | `tripLog.controller.js` | FR-012, FR-013, FR-014, FR-015, FR-018 |
| Trip history is newest first for an admin, or for an area admin when the vehicle is in a managed area. Otherwise `404` "Vehicle not found." | `tripLog.controller.js`, `Fleet.vue` | FR-016, FR-017 |
| This feature does not create requests or assignments. The only vehicle write is `currentMileage` on check-in | `tripLog.controller.js` | FR-021 |

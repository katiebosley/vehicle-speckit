# Feature: Maintenance User Requests

**Feature ID:** 7
**Branch pattern:** `feature-7-maintenance-user-requests`
**Status:** Draft
**Created:** 2026-12-02
**Input:** A new `maintenance` role receives detailed vehicle trouble tickets from every other role. Submitting a ticket marks the vehicle `maintenance`; resolving it returns the vehicle to `available`. Maintenance users may only change vehicle status (`available` ↔ `maintenance`); admins share that status power. Distinct from Feature 4 trip reservation requests.
**Depends on:** [Feature 1 — Sign-in, Roles & User Management](./feature-1-google-auth-user-management.md), [Feature 2 — Areas, Area Admins & Deployment](./feature-2-areas-area-admins-deploy.md), [Feature 3 — Fleet Management](./feature-3-fleet-management.md)
**Related:** [Feature 4 — Making and Tracking Requests](./feature-4-making-and-tracking-requests.md) (trip `requests` — different entity), [Feature 5 — Vehicle Management](./feature-5-vehicle-management.md) (availability treats `maintenance` as unassignable), [Feature 6 — Schedule, Calendar, Trip Logs & Dashboard](./feature-6-schedule-calendar-trip-logs-dashboard.md) (dashboard already lists vehicles in maintenance)

> **Implementation gate:** Product code for this feature MUST wait until Features 1–3 exist on `dev` (`users.role`, `authenticate` / `requireRole`, `vehicles.status`, Fleet APIs). Feature 4–6 are not hard prerequisites for the ticket CRUD slice; optional `requestId` / trip-log linkage MAY be implemented when those tables exist.

---

## User Stories

### US-7.1: Submit a maintenance request

**As a** requestor, area admin, or admin  
**I want to** file a maintenance request against a vehicle with title, description, and urgency  
**So that** the maintenance shop is alerted to trouble with that car

**Priority:** P1  
**Independent test:** Authenticated requestor `POST`s a valid body and receives `201` with `status: "open"` and `reporterId` equal to their user id; role `maintenance` receives `403` on create  
**Acceptance scenarios:** see ### US-7.1 under Acceptance Criteria

### US-7.2: Validation for sufficiently detailed requests

**As a** reporter  
**I want** clear errors when required detail is missing or invalid  
**So that** maintenance receives usable trouble reports

**Priority:** P1  
**Independent test:** Omitting `title`, `description`, `urgency`, or `vehicleId` returns `400` with the exact message; no row is created and vehicle status is unchanged  
**Acceptance scenarios:** see ### US-7.2 under Acceptance Criteria

### US-7.3: Vehicle status becomes maintenance on submit

**As the** system  
**I want** the reported vehicle’s `status` set to `maintenance` in the same transaction as create  
**So that** the fleet immediately stops treating the vehicle as assignable

**Priority:** P1  
**Independent test:** After a successful create, `GET` vehicle shows `status: "maintenance"`; a failed validation leaves status unchanged  
**Acceptance scenarios:** see ### US-7.3 under Acceptance Criteria

### US-7.4: Maintenance views the campus queue

**As a** maintenance user  
**I want to** list and open all maintenance requests across areas, filterable by ticket status  
**So that** I can see every open trouble report

**Priority:** P1  
**Independent test:** Signed-in maintenance `GET` list returns tickets from Athletics and Support Central; optional `status=open` filters correctly  
**Acceptance scenarios:** see ### US-7.4 under Acceptance Criteria

### US-7.5: Start work on a request

**As a** maintenance user  
**I want to** mark an open request `in_progress`  
**So that** others know I am working the issue

**Priority:** P1  
**Independent test:** `PUT` transition on an `open` ticket returns `200` with `status: "in_progress"` and `startedAt` set; vehicle remains `maintenance`  
**Acceptance scenarios:** see ### US-7.5 under Acceptance Criteria

### US-7.6: Resolve request and restore vehicle to available

**As a** maintenance user  
**I want to** resolve a request so the ticket becomes `resolved` and the vehicle returns to `available` in one step  
**So that** the car can be reserved again when the work is done

**Priority:** P1  
**Independent test:** Resolve an `open` or `in_progress` ticket → ticket `resolved`, vehicle `status` `available`, both in one transaction  
**Acceptance scenarios:** see ### US-7.6 under Acceptance Criteria

### US-7.7: Only maintenance and admin change available/maintenance status

**As an** admin or maintenance user  
**I want** sole authority to set a vehicle between `available` and `maintenance`  
**So that** area admins cannot bypass the shop workflow for those statuses

**Priority:** P1  
**Independent test:** Maintenance or admin `PUT` status to `available` or `maintenance` succeeds; area_admin sending `status: "maintenance"` or `"available"` on Fleet `PUT` receives `403`; area_admin may still set `retired`  
**Acceptance scenarios:** see ### US-7.7 under Acceptance Criteria

### US-7.8: Maintenance role isolation

**As a** maintenance user  
**I want** menus and APIs limited to maintenance requests, profile, and vehicle status  
**So that** I cannot create tickets, edit Fleet inventory, or review trip requests

**Priority:** P1  
**Independent test:** Maintenance MenuBar shows brand, Profile, Maintenance requests, Sign out only (plus Check availability if Feature 6 shipped); Fleet / Review / Users / My Requests hidden; `POST` maintenance-request create and Fleet vehicle create return `403`  
**Acceptance scenarios:** see ### US-7.8 under Acceptance Criteria

### US-7.9: Reporter and scoped admin views

**As a** requestor, area admin, or admin  
**I want to** list and open maintenance requests in my scope  
**So that** I can track issues I filed or that affect my areas

**Priority:** P1  
**Independent test:** Requestor list is only own tickets; area_admin list is tickets whose vehicle `areaId` is managed; admin list is all tickets  
**Acceptance scenarios:** see ### US-7.9 under Acceptance Criteria

---

## Requirements

### Functional Requirements

- **FR-001**: This feature MUST extend `users.role` so allowed values are `admin`, `area_admin`, `requestor`, and `maintenance`. Feature 1 **FR-008** error text on invalid role MUST become `"Role must be admin, area_admin, requestor, or maintenance."`. Admin **Users** edit MUST offer `maintenance` in the role select. `requireRole` and router `meta.roles` MUST accept `maintenance` wherever this feature grants access.
- **FR-002**: All maintenance-request endpoints MUST require `authenticate`. Unauthenticated → `401`. Wrong role for an action → `403` with `{ "message": "You do not have permission for this action." }` unless a more specific message is named below.
- **FR-003**: `POST /vehicle-t2/maintenance-requests` MUST allow roles `admin`, `area_admin`, and `requestor` only. Role `maintenance` MUST receive `403`. System MUST set `reporterId` from `req.user.id` — MUST NOT accept `reporterId` from the body.
- **FR-004**: Create body MUST require `vehicleId`, `title`, `description`, and `urgency`. `title` and `description` MUST be trimmed; empty after trim → treated as missing. Optional: `mileageAtReport` (non-negative integer), `requestId` (FK to Feature 4 `requests.id` when that table exists), `notes` (trimmed text, optional shop-facing extra detail from reporter).
- **FR-005**: Missing required create fields → `400` `{ "message": "All required fields must be provided." }`. No ticket row; vehicle status unchanged.
- **FR-006**: `urgency` MUST be one of `low`, `medium`, `high`. Otherwise `400` `{ "message": "Urgency must be low, medium, or high." }`.
- **FR-007**: `title` MUST be at most 120 characters; `description` at least 20 characters after trim and at most 2000. Too short → `400` `{ "message": "Description must be at least 20 characters." }`. Too long title → `400` `{ "message": "Title must be 120 characters or fewer." }`. Too long description → `400` `{ "message": "Description must be 2000 characters or fewer." }`.
- **FR-008**: `vehicleId` MUST reference an existing vehicle whose `status` is not `retired`. Unknown id → `404` `{ "message": "Vehicle not found." }`. Retired → `400` `{ "message": "Cannot report maintenance on a retired vehicle." }`.
- **FR-009**: If the vehicle already has a maintenance request with status `open` or `in_progress`, create MUST return `409` `{ "message": "This vehicle already has an open maintenance request." }` and MUST NOT change status.
- **FR-010**: On successful create, in one DB transaction, the API MUST insert the ticket with `status` `"open"`, `startedAt` / `resolvedAt` / `resolvedBy` null, and set the vehicle’s `status` to `"maintenance"`. Response `201` with the ticket payload (including vehicle summary). If the vehicle was already `maintenance`, keep `maintenance` (idempotent status write).
- **FR-011**: Creating a maintenance request MUST NOT cancel, edit, or otherwise change Feature 4 trip `requests` or Feature 5 assignments (approved trips may remain; vehicle is simply unassignable for new work per Features 5–6).
- **FR-012**: `GET /vehicle-t2/maintenance-requests` MUST allow `admin`, `area_admin`, `requestor`, and `maintenance`. Scope:
  - `maintenance` and `admin`: all tickets
  - `area_admin`: tickets whose vehicle’s `areaId` is in `getManagedAreaIds(req.user)`
  - `requestor`: tickets where `reporterId = req.user.id` only  
  Optional query `status` (`open` | `in_progress` | `resolved`). Optional `vehicleId`. Order: `createdAt` descending. Each list item MUST include at least: `id`, `title`, `urgency`, `status`, `createdAt`, vehicle (`id`, `displayName`, `licensePlate`, `areaId`), reporter display name.
- **FR-013**: `GET /vehicle-t2/maintenance-requests/:maintenanceRequestId` MUST use the same role allow-list and scope as FR-012. Outside scope or unknown id → `404` `{ "message": "Maintenance request not found." }` (do not leak existence with `403`).
- **FR-014**: `PUT /vehicle-t2/maintenance-requests/:maintenanceRequestId/start` MUST allow `maintenance` and `admin` only. Ticket MUST be `open`; otherwise `400` `{ "message": "Only open maintenance requests can be started." }`. Success → `status` `"in_progress"`, `startedAt` = now; vehicle remains `maintenance`.
- **FR-015**: `PUT /vehicle-t2/maintenance-requests/:maintenanceRequestId/resolve` MUST allow `maintenance` and `admin` only. Ticket MUST be `open` or `in_progress`; otherwise `400` `{ "message": "Only open or in-progress maintenance requests can be resolved." }`. Optional body `resolutionNotes` (trimmed text, max 2000). In one transaction: set ticket `status` `"resolved"`, `resolvedAt` = now, `resolvedBy` = `req.user.id`, store `resolutionNotes` when provided; set the vehicle’s `status` to `"available"`. If `startedAt` was null (resolve from `open`), leave `startedAt` null.
- **FR-016**: There is no delete endpoint for maintenance requests. Resolved tickets remain for history.
- **FR-017**: `PUT /vehicle-t2/vehicles/:vehicleId/status` MUST allow roles `maintenance` and `admin` only. Body `{ "status": "available" | "maintenance" }` only. Other values (including `retired`) → `400` `{ "message": "Status must be available or maintenance." }`. Success → `200` with the vehicle. This endpoint MUST NOT create or resolve maintenance tickets. Other roles → `403`.
- **FR-018**: Feature 3 `PUT /vehicle-t2/vehicles/:vehicleId` is narrowed by this feature: when the body includes `status` equal to `available` or `maintenance`, the caller’s role MUST be `admin` (not `area_admin`, not `maintenance`). `area_admin` (or `maintenance`) attempting those values → `403` `{ "message": "Only admin or maintenance can set available or maintenance status." }` (`maintenance` MUST use FR-017 instead). `area_admin` MAY still set `status` to `retired` and MAY edit non-status fields per Feature 3. `admin` MAY set any of `available`, `maintenance`, `retired` on Fleet PUT. Omitting `status` on PUT leaves status unchanged.
- **FR-019**: `GET /vehicle-t2/maintenance-vehicle-options` MUST allow `admin`, `area_admin`, and `requestor` (creators). Returns non-`retired` vehicles for the report form: `id`, `displayName`, `licensePlate`, `areaId`, `areaName`, `status`, `currentMileage`. `admin` and `requestor`: all non-retired. `area_admin`: managed areas only. Ordered by `displayName`. Role `maintenance` → `403` (they do not create tickets).
- **FR-020**: `MenuBar` MUST add **Maintenance requests** (path `/maintenance-requests`):
  - Visible to `admin`, `area_admin`, `requestor`, `maintenance`
  - Do not create a second `MenuBar`
  - For role `maintenance`, visible items MUST be: brand → home, **Check availability** only if Feature 6 already added it for all roles, **Profile**, **Maintenance requests**, user name, **Sign out**. MUST NOT show Users, Areas, Vehicle Types, My Areas, Fleet, Review, My Requests, or Calendar.
- **FR-021**: Router: `maintenance-requests` and `maintenance-request-new` / detail routes allow the roles that may use them (create route: `admin` | `area_admin` | `requestor` only). Role `maintenance` hitting create → redirect `home` (Feature 1 FR-010). Maintenance `home` (`/`) MUST show the open + in_progress queue (same data as list with those statuses) when Feature 6 dashboard is present; if Feature 6 home is not yet merged, maintenance home MAY render the maintenance-requests list view at `/`.
- **FR-022**: Seed (`npm run seed --prefix backend`) MUST find-or-create at least one user with role `maintenance` (e.g. email `maintenance@oc.edu`) without deleting existing users, and MUST NOT overwrite an existing user’s role if that email already exists with a different role.
- **FR-023**: API JSON uses camelCase (`reporterId`, `vehicleId`, `mileageAtReport`, `resolutionNotes`, `startedAt`, `resolvedAt`, `resolvedBy`). Responses MUST NOT invent fields not in **Data Model Requirements**.
- **FR-024**: If Feature 4’s `PUT /vehicle-t2/profile/test-role` remains in the product, this feature MUST extend allowed test roles to include `maintenance` OR leave test-role unchanged and rely on admin Users + seed for maintenance accounts. **Decision for implementers:** extend test-role to accept `"admin" | "requestor" | "maintenance"` and update its `400` message accordingly; `area_admin` remains rejected unless a later feature expands it. Clearing `area_admins` when leaving `area_admin` stays Feature 2/4 behavior.

---

## Assumptions

- Features 1–3 are on `dev`: Google sign-in, four-role ENUM after this feature, `vehicles` with `status` enum `available` | `maintenance` | `retired`.
- Feature 4 trip `requests` are a different entity. UI copy always says **Maintenance request** / **Report issue**, never bare “Request” alone on these screens.
- Feature 3’s assumption “Maintenance person is not a role” is superseded by this feature.
- Feature 5/6 continue to treat `status = maintenance` as not assignable / not available; no change to those algorithms beyond vehicles flipped by this feature.
- Photo / image upload is out of scope; text detail is enough for the demo.
- One active (`open` or `in_progress`) ticket per vehicle is enough for campus workflow.

---

## Edge Cases

- Report on a vehicle already `maintenance` with no open ticket (e.g. set via admin status) → create succeeds; status stays `maintenance`.
- Report on vehicle that already has `open`/`in_progress` ticket → `409`; status unchanged.
- Resolve when vehicle was `retired` after ticket opened (admin retired it) → resolve still sets ticket `resolved` and sets vehicle `available` (shop completed work; admin can re-retire if needed). Prefer documenting this over blocking resolve.
- Start on already `in_progress` or `resolved` → `400`.
- Resolve on already `resolved` → `400`.
- Area admin creates ticket for vehicle outside managed areas → allowed (campus-wide reporting); their list scope still filters to managed-area vehicles only, so they may not re-list a ticket they filed on another area’s vehicle (they can still be told create succeeded). **Alternate rule for clarity:** area_admin create MUST use a vehicle in managed areas; otherwise `403` `{ "message": "You do not manage this area." }`. **This feature uses the alternate rule** — area_admin may only report vehicles in managed areas. Admin and requestor may report any non-retired vehicle.
- Optional `requestId` that does not exist or is not owned/in-scope → `400` `{ "message": "Invalid related trip request." }` when provided; omit field to skip.
- Concurrent create for same vehicle: unique partial constraint or transactional check MUST yield one `201` and one `409`.

---

## Success Criteria

- **SC-001**: A requestor, area admin (managed vehicle), or admin can create a detailed maintenance request and see it in their scoped list within one demo flow.
- **SC-002**: On create, the vehicle’s status becomes `maintenance`; on resolve by maintenance or admin, the ticket is `resolved` and the vehicle is `available`.
- **SC-003**: A maintenance user can list the campus queue, start work, and resolve — and cannot create tickets or mutate Fleet fields other than status via the status endpoint.
- **SC-004**: An area admin cannot set vehicle status to `available` or `maintenance` via Fleet PUT; admin and maintenance can.
- **SC-005**: Automated tests mapped in the Test Coverage Map pass (`npm test`).

---

## Data Ownership & Isolation

| Actor | Create | List / detail | Start / resolve | Vehicle `available`/`maintenance` status |
|-------|--------|---------------|-----------------|------------------------------------------|
| `requestor` | Yes (any non-retired vehicle) | Own tickets only | No | No |
| `area_admin` | Yes (managed-area vehicles only) | Tickets for managed-area vehicles | No | No (may still `retired` on Fleet PUT) |
| `admin` | Yes | All | Yes | Yes (status endpoint or Fleet PUT) |
| `maintenance` | No | All | Yes | Yes (status endpoint only) |

---

## Key Entities

- **Maintenance request**: a trouble ticket against one vehicle — title, description, urgency, lifecycle (`open` → `in_progress` → `resolved`), reporter, optional resolution notes and optional link to a trip request. Not a Feature 4 reservation.
- **Maintenance role**: a `users.role` value whose product surface is the maintenance queue, profile, and vehicle status changes between `available` and `maintenance`.
- **Vehicle** (Feature 3): physical unit whose `status` flips to `maintenance` on ticket create and back to `available` on resolve.

---

## API Requirements

Base path prefix: `/vehicle-t2` (same as Features 1–4).

| Method | Endpoint | Auth / roles | Purpose |
|--------|----------|--------------|---------|
| `GET` | `/vehicle-t2/maintenance-vehicle-options` | admin, area_admin, requestor | Vehicles for the report form |
| `POST` | `/vehicle-t2/maintenance-requests` | admin, area_admin, requestor | Create ticket + set vehicle `maintenance` |
| `GET` | `/vehicle-t2/maintenance-requests` | admin, area_admin, requestor, maintenance | Scoped list |
| `GET` | `/vehicle-t2/maintenance-requests/:maintenanceRequestId` | same | Detail |
| `PUT` | `/vehicle-t2/maintenance-requests/:maintenanceRequestId/start` | maintenance, admin | `open` → `in_progress` |
| `PUT` | `/vehicle-t2/maintenance-requests/:maintenanceRequestId/resolve` | maintenance, admin | Resolve + vehicle `available` |
| `PUT` | `/vehicle-t2/vehicles/:vehicleId/status` | maintenance, admin | Set `available` or `maintenance` only |

**Create request body:**

```json
{
  "vehicleId": 8,
  "title": "Brake warning light",
  "description": "ABS light stayed on after the Athletics trip return. Pedal feels soft at low speed.",
  "urgency": "high",
  "mileageAtReport": 45210,
  "requestId": 10,
  "notes": "Driver said it started on the highway."
}
```

**Create success** (`201`):

```json
{
  "id": 1,
  "reporterId": 42,
  "vehicleId": 8,
  "title": "Brake warning light",
  "description": "ABS light stayed on after the Athletics trip return. Pedal feels soft at low speed.",
  "urgency": "high",
  "status": "open",
  "mileageAtReport": 45210,
  "requestId": 10,
  "notes": "Driver said it started on the highway.",
  "resolutionNotes": null,
  "startedAt": null,
  "resolvedAt": null,
  "resolvedBy": null,
  "createdAt": "2026-12-02T15:00:00.000Z",
  "updatedAt": "2026-12-02T15:00:00.000Z",
  "vehicle": {
    "id": 8,
    "displayName": "Van 3",
    "licensePlate": "OC-331",
    "areaId": 2,
    "status": "maintenance"
  },
  "reporter": {
    "id": 42,
    "firstName": "Sam",
    "lastName": "Lee"
  }
}
```

**Resolve request body (optional):**

```json
{
  "resolutionNotes": "Replaced brake pads and cleared ABS sensor fault."
}
```

**Status endpoint body:**

```json
{ "status": "available" }
```

**Error response:** `{ "message": "Human-readable explanation." }` with codes named in FRs.  
**Unauthenticated:** `401`.  
**Wrong role:** `403` with the FR message.

---

## Screen Requirements

### [View: Maintenance Requests] — route name `maintenance-requests` — path `/maintenance-requests`

*   Heading: **Maintenance requests**
*   Roles: `admin`, `area_admin`, `requestor`, `maintenance`
*   Primary action for creators (`admin` | `area_admin` | `requestor`): **Report issue** (`oc-cta`) → `maintenance-request-new`
*   Maintenance: no create button; filters for **Open**, **In progress**, **Resolved**, **All** (default Open + In progress)
*   List columns: urgency, title, vehicle (`displayName` / plate), status, created (newest first)
*   Row opens detail
*   **Empty:** `"No maintenance requests."`
*   **Loading / error:** progress + `<v-alert type="error">` with **Retry**

### [View: Report Issue] — route name `maintenance-request-new` — path `/maintenance-requests/new`

*   Heading: **Report issue**
*   Roles: `admin`, `area_admin`, `requestor` only
*   Fields: Vehicle (`v-select` from `GET /maintenance-vehicle-options`), Title, Description (textarea), Urgency (`low` / `medium` / `high`), optional Mileage at report, optional Notes
*   Optional Related trip request id only if Feature 4 is present (simple numeric/select — may be omitted from UI in v1 if awkward; API still accepts `requestId`)
*   Primary: **Submit** (`oc-cta`); Secondary: **Cancel** → list
*   Client may mirror FR-005–FR-008; server is source of truth
*   On success → detail or list with the new ticket visible

### [View: Maintenance Request Detail] — route name `maintenance-request-detail` — path `/maintenance-requests/:maintenanceRequestId`

*   Shows all ticket fields, vehicle summary + current vehicle status, reporter name, timestamps
*   Actions for `maintenance` and `admin`:
  - If `open`: **Start work**, **Resolve**
  - If `in_progress`: **Resolve**
  - Resolve may open a dialog for optional **Resolution notes**
*   Creators: read-only detail (no start/resolve)
*   Out of scope id → redirect list / show not found

### [View: Home] — extend Feature 6 when present

*   Role `maintenance`: home content = open and in-progress maintenance requests (link rows to detail). Empty: `"No open maintenance requests."`
*   Other roles: unchanged by this feature except MenuBar link

**App chrome (MenuBar):** per FR-020.

---

## Data Model Requirements

### `users.role` (delta — Feature 1 table)

| Field | Change |
|-------|--------|
| `role` | ENUM add `maintenance` — values `admin`, `area_admin`, `requestor`, `maintenance`; default remains `requestor` |

### `maintenance_requests` table (new — owned by this feature)

DB columns snake_case; API camelCase via Sequelize `underscored: true`.

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `reporter_id` | INTEGER FK | Required; `users.id`; from auth |
| `vehicle_id` | INTEGER FK | Required; `vehicles.id` |
| `title` | STRING(120) | Required; trimmed |
| `description` | TEXT | Required; trimmed; min 20 / max 2000 chars |
| `urgency` | ENUM | `low`, `medium`, `high` |
| `status` | ENUM | `open`, `in_progress`, `resolved`; default `open` |
| `mileage_at_report` | INTEGER NULL | Optional; ≥ 0 |
| `request_id` | INTEGER FK NULL | Optional; Feature 4 `requests.id` when present |
| `notes` | TEXT NULL | Optional reporter notes |
| `resolution_notes` | TEXT NULL | Optional; set on resolve |
| `started_at` | DATETIME NULL | Set on start |
| `resolved_at` | DATETIME NULL | Set on resolve |
| `resolved_by` | INTEGER FK NULL | `users.id` on resolve |
| `created_at` | DATETIME | Required |
| `updated_at` | DATETIME | Required |

**Constraint:** at most one row per `vehicle_id` with `status` in (`open`, `in_progress`) — enforce in application transaction and with a partial unique index when the DB supports it.

### Associations

- `User` hasMany `MaintenanceRequest` (as reporter via `reporter_id`)
- `MaintenanceRequest` belongsTo `User` (reporter)
- `MaintenanceRequest` belongsTo `User` (resolver via `resolved_by`, optional)
- `Vehicle` hasMany `MaintenanceRequest`
- `MaintenanceRequest` belongsTo `Vehicle`
- Optional: `MaintenanceRequest` belongsTo `Request` (Feature 4) via `request_id`

### Not created by this feature

- `vehicles` table (Feature 3) — this feature only updates `status`
- Feature 4 `requests` rows, Feature 5 assignments / trip logs
- Photo attachments table

### Feature 3 behavior delta (documented here; implement with this feature)

- Who may write `available` / `maintenance` on Fleet PUT: **admin only** (plus maintenance via `/vehicles/:id/status`)
- Area admin: non-status edits and `retired` unchanged from Feature 3 otherwise

---

## Acceptance Criteria

### US-7.1 — Submit a maintenance request

#### Scenario: Requestor submits a valid maintenance request
*   **Given** I am signed in as a requestor
*   **And** a non-retired vehicle exists
*   **When** I `POST /vehicle-t2/maintenance-requests` with vehicleId, title, description (≥ 20 chars), and urgency `high`
*   **Then** the API returns `201` with `status` `"open"` and `reporterId` equal to my user id
*   **And** `startedAt`, `resolvedAt`, and `resolvedBy` are null

#### Scenario: Area admin submits for a managed-area vehicle
*   **Given** I am signed in as an area_admin for Athletics
*   **And** an Athletics vehicle exists
*   **When** I submit a valid maintenance request for that vehicle
*   **Then** the API returns `201` with `status` `"open"`

#### Scenario: Area admin cannot report a vehicle outside managed areas
*   **Given** I am signed in as an area_admin for Athletics
*   **And** a Support Central vehicle exists
*   **When** I submit a maintenance request for that vehicle
*   **Then** the API returns `403` with `{ "message": "You do not manage this area." }`

#### Scenario: Maintenance cannot create a maintenance request
*   **Given** I am signed in as maintenance
*   **When** I `POST /vehicle-t2/maintenance-requests` with a valid body
*   **Then** the API returns `403` with `{ "message": "You do not have permission for this action." }`

#### Scenario: Unauthenticated user cannot create
*   **Given** I am not signed in
*   **When** I `POST /vehicle-t2/maintenance-requests`
*   **Then** the API returns `401`

### US-7.2 — Validation for sufficiently detailed requests

#### Scenario: Reporter omits a required field
*   **Given** I am signed in as a requestor
*   **When** I submit a maintenance request missing `description`
*   **Then** the API returns `400` with `{ "message": "All required fields must be provided." }`
*   **And** no maintenance_requests row is created

#### Scenario: Description too short
*   **Given** I am signed in as a requestor
*   **When** I submit a description shorter than 20 characters after trim
*   **Then** the API returns `400` with `{ "message": "Description must be at least 20 characters." }`

#### Scenario: Invalid urgency
*   **Given** I am signed in as a requestor
*   **When** I submit `urgency` `"critical"`
*   **Then** the API returns `400` with `{ "message": "Urgency must be low, medium, or high." }`

#### Scenario: Retired vehicle cannot be reported
*   **Given** I am signed in as a requestor
*   **And** a vehicle has `status` `retired`
*   **When** I submit a maintenance request for that vehicle
*   **Then** the API returns `400` with `{ "message": "Cannot report maintenance on a retired vehicle." }`

#### Scenario: Duplicate open ticket rejected
*   **Given** I am signed in as a requestor
*   **And** the vehicle already has an `open` maintenance request
*   **When** I submit another maintenance request for that vehicle
*   **Then** the API returns `409` with `{ "message": "This vehicle already has an open maintenance request." }`

### US-7.3 — Vehicle status becomes maintenance on submit

#### Scenario: Create sets vehicle status to maintenance
*   **Given** I am signed in as a requestor
*   **And** the vehicle `status` is `available`
*   **When** I successfully create a maintenance request for that vehicle
*   **Then** the vehicle’s `status` is `maintenance`
*   **And** the create response `vehicle.status` is `"maintenance"`

#### Scenario: Failed create does not change vehicle status
*   **Given** I am signed in as a requestor
*   **And** the vehicle `status` is `available`
*   **When** create fails validation
*   **Then** the vehicle’s `status` remains `available`

### US-7.4 — Maintenance views the campus queue

#### Scenario: Maintenance lists tickets from all areas
*   **Given** I am signed in as maintenance
*   **And** open tickets exist for Athletics and Support Central vehicles
*   **When** I `GET /vehicle-t2/maintenance-requests`
*   **Then** I see both tickets
*   **And** they are ordered by `createdAt` descending

#### Scenario: Maintenance filters by status
*   **Given** I am signed in as maintenance
*   **And** tickets exist in `open` and `resolved` status
*   **When** I `GET /vehicle-t2/maintenance-requests?status=open`
*   **Then** only `open` tickets are returned

#### Scenario: Empty maintenance queue
*   **Given** I am signed in as maintenance with no matching tickets
*   **When** I open **Maintenance requests**
*   **Then** I see `"No maintenance requests."`

### US-7.5 — Start work on a request

#### Scenario: Maintenance starts an open request
*   **Given** I am signed in as maintenance
*   **And** an `open` maintenance request exists
*   **When** I `PUT .../start`
*   **Then** the API returns `200` with `status` `"in_progress"` and `startedAt` set
*   **And** the vehicle `status` remains `maintenance`

#### Scenario: Cannot start a resolved request
*   **Given** I am signed in as maintenance
*   **And** a `resolved` maintenance request exists
*   **When** I `PUT .../start`
*   **Then** the API returns `400` with `{ "message": "Only open maintenance requests can be started." }`

#### Scenario: Requestor cannot start a request
*   **Given** I am signed in as a requestor
*   **And** I own an `open` maintenance request
*   **When** I `PUT .../start`
*   **Then** the API returns `403` with `{ "message": "You do not have permission for this action." }`

### US-7.6 — Resolve request and restore vehicle to available

#### Scenario: Maintenance resolves and vehicle becomes available
*   **Given** I am signed in as maintenance
*   **And** an `in_progress` maintenance request exists for a vehicle in `maintenance`
*   **When** I `PUT .../resolve` with optional resolution notes
*   **Then** the API returns `200` with ticket `status` `"resolved"`, `resolvedBy` my id, and `resolvedAt` set
*   **And** the vehicle’s `status` is `available`

#### Scenario: Admin can resolve from open
*   **Given** I am signed in as admin
*   **And** an `open` maintenance request exists
*   **When** I `PUT .../resolve`
*   **Then** the ticket is `resolved` and the vehicle is `available`

#### Scenario: Cannot resolve twice
*   **Given** I am signed in as maintenance
*   **And** a `resolved` maintenance request exists
*   **When** I `PUT .../resolve`
*   **Then** the API returns `400` with `{ "message": "Only open or in-progress maintenance requests can be resolved." }`

### US-7.7 — Only maintenance and admin change available/maintenance status

#### Scenario: Maintenance sets vehicle status via status endpoint
*   **Given** I am signed in as maintenance
*   **And** a vehicle exists
*   **When** I `PUT /vehicle-t2/vehicles/:vehicleId/status` with `{ "status": "maintenance" }`
*   **Then** the API returns `200` with `"status": "maintenance"`

#### Scenario: Admin sets vehicle available via status endpoint
*   **Given** I am signed in as admin
*   **When** I `PUT /vehicle-t2/vehicles/:vehicleId/status` with `{ "status": "available" }`
*   **Then** the API returns `200` with `"status": "available"`

#### Scenario: Area admin cannot set maintenance via Fleet PUT
*   **Given** I am signed in as area_admin
*   **When** I `PUT /vehicle-t2/vehicles/:vehicleId` with `"status": "maintenance"`
*   **Then** the API returns `403` with `{ "message": "Only admin or maintenance can set available or maintenance status." }`

#### Scenario: Area admin can still retire a vehicle
*   **Given** I am signed in as area_admin for the vehicle’s area
*   **And** the vehicle has no blocking future assignment
*   **When** I `PUT /vehicle-t2/vehicles/:vehicleId` with `"status": "retired"`
*   **Then** the API returns `200` with `"status": "retired"`

#### Scenario: Status endpoint rejects retired
*   **Given** I am signed in as maintenance
*   **When** I `PUT /vehicle-t2/vehicles/:vehicleId/status` with `{ "status": "retired" }`
*   **Then** the API returns `400` with `{ "message": "Status must be available or maintenance." }`

### US-7.8 — Maintenance role isolation

#### Scenario: Maintenance MenuBar is limited
*   **Given** I am signed in as maintenance
*   **When** I view the MenuBar
*   **Then** I see **Profile**, **Maintenance requests**, and **Sign out**
*   **And** I do not see **Fleet**, **Review**, **Users**, or **My Requests**

#### Scenario: Maintenance cannot create fleet vehicles
*   **Given** I am signed in as maintenance
*   **When** I `POST /vehicle-t2/vehicles`
*   **Then** the API returns `403` with `{ "message": "You do not have permission for this action." }`

#### Scenario: Maintenance home shows open queue
*   **Given** I am signed in as maintenance
*   **And** an `open` maintenance request exists
*   **When** I open `home`
*   **Then** I see that request in the open/in-progress queue

### US-7.9 — Reporter and scoped admin views

#### Scenario: Requestor lists only own tickets
*   **Given** I am signed in as a requestor
*   **And** I created one ticket and another requestor created another
*   **When** I `GET /vehicle-t2/maintenance-requests`
*   **Then** I see only my ticket

#### Scenario: Area admin lists managed-area tickets only
*   **Given** I am signed in as area_admin for Athletics
*   **And** tickets exist for Athletics and Support Central vehicles
*   **When** I `GET /vehicle-t2/maintenance-requests`
*   **Then** I see only Athletics tickets

#### Scenario: Admin lists all tickets
*   **Given** I am signed in as admin
*   **And** tickets exist in two areas
*   **When** I `GET /vehicle-t2/maintenance-requests`
*   **Then** I see tickets from both areas

#### Scenario: Requestor cannot open another user’s ticket by id
*   **Given** I am signed in as a requestor
*   **And** another user’s maintenance request id is known
*   **When** I `GET /vehicle-t2/maintenance-requests/:maintenanceRequestId`
*   **Then** the API returns `404` with `{ "message": "Maintenance request not found." }`

---

## Test Coverage Map

Each scenario above must map to at least one automated test.

| Story | Scenario | Test file | Test name |
|-------|----------|-----------|-----------|
| US-7.1 | Requestor submits a valid maintenance request | `backend/tests/maintenanceRequests.test.js` | `Requestor submits a valid maintenance request` |
| US-7.1 | Area admin submits for a managed-area vehicle | `backend/tests/maintenanceRequests.test.js` | `Area admin submits for a managed-area vehicle` |
| US-7.1 | Area admin cannot report a vehicle outside managed areas | `backend/tests/maintenanceRequests.test.js` | `Area admin cannot report a vehicle outside managed areas` |
| US-7.1 | Maintenance cannot create a maintenance request | `backend/tests/maintenanceRequests.test.js` | `Maintenance cannot create a maintenance request` |
| US-7.1 | Unauthenticated user cannot create | `backend/tests/maintenanceRequests.test.js` | `Unauthenticated user cannot create` |
| US-7.2 | Reporter omits a required field | `backend/tests/maintenanceRequests.test.js` | `Reporter omits a required field` |
| US-7.2 | Description too short | `backend/tests/maintenanceRequests.test.js` | `Description too short` |
| US-7.2 | Invalid urgency | `backend/tests/maintenanceRequests.test.js` | `Invalid urgency` |
| US-7.2 | Retired vehicle cannot be reported | `backend/tests/maintenanceRequests.test.js` | `Retired vehicle cannot be reported` |
| US-7.2 | Duplicate open ticket rejected | `backend/tests/maintenanceRequests.test.js` | `Duplicate open ticket rejected` |
| US-7.3 | Create sets vehicle status to maintenance | `backend/tests/maintenanceRequests.test.js` | `Create sets vehicle status to maintenance` |
| US-7.3 | Failed create does not change vehicle status | `backend/tests/maintenanceRequests.test.js` | `Failed create does not change vehicle status` |
| US-7.4 | Maintenance lists tickets from all areas | `backend/tests/maintenanceRequests.test.js` | `Maintenance lists tickets from all areas` |
| US-7.4 | Maintenance filters by status | `backend/tests/maintenanceRequests.test.js` | `Maintenance filters by status` |
| US-7.4 | Empty maintenance queue | `frontend/tests/MaintenanceRequests.test.js` | `Empty maintenance queue` |
| US-7.5 | Maintenance starts an open request | `backend/tests/maintenanceRequests.test.js` | `Maintenance starts an open request` |
| US-7.5 | Cannot start a resolved request | `backend/tests/maintenanceRequests.test.js` | `Cannot start a resolved request` |
| US-7.5 | Requestor cannot start a request | `backend/tests/maintenanceRequests.test.js` | `Requestor cannot start a request` |
| US-7.6 | Maintenance resolves and vehicle becomes available | `backend/tests/maintenanceRequests.test.js` | `Maintenance resolves and vehicle becomes available` |
| US-7.6 | Admin can resolve from open | `backend/tests/maintenanceRequests.test.js` | `Admin can resolve from open` |
| US-7.6 | Cannot resolve twice | `backend/tests/maintenanceRequests.test.js` | `Cannot resolve twice` |
| US-7.7 | Maintenance sets vehicle status via status endpoint | `backend/tests/vehicleStatus.test.js` | `Maintenance sets vehicle status via status endpoint` |
| US-7.7 | Admin sets vehicle available via status endpoint | `backend/tests/vehicleStatus.test.js` | `Admin sets vehicle available via status endpoint` |
| US-7.7 | Area admin cannot set maintenance via Fleet PUT | `backend/tests/vehicles.test.js` | `Area admin cannot set maintenance via Fleet PUT` |
| US-7.7 | Area admin can still retire a vehicle | `backend/tests/vehicles.test.js` | `Area admin can still retire a vehicle` |
| US-7.7 | Status endpoint rejects retired | `backend/tests/vehicleStatus.test.js` | `Status endpoint rejects retired` |
| US-7.8 | Maintenance MenuBar is limited | `frontend/tests/MenuBar.test.js` | `Maintenance MenuBar is limited` |
| US-7.8 | Maintenance cannot create fleet vehicles | `backend/tests/vehicles.test.js` | `Maintenance cannot create fleet vehicles` |
| US-7.8 | Maintenance home shows open queue | `frontend/tests/HomeDashboard.test.js` | `Maintenance home shows open queue` |
| US-7.9 | Requestor lists only own tickets | `backend/tests/maintenanceRequests.test.js` | `Requestor lists only own tickets` |
| US-7.9 | Area admin lists managed-area tickets only | `backend/tests/maintenanceRequests.test.js` | `Area admin lists managed-area tickets only` |
| US-7.9 | Admin lists all tickets | `backend/tests/maintenanceRequests.test.js` | `Admin lists all tickets` |
| US-7.9 | Requestor cannot open another user’s ticket by id | `backend/tests/maintenanceRequests.test.js` | `Requestor cannot open another user’s ticket by id` |

---

## Agent implementation request

Copy when asking Cursor to implement this feature (`@` this file):

```text
Implement Feature 7 from @features/feature-7-maintenance-user-requests.md on branch `feature-7-maintenance-user-requests`.

Prerequisites on `dev`: Feature 1 (auth/roles/MenuBar), Feature 2 (areas + getManagedAreaIds), Feature 3 (vehicles + status enum).

Follow layer order in @features/framework.md (models → routes → backend tests → frontend → frontend tests).
Map every Gherkin scenario in the Test Coverage Map; run `npm test` before finishing.
Extend users.role ENUM to include maintenance; update admin Users role validation messages.
Add maintenance_requests model/APIs and PUT /vehicle-t2/vehicles/:vehicleId/status.
Narrow Feature 3 Fleet PUT so area_admin cannot set available/maintenance (FR-018).
If API routes, payloads, schema, or product rules changed per this spec, update @features/reference/api.md, @features/reference/data-model.md, and/or @features/reference/behavior.md in the same PR to match shipped code.
Complete Definition of Done and the merge checklist in @features/framework.md.
Do not implement photo uploads, email notifications, or auto-cancel of approved trips.
Do not conflate maintenance_requests with Feature 4 trip requests.
```

**Reference updates for this feature:** `features/reference/api.md`, `features/reference/data-model.md`, `features/reference/behavior.md`

---

## Definition of Done

*   [ ] Backend and frontend implemented per this spec (**FR-001**–**FR-024** satisfied)
*   [ ] **Success Criteria (SC-001**–**SC-005)** met
*   [ ] All mapped tests pass (`npm test`)
*   [ ] Test Coverage Map complete
*   [ ] `features/reference/data-model.md` updated (`maintenance_requests`, `users.role` ENUM)
*   [ ] `features/reference/api.md` updated (maintenance-request routes + vehicle status endpoint + Fleet PUT status rule)
*   [ ] `features/reference/behavior.md` updated (maintenance role, ticket ↔ vehicle status sync, who may set available/maintenance)
*   [ ] Feature catalog lists Feature 7
*   [ ] Product implementation only after Features 1–3 exist on `dev`

---

## Out of Scope

*   Photo / attachment upload on maintenance requests
*   Email or push notifications when a ticket is created or resolved
*   Auto-cancelling or rescheduling Feature 4/5 approved trips when a vehicle enters maintenance (same stance as Feature 5)
*   Turning Feature 5/6 `issues_reported` on trip logs into automatic maintenance tickets (manual report only in this feature; optional `requestId` link only)
*   Maintenance users editing vehicle identity fields, unavailability blocks, trip review, user admin, or areas
*   Hard-delete of maintenance requests
*   Changing Feature 6 dashboard widgets beyond maintenance home queue / MenuBar (area-admin “vehicles in maintenance” list already exists)

## Delivered to / supersedes

*   **Supersedes Feature 3 assumption:** “Maintenance person from the interview is not a role… An area admin marks maintenance by setting `status`.” Area admins no longer set `available`/`maintenance`; the `maintenance` role exists.
*   **Extends Feature 1:** `users.role` ENUM and admin role validation include `maintenance`.
*   **Narrows Feature 3 FR-010/US-3.5:** writing `available`/`maintenance` is admin (Fleet PUT) or maintenance/admin (status endpoint), not area_admin.

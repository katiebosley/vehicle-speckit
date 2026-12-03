# Data Model Reference

**Status:** Feature 1 (`users`, `sessions`), Feature 2 (`areas`, `area_admins`), Feature 3 (`vehicle_types`, `vehicles`, `vehicle_unavailability`), Feature 4 (`requests`), Feature 5 (`destinations`, `vehicle_assignments`, `trip_logs`, `requests.destination_id`), and Feature 7 (`maintenance_requests`; `users.role` includes `maintenance`).

Update this file when a feature that defines schema merges to `dev`.

## Target ERD

The team's full Vehicle Scheduling (OC Fleet) model. Tables not listed under **Tables** below are planned by later features and do not exist yet.

![Vehicle Scheduling ERD](../../docs/erd/vehicle-scheduling-erd.png)

Source image: [`docs/erd/vehicle-scheduling-erd.png`](../../docs/erd/vehicle-scheduling-erd.png). `sessions` is an auth table and is not drawn on the ERD.

## Tables

### `users` — Feature 1

| Column               | Type                                     | Rules                                               |
| -------------------- | ---------------------------------------- | --------------------------------------------------- |
| `id`                 | INTEGER PK                               | Auto-increment                                      |
| `google_id`          | STRING(255)                              | Unique; null until first sign-in (seeded users)     |
| `email`              | STRING(255)                              | Required, unique; stored trimmed + lowercase        |
| `first_name`         | STRING(100)                              | Required; trimmed                                   |
| `last_name`          | STRING(100)                              | Required; trimmed                                   |
| `phone`              | STRING(20)                               | Optional                                            |
| `role`               | ENUM(`admin`, `area_admin`, `requestor`, `maintenance`) | Required; default `requestor`              |
| `is_approved_driver` | BOOLEAN                                  | Default `false`                                     |
| `license_expiration` | DATEONLY                                 | Optional; required when `is_approved_driver` true   |
| `is_active`          | BOOLEAN                                  | Default `true`                                      |
| `created_at`         | DATE                                     | Sequelize timestamps                                |
| `updated_at`         | DATE                                     | Sequelize timestamps                                |

Model: `backend/app/models/user.model.js`. `defaultScope` excludes `google_id`; use `db.user.unscoped()` to read it.

### `sessions` — Feature 1

| Column            | Type       | Rules                                             |
| ----------------- | ---------- | ------------------------------------------------- |
| `id`              | INTEGER PK | Auto-increment                                    |
| `token`           | STRING     | Required; set to `""` on sign-out                 |
| `email`           | STRING     | Required                                          |
| `expiration_date` | DATE       | Required; 24 hours after creation                 |
| `user_id`         | INTEGER FK | Required, references `users.id` (cascade delete)  |
| `created_at`      | DATE       | Sequelize timestamps                              |
| `updated_at`      | DATE       | Sequelize timestamps                              |

Model: `backend/app/models/session.model.js`.

### `areas` — Feature 2

| Column        | Type        | Rules                                              |
| ------------- | ----------- | -------------------------------------------------- |
| `id`          | INTEGER PK  | Auto-increment                                     |
| `name`        | STRING(100) | Required, trimmed, unique. API also rejects another casing of an existing name. |
| `description` | TEXT        | Optional                                           |
| `is_active`   | BOOLEAN     | Default `true`                                     |
| `created_at`  | DATE        | Sequelize timestamps                               |
| `updated_at`  | DATE        | Sequelize timestamps                               |

Model: `backend/app/models/area.model.js`.

### `area_admins` — Feature 2

| Column        | Type           | Rules                                      |
| ------------- | -------------- | ------------------------------------------ |
| `user_id`     | INTEGER PK, FK | References `users.id`, `ON DELETE CASCADE` |
| `area_id`     | INTEGER PK, FK | References `areas.id`, `ON DELETE CASCADE` |
| `assigned_at` | DATE           | Required; defaults to now                  |

Composite primary key (`user_id`, `area_id`). No `created_at` / `updated_at`.

Model: `backend/app/models/areaAdmin.model.js`.

### `vehicle_types`

| Column | Notes |
|--------|--------|
| `name` | Required, unique, compared case-insensitively |
| `description` | Optional |
| `default_passenger_capacity` | Optional integer 1–30 |
| `is_active` | Default `true` |

### `vehicles`

One vehicle belongs to one area and one vehicle type. `status` is `available`, `maintenance`, or `retired`. `displayName` is computed: the name when it is set, otherwise year, make, and model.

### `vehicle_unavailability`

A dated block on one vehicle: `starts_at`, `ends_at`, `reason`, and `created_by`. It does not change `status`.

### `requests` — Feature 4

| Column | Type | Rules |
|--------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `requester_id` | INTEGER FK | Required; references `users.id`; set from the session |
| `area_id` | INTEGER FK | Required; references `areas.id`; area must be active on create and update |
| `vehicle_type_id` | INTEGER FK | Required; references `vehicle_types.id`; type must be active on create and update |
| `vehicles_needed` | INTEGER | Required; default `1`; at least 1 |
| `passenger_count` | INTEGER | Required; at least 1 |
| `purpose` | STRING(255) | Required; trimmed; not blank |
| `destination` | STRING(255) | Required; trimmed; not blank. Kept so Feature 4 request create and edit still store a destination string |
| `destination_id` | INTEGER FK NULL | Optional; references `destinations.id`. Review responses use the destination name when this is set |
| `departure_at` | DATETIME | Required; must be after the server time on create and update |
| `return_at` | DATETIME | Required; must be after `departure_at` |
| `status` | ENUM | `pending`, `approved`, `denied`, `cancelled`, `completed`; default `pending` |
| `reviewed_by` | INTEGER FK NULL | References `users.id`; written by Feature 5 |
| `reviewed_at` | DATETIME NULL | Written by Feature 5 |
| `review_notes` | TEXT NULL | Written by Feature 5 |
| `created_at` | DATETIME | Sequelize timestamps |
| `updated_at` | DATETIME | Sequelize timestamps |

Model: `backend/app/models/request.model.js`. Feature 4 still writes the `destination` string. Feature 5 adds `destination_id` and writes `status`, `reviewed_by`, `reviewed_at`, and `review_notes`.

### `destinations` — Feature 5

| Column | Type | Rules |
|--------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `name` | STRING(255) | Required; trimmed; unique ignoring case |
| `is_active` | BOOLEAN | Default `true` |
| `created_at` | DATETIME | Sequelize timestamps |
| `updated_at` | DATETIME | Sequelize timestamps |

Model: `backend/app/models/destination.model.js`. There is no delete.

### `vehicle_assignments` — Feature 5

| Column | Type | Rules |
|--------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `request_id` | INTEGER FK | Required; references `requests.id` |
| `vehicle_id` | INTEGER FK | Required; references `vehicles.id` |
| `driver_id` | INTEGER FK NULL | Optional; references `users.id` |
| `assigned_by` | INTEGER FK | References `users.id`; set from the session |
| `assigned_at` | DATETIME | Set on create and update |

Unique index on (`request_id`, `vehicle_id`). Index on `vehicle_id`. Sequelize `timestamps: false`. No database overlap constraint. Model: `backend/app/models/vehicleAssignment.model.js`.

### `trip_logs` — Feature 5 and Feature 6

| Column | Type | Rules |
|--------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `assignment_id` | INTEGER FK | Required; unique; references `vehicle_assignments.id`. One log per assignment |
| `start_mileage` | INTEGER | Required. Set on check-out, and still required when Feature 5 completes a request |
| `end_mileage` | INTEGER NULL | Null until check-in. On check-in, greater than or equal to `start_mileage`. Feature 5 complete still requires it |
| `fuel_added_gallons` | DECIMAL(8,2) NULL | Optional on check-in |
| `picked_up_at` | DATETIME | Set on check-out |
| `returned_at` | DATETIME NULL | Null until check-in |
| `issues_reported` | TEXT NULL | Optional on check-in |
| `created_at` | DATETIME | Sequelize timestamps |
| `updated_at` | DATETIME | Sequelize timestamps |

Model: `backend/app/models/tripLog.model.js`. Feature 6 check-out inserts the row. Feature 6 check-in fills the return fields and sets `vehicles.current_mileage` to `end_mileage`. Feature 5 complete still inserts a finished log in one step.

## Associations

Defined in `backend/app/models/index.js`:

- `User hasMany Session` (`userId`, cascade delete)
- `Session belongsTo User` (`userId`, alias `user`)
- `User` belongsToMany `Area` through `area_admins` (`userId`, alias `managedAreas`, cascade delete)
- `Area` belongsToMany `User` through `area_admins` (`areaId`, alias `admins`, cascade delete)
- `Area` hasMany `Vehicle`
- `Vehicle` belongsTo `Area` and `VehicleType`
- `Vehicle` hasMany `VehicleUnavailability`
- `VehicleUnavailability` belongsTo `Vehicle`
- `VehicleUnavailability` belongsTo `User` (`createdBy`)
- `User` hasMany `Request` (`requesterId`, alias `requests`)
- `Request` belongsTo `User` as `requester` (`requesterId`) and as `reviewer` (`reviewedBy`)
- `Area` hasMany `Request`; `Request` belongsTo `Area`
- `VehicleType` hasMany `Request`; `Request` belongsTo `VehicleType`
- `Destination` hasMany `Request` (`destinationId`); `Request` belongsTo `Destination` as `destinationRecord` (the `destination` string column keeps that name)
- `Request` hasMany `VehicleAssignment` (`as: 'assignments'`); `VehicleAssignment` belongsTo `Request`
- `Vehicle` hasMany `VehicleAssignment`; `VehicleAssignment` belongsTo `Vehicle`
- `VehicleAssignment` belongsTo `User` as `driver` (`driverId`) and as `assigner` (`assignedBy`)
- `VehicleAssignment` hasOne `TripLog` (`as: 'tripLog'`); `TripLog` belongsTo `VehicleAssignment`
- `User` hasMany `MaintenanceRequest` (`reporterId`, alias `maintenanceRequests`)
- `MaintenanceRequest` belongsTo `User` as `reporter` (`reporterId`) and as `resolver` (`resolvedBy`)
- `Vehicle` hasMany `MaintenanceRequest`; `MaintenanceRequest` belongsTo `Vehicle`
- `MaintenanceRequest` belongsTo `Request` as `tripRequest` (`requestId`, optional)

### `maintenance_requests` — Feature 7

| Column | Type | Rules |
|--------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `reporter_id` | INTEGER FK | Required; `users.id` |
| `vehicle_id` | INTEGER FK | Required; `vehicles.id` |
| `title` | STRING(120) | Required |
| `description` | TEXT | Required; min 20 / max 2000 in API |
| `urgency` | ENUM(`low`, `medium`, `high`) | Required |
| `status` | ENUM(`open`, `in_progress`, `resolved`) | Default `open` |
| `mileage_at_report` | INTEGER NULL | Optional; ≥ 0 |
| `request_id` | INTEGER FK NULL | Optional Feature 4 trip request |
| `notes` | TEXT NULL | Optional reporter notes |
| `resolution_notes` | TEXT NULL | Optional; set on resolve |
| `started_at` | DATE NULL | Set on start |
| `resolved_at` | DATE NULL | Set on resolve |
| `resolved_by` | INTEGER FK NULL | `users.id` on resolve |
| `created_at` / `updated_at` | DATE | Sequelize timestamps |

Model: `backend/app/models/maintenanceRequest.model.js`. At most one `open`/`in_progress` ticket per vehicle (enforced in the create transaction).

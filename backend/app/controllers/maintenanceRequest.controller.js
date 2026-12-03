import { Op } from "sequelize";
import db from "../models/index.js";
import logger from "../config/logger.js";
import { getManagedAreaIds } from "../authorization/areaScope.js";
import {
  MAINTENANCE_REQUEST_STATUSES,
  MAINTENANCE_URGENCIES,
} from "../models/maintenanceRequest.model.js";

const MaintenanceRequest = db.maintenanceRequest;
const Vehicle = db.vehicle;
const User = db.user;
const Area = db.area;
const Request = db.request;

const REQUIRED = "All required fields must be provided.";
const URGENCY = "Urgency must be low, medium, or high.";
const TITLE_LONG = "Title must be 120 characters or fewer.";
const DESC_SHORT = "Description must be at least 20 characters.";
const DESC_LONG = "Description must be 2000 characters or fewer.";
const RETIRED = "Cannot report maintenance on a retired vehicle.";
const DUPLICATE = "This vehicle already has an open maintenance request.";
const NOT_FOUND = "Maintenance request not found.";
const VEHICLE_NOT_FOUND = "Vehicle not found.";
const MANAGE_AREA = "You do not manage this area.";
const ONLY_OPEN = "Only open maintenance requests can be started.";
const ONLY_RESOLVE = "Only open or in-progress maintenance requests can be resolved.";
const INVALID_TRIP = "Invalid related trip request.";

function sendError(res, status, message) {
  return res.status(status).send({ message });
}

function missing(value) {
  return value === undefined || value === null || value === "";
}

function trimString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function parseInteger(value) {
  if (value === undefined || value === null || value === "") {
    return { missing: true };
  }
  if (typeof value === "boolean") {
    return { invalid: true };
  }
  const number = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(number)) {
    return { invalid: true };
  }
  return { value: number };
}

function displayNameOf(vehicle) {
  const name = typeof vehicle.name === "string" ? vehicle.name.trim() : "";
  if (name) {
    return name;
  }
  return `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
}

function iso(value) {
  if (!value) {
    return null;
  }
  return new Date(value).toISOString();
}

function present(ticket) {
  const vehicle = ticket.vehicle;
  const reporter = ticket.reporter;
  return {
    id: ticket.id,
    reporterId: ticket.reporterId,
    vehicleId: ticket.vehicleId,
    title: ticket.title,
    description: ticket.description,
    urgency: ticket.urgency,
    status: ticket.status,
    mileageAtReport: ticket.mileageAtReport,
    requestId: ticket.requestId,
    notes: ticket.notes,
    resolutionNotes: ticket.resolutionNotes,
    startedAt: iso(ticket.startedAt),
    resolvedAt: iso(ticket.resolvedAt),
    resolvedBy: ticket.resolvedBy,
    createdAt: iso(ticket.createdAt),
    updatedAt: iso(ticket.updatedAt),
    vehicle: vehicle
      ? {
          id: vehicle.id,
          displayName: displayNameOf(vehicle),
          licensePlate: vehicle.licensePlate,
          areaId: vehicle.areaId,
          status: vehicle.status,
        }
      : null,
    reporter: reporter
      ? {
          id: reporter.id,
          firstName: reporter.firstName,
          lastName: reporter.lastName,
        }
      : null,
  };
}

const ticketIncludes = [
  { model: Vehicle, as: "vehicle", required: true },
  {
    model: User,
    as: "reporter",
    required: true,
    attributes: ["id", "firstName", "lastName"],
  },
];

async function activeTicketForVehicle(vehicleId, transaction) {
  return MaintenanceRequest.findOne({
    where: {
      vehicleId,
      status: { [Op.in]: ["open", "in_progress"] },
    },
    transaction,
    lock: transaction ? transaction.LOCK.UPDATE : undefined,
  });
}

async function scopeWhere(user) {
  if (user.role === "admin" || user.role === "maintenance") {
    return {};
  }
  if (user.role === "requestor") {
    return { reporterId: user.id };
  }
  if (user.role === "area_admin") {
    const managed = await getManagedAreaIds(user);
    if (managed.length === 0) {
      return { id: { [Op.in]: [] } };
    }
    return { "$vehicle.area_id$": { [Op.in]: managed } };
  }
  return { id: { [Op.in]: [] } };
}

async function findScopedTicket(user, id) {
  const where = { id, ...(await scopeWhere(user)) };
  return MaintenanceRequest.findOne({
    where,
    include: ticketIncludes,
  });
}

function readCreateBody(body) {
  const source = body ?? {};
  return {
    vehicleId: source.vehicleId,
    title: trimString(source.title),
    description: trimString(source.description),
    urgency: source.urgency,
    mileageAtReport: source.mileageAtReport,
    requestId: source.requestId,
    notes: source.notes === undefined || source.notes === null ? null : trimString(source.notes),
  };
}

function validateCreate(input) {
  const vehicleId = parseInteger(input.vehicleId);
  if (
    vehicleId.missing ||
    vehicleId.invalid ||
    !input.title ||
    !input.description ||
    missing(input.urgency)
  ) {
    return { error: REQUIRED, status: 400 };
  }

  if (!MAINTENANCE_URGENCIES.includes(input.urgency)) {
    return { error: URGENCY, status: 400 };
  }

  if (input.title.length > 120) {
    return { error: TITLE_LONG, status: 400 };
  }

  if (input.description.length < 20) {
    return { error: DESC_SHORT, status: 400 };
  }

  if (input.description.length > 2000) {
    return { error: DESC_LONG, status: 400 };
  }

  let mileageAtReport = null;
  if (!missing(input.mileageAtReport)) {
    const mileage = parseInteger(input.mileageAtReport);
    if (mileage.invalid || mileage.value < 0) {
      return { error: REQUIRED, status: 400 };
    }
    mileageAtReport = mileage.value;
  }

  let requestId = null;
  if (!missing(input.requestId)) {
    const parsed = parseInteger(input.requestId);
    if (parsed.invalid) {
      return { error: INVALID_TRIP, status: 400 };
    }
    requestId = parsed.value;
  }

  const notes =
    input.notes === null || input.notes === ""
      ? null
      : typeof input.notes === "string"
        ? input.notes
        : null;

  return {
    vehicleId: vehicleId.value,
    title: input.title,
    description: input.description,
    urgency: input.urgency,
    mileageAtReport,
    requestId,
    notes,
  };
}

const controller = {};

controller.vehicleOptions = async (req, res) => {
  try {
    const where = { status: { [Op.ne]: "retired" } };
    if (req.user.role === "area_admin") {
      const managed = await getManagedAreaIds(req.user);
      if (managed.length === 0) {
        return res.send([]);
      }
      where.areaId = { [Op.in]: managed };
    }

    const vehicles = await Vehicle.findAll({
      where,
      include: [{ model: Area, as: "area", attributes: ["id", "name"] }],
      order: [
        [
          db.sequelize.literal(
            "CASE WHEN `vehicle`.`name` IS NOT NULL AND CHAR_LENGTH(TRIM(`vehicle`.`name`)) > 0 THEN `vehicle`.`name` ELSE CONCAT(`vehicle`.`year`, ' ', `vehicle`.`make`, ' ', `vehicle`.`model`) END"
          ),
          "ASC",
        ],
      ],
    });

    return res.send(
      vehicles.map((vehicle) => ({
        id: vehicle.id,
        displayName: displayNameOf(vehicle),
        licensePlate: vehicle.licensePlate,
        areaId: vehicle.areaId,
        areaName: vehicle.area?.name ?? null,
        status: vehicle.status,
        currentMileage: vehicle.currentMileage,
      }))
    );
  } catch (err) {
    logger.error(err.message);
    return sendError(res, 500, "Unable to list vehicles.");
  }
};

controller.create = async (req, res) => {
  try {
    const validated = validateCreate(readCreateBody(req.body));
    if (validated.error) {
      return sendError(res, validated.status, validated.error);
    }

    const vehicle = await Vehicle.findByPk(validated.vehicleId);
    if (!vehicle) {
      return sendError(res, 404, VEHICLE_NOT_FOUND);
    }
    if (vehicle.status === "retired") {
      return sendError(res, 400, RETIRED);
    }

    if (req.user.role === "area_admin") {
      const managed = await getManagedAreaIds(req.user);
      if (!managed.includes(vehicle.areaId)) {
        return sendError(res, 403, MANAGE_AREA);
      }
    }

    if (validated.requestId !== null) {
      const trip = await Request.findByPk(validated.requestId);
      if (!trip) {
        return sendError(res, 400, INVALID_TRIP);
      }
    }

    const ticket = await db.sequelize.transaction(async (transaction) => {
      const existing = await activeTicketForVehicle(validated.vehicleId, transaction);
      if (existing) {
        const conflict = new Error(DUPLICATE);
        conflict.status = 409;
        throw conflict;
      }

      const created = await MaintenanceRequest.create(
        {
          reporterId: req.user.id,
          vehicleId: validated.vehicleId,
          title: validated.title,
          description: validated.description,
          urgency: validated.urgency,
          status: "open",
          mileageAtReport: validated.mileageAtReport,
          requestId: validated.requestId,
          notes: validated.notes,
          startedAt: null,
          resolvedAt: null,
          resolvedBy: null,
        },
        { transaction }
      );

      if (vehicle.status !== "maintenance") {
        await vehicle.update({ status: "maintenance" }, { transaction });
      } else {
        await vehicle.reload({ transaction });
      }

      return created;
    });

    const loaded = await MaintenanceRequest.findByPk(ticket.id, { include: ticketIncludes });
    return res.status(201).send(present(loaded));
  } catch (err) {
    if (err.status === 409) {
      return sendError(res, 409, DUPLICATE);
    }
    logger.error(err.message);
    return sendError(res, 500, "Unable to create maintenance request.");
  }
};

controller.findAll = async (req, res) => {
  try {
    const where = await scopeWhere(req.user);

    if (req.query.status !== undefined) {
      if (!MAINTENANCE_REQUEST_STATUSES.includes(req.query.status)) {
        return res.send([]);
      }
      where.status = req.query.status;
    }

    if (req.query.vehicleId !== undefined) {
      const vehicleId = parseInteger(req.query.vehicleId);
      if (!vehicleId.missing && !vehicleId.invalid) {
        where.vehicleId = vehicleId.value;
      }
    }

    const tickets = await MaintenanceRequest.findAll({
      where,
      include: ticketIncludes,
      order: [["createdAt", "DESC"]],
    });

    return res.send(tickets.map(present));
  } catch (err) {
    logger.error(err.message);
    return sendError(res, 500, "Unable to list maintenance requests.");
  }
};

controller.findOne = async (req, res) => {
  try {
    const id = parseInteger(req.params.maintenanceRequestId);
    if (id.missing || id.invalid) {
      return sendError(res, 404, NOT_FOUND);
    }

    const ticket = await findScopedTicket(req.user, id.value);
    if (!ticket) {
      return sendError(res, 404, NOT_FOUND);
    }

    return res.send(present(ticket));
  } catch (err) {
    logger.error(err.message);
    return sendError(res, 500, "Unable to load maintenance request.");
  }
};

controller.start = async (req, res) => {
  try {
    const id = parseInteger(req.params.maintenanceRequestId);
    if (id.missing || id.invalid) {
      return sendError(res, 404, NOT_FOUND);
    }

    const ticket = await MaintenanceRequest.findByPk(id.value, { include: ticketIncludes });
    if (!ticket) {
      return sendError(res, 404, NOT_FOUND);
    }
    if (ticket.status !== "open") {
      return sendError(res, 400, ONLY_OPEN);
    }

    await ticket.update({ status: "in_progress", startedAt: new Date() });
    const loaded = await MaintenanceRequest.findByPk(ticket.id, { include: ticketIncludes });
    return res.send(present(loaded));
  } catch (err) {
    logger.error(err.message);
    return sendError(res, 500, "Unable to start maintenance request.");
  }
};

controller.resolve = async (req, res) => {
  try {
    const id = parseInteger(req.params.maintenanceRequestId);
    if (id.missing || id.invalid) {
      return sendError(res, 404, NOT_FOUND);
    }

    const ticket = await MaintenanceRequest.findByPk(id.value, { include: ticketIncludes });
    if (!ticket) {
      return sendError(res, 404, NOT_FOUND);
    }
    if (ticket.status !== "open" && ticket.status !== "in_progress") {
      return sendError(res, 400, ONLY_RESOLVE);
    }

    let resolutionNotes = ticket.resolutionNotes;
    if (Object.prototype.hasOwnProperty.call(req.body ?? {}, "resolutionNotes")) {
      const raw = req.body.resolutionNotes;
      if (raw === null || raw === undefined || raw === "") {
        resolutionNotes = null;
      } else {
        const trimmed = trimString(raw);
        if (trimmed.length > 2000) {
          return sendError(res, 400, "Description must be 2000 characters or fewer.");
        }
        resolutionNotes = trimmed || null;
      }
    }

    await db.sequelize.transaction(async (transaction) => {
      await ticket.update(
        {
          status: "resolved",
          resolvedAt: new Date(),
          resolvedBy: req.user.id,
          resolutionNotes,
        },
        { transaction }
      );
      const vehicle = await Vehicle.findByPk(ticket.vehicleId, { transaction });
      if (vehicle) {
        await vehicle.update({ status: "available" }, { transaction });
      }
    });

    const loaded = await MaintenanceRequest.findByPk(ticket.id, { include: ticketIncludes });
    return res.send(present(loaded));
  } catch (err) {
    logger.error(err.message);
    return sendError(res, 500, "Unable to resolve maintenance request.");
  }
};

export default controller;

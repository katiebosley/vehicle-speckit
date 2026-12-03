import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { syncTestDatabase, signInAs, createArea, createUser } from "./helpers.js";

const Vehicle = db.vehicle;
const VehicleType = db.vehicleType;
const AreaAdmin = db.areaAdmin;
const MaintenanceRequest = db.maintenanceRequest;

const API = "/vehicle-t2";
const GOOD_DESCRIPTION = "ABS light stayed on after the trip return. Pedal feels soft.";

async function createType() {
  return VehicleType.create({
    name: `Van ${Date.now()}`,
    defaultPassengerCapacity: 12,
    isActive: true,
  });
}

async function createFleetVehicle(area, type, overrides = {}) {
  const stamp = `${Date.now()}${Math.floor(Math.random() * 10000)}`;
  return Vehicle.create({
    areaId: area.id,
    vehicleTypeId: type.id,
    name: overrides.name ?? `Van ${stamp.slice(-4)}`,
    make: "Ford",
    model: "Transit",
    year: 2022,
    vin: `V${stamp}`.slice(0, 17),
    purchasedDate: "2022-01-01",
    color: "White",
    capacity: 12,
    licensePlate: `P${stamp}`.slice(0, 15),
    licensePlateExpireMonth: 6,
    currentMileage: 1000,
    status: overrides.status ?? "available",
  });
}

function validBody(vehicleId, overrides = {}) {
  return {
    vehicleId,
    title: "Brake warning light",
    description: GOOD_DESCRIPTION,
    urgency: "high",
    ...overrides,
  };
}

describe("Feature 7 — Maintenance User Requests", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  describe("US-7.1 — Submit a maintenance request", () => {
    it("Requestor submits a valid maintenance request", async () => {
      const { user, auth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);

      const res = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id));

      expect(res.status).toBe(201);
      expect(res.body.status).toBe("open");
      expect(res.body.reporterId).toBe(user.id);
      expect(res.body.startedAt).toBeNull();
      expect(res.body.resolvedAt).toBeNull();
      expect(res.body.resolvedBy).toBeNull();
    });

    it("Area admin submits for a managed-area vehicle", async () => {
      const { user, auth } = await signInAs("area_admin");
      const area = await createArea({ name: "Athletics" });
      await AreaAdmin.create({ userId: user.id, areaId: area.id, assignedAt: new Date() });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);

      const res = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id));

      expect(res.status).toBe(201);
      expect(res.body.status).toBe("open");
    });

    it("Area admin cannot report a vehicle outside managed areas", async () => {
      const { user, auth } = await signInAs("area_admin");
      const athletics = await createArea({ name: "Athletics" });
      const support = await createArea({ name: "Support Central" });
      await AreaAdmin.create({ userId: user.id, areaId: athletics.id, assignedAt: new Date() });
      const type = await createType();
      const vehicle = await createFleetVehicle(support, type);

      const res = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id));

      expect(res.status).toBe(403);
      expect(res.body).toEqual({ message: "You do not manage this area." });
    });

    it("Maintenance cannot create a maintenance request", async () => {
      const { auth } = await signInAs("maintenance");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);

      const res = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id));

      expect(res.status).toBe(403);
      expect(res.body).toEqual({ message: "You do not have permission for this action." });
    });

    it("Unauthenticated user cannot create", async () => {
      const res = await request(app).post(`${API}/maintenance-requests`).send(validBody(1));
      expect(res.status).toBe(401);
    });
  });

  describe("US-7.2 — Validation", () => {
    it("Reporter omits a required field", async () => {
      const { auth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);

      const res = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id, { description: undefined }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "All required fields must be provided." });
      expect(await MaintenanceRequest.count()).toBe(0);
    });

    it("Description too short", async () => {
      const { auth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);

      const res = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id, { description: "Too short" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Description must be at least 20 characters." });
    });

    it("Invalid urgency", async () => {
      const { auth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);

      const res = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id, { urgency: "critical" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Urgency must be low, medium, or high." });
    });

    it("Retired vehicle cannot be reported", async () => {
      const { auth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type, { status: "retired" });

      const res = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Cannot report maintenance on a retired vehicle." });
    });

    it("Duplicate open ticket rejected", async () => {
      const { auth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);

      await request(app).post(`${API}/maintenance-requests`).set(auth).send(validBody(vehicle.id));
      const res = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id, { title: "Second report" }));

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        message: "This vehicle already has an open maintenance request.",
      });
    });
  });

  describe("US-7.3 — Vehicle status on submit", () => {
    it("Create sets vehicle status to maintenance", async () => {
      const { auth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);

      const res = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id));

      expect(res.status).toBe(201);
      expect(res.body.vehicle.status).toBe("maintenance");
      expect((await Vehicle.findByPk(vehicle.id)).status).toBe("maintenance");
    });

    it("Failed create does not change vehicle status", async () => {
      const { auth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);

      await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id, { description: "short" }));

      expect((await Vehicle.findByPk(vehicle.id)).status).toBe("available");
    });
  });

  describe("US-7.4 — Maintenance queue", () => {
    it("Maintenance lists tickets from all areas", async () => {
      const { auth: maintAuth } = await signInAs("maintenance");
      const { auth: reporterAuth } = await signInAs("requestor");
      const athletics = await createArea({ name: "Athletics" });
      const support = await createArea({ name: "Support Central" });
      const type = await createType();
      const v1 = await createFleetVehicle(athletics, type, { name: "Ath Van" });
      const v2 = await createFleetVehicle(support, type, { name: "Sup Van" });

      await request(app).post(`${API}/maintenance-requests`).set(reporterAuth).send(validBody(v1.id));
      await request(app)
        .post(`${API}/maintenance-requests`)
        .set(reporterAuth)
        .send(validBody(v2.id, { title: "Second" }));

      const res = await request(app).get(`${API}/maintenance-requests`).set(maintAuth);
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].createdAt >= res.body[1].createdAt).toBe(true);
    });

    it("Maintenance filters by status", async () => {
      const { auth: maintAuth } = await signInAs("maintenance");
      const { auth: reporterAuth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const openVehicle = await createFleetVehicle(area, type, { name: "Open Van" });
      const resolvedVehicle = await createFleetVehicle(area, type, { name: "Resolved Van" });

      const open = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(reporterAuth)
        .send(validBody(openVehicle.id));
      const resolved = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(reporterAuth)
        .send(validBody(resolvedVehicle.id, { title: "Done issue" }));
      await request(app)
        .put(`${API}/maintenance-requests/${resolved.body.id}/resolve`)
        .set(maintAuth);

      const res = await request(app)
        .get(`${API}/maintenance-requests?status=open`)
        .set(maintAuth);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].id).toBe(open.body.id);
    });
  });

  describe("US-7.5 — Start work", () => {
    it("Maintenance starts an open request", async () => {
      const { auth: maintAuth } = await signInAs("maintenance");
      const { auth: reporterAuth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);
      const created = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(reporterAuth)
        .send(validBody(vehicle.id));

      const res = await request(app)
        .put(`${API}/maintenance-requests/${created.body.id}/start`)
        .set(maintAuth);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("in_progress");
      expect(res.body.startedAt).toBeTruthy();
      expect((await Vehicle.findByPk(vehicle.id)).status).toBe("maintenance");
    });

    it("Cannot start a resolved request", async () => {
      const { auth: maintAuth } = await signInAs("maintenance");
      const { auth: reporterAuth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);
      const created = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(reporterAuth)
        .send(validBody(vehicle.id));
      await request(app)
        .put(`${API}/maintenance-requests/${created.body.id}/resolve`)
        .set(maintAuth);

      const res = await request(app)
        .put(`${API}/maintenance-requests/${created.body.id}/start`)
        .set(maintAuth);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Only open maintenance requests can be started." });
    });

    it("Requestor cannot start a request", async () => {
      const { auth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);
      const created = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(auth)
        .send(validBody(vehicle.id));

      const res = await request(app)
        .put(`${API}/maintenance-requests/${created.body.id}/start`)
        .set(auth);

      expect(res.status).toBe(403);
      expect(res.body).toEqual({ message: "You do not have permission for this action." });
    });
  });

  describe("US-7.6 — Resolve", () => {
    it("Maintenance resolves and vehicle becomes available", async () => {
      const { user, auth: maintAuth } = await signInAs("maintenance");
      const { auth: reporterAuth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);
      const created = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(reporterAuth)
        .send(validBody(vehicle.id));
      await request(app)
        .put(`${API}/maintenance-requests/${created.body.id}/start`)
        .set(maintAuth);

      const res = await request(app)
        .put(`${API}/maintenance-requests/${created.body.id}/resolve`)
        .set(maintAuth)
        .send({ resolutionNotes: "Replaced pads." });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("resolved");
      expect(res.body.resolvedBy).toBe(user.id);
      expect(res.body.resolvedAt).toBeTruthy();
      expect(res.body.resolutionNotes).toBe("Replaced pads.");
      expect((await Vehicle.findByPk(vehicle.id)).status).toBe("available");
    });

    it("Admin can resolve from open", async () => {
      const { auth: adminAuth } = await signInAs("admin");
      const { auth: reporterAuth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);
      const created = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(reporterAuth)
        .send(validBody(vehicle.id));

      const res = await request(app)
        .put(`${API}/maintenance-requests/${created.body.id}/resolve`)
        .set(adminAuth);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("resolved");
      expect((await Vehicle.findByPk(vehicle.id)).status).toBe("available");
    });

    it("Cannot resolve twice", async () => {
      const { auth: maintAuth } = await signInAs("maintenance");
      const { auth: reporterAuth } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);
      const created = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(reporterAuth)
        .send(validBody(vehicle.id));
      await request(app)
        .put(`${API}/maintenance-requests/${created.body.id}/resolve`)
        .set(maintAuth);

      const res = await request(app)
        .put(`${API}/maintenance-requests/${created.body.id}/resolve`)
        .set(maintAuth);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "Only open or in-progress maintenance requests can be resolved.",
      });
    });
  });

  describe("US-7.9 — Scoped views", () => {
    it("Requestor lists only own tickets", async () => {
      const { auth: a } = await signInAs("requestor");
      const { auth: b } = await signInAs("requestor");
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const v1 = await createFleetVehicle(area, type, { name: "A" });
      const v2 = await createFleetVehicle(area, type, { name: "B" });

      const mine = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(a)
        .send(validBody(v1.id));
      await request(app).post(`${API}/maintenance-requests`).set(b).send(validBody(v2.id));

      const res = await request(app).get(`${API}/maintenance-requests`).set(a);
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].id).toBe(mine.body.id);
    });

    it("Area admin lists managed-area tickets only", async () => {
      const { user, auth: areaAuth } = await signInAs("area_admin");
      const { auth: reporterAuth } = await signInAs("requestor");
      const athletics = await createArea({ name: "Athletics" });
      const support = await createArea({ name: "Support Central" });
      await AreaAdmin.create({ userId: user.id, areaId: athletics.id, assignedAt: new Date() });
      const type = await createType();
      const ath = await createFleetVehicle(athletics, type, { name: "Ath" });
      const sup = await createFleetVehicle(support, type, { name: "Sup" });

      const athTicket = await request(app)
        .post(`${API}/maintenance-requests`)
        .set(reporterAuth)
        .send(validBody(ath.id));
      await request(app)
        .post(`${API}/maintenance-requests`)
        .set(reporterAuth)
        .send(validBody(sup.id, { title: "Other" }));

      const res = await request(app).get(`${API}/maintenance-requests`).set(areaAuth);
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].id).toBe(athTicket.body.id);
    });

    it("Admin lists all tickets", async () => {
      const { auth: adminAuth } = await signInAs("admin");
      const { auth: reporterAuth } = await signInAs("requestor");
      const athletics = await createArea({ name: "Athletics" });
      const support = await createArea({ name: "Support Central" });
      const type = await createType();
      const ath = await createFleetVehicle(athletics, type, { name: "Ath" });
      const sup = await createFleetVehicle(support, type, { name: "Sup" });

      await request(app).post(`${API}/maintenance-requests`).set(reporterAuth).send(validBody(ath.id));
      await request(app)
        .post(`${API}/maintenance-requests`)
        .set(reporterAuth)
        .send(validBody(sup.id, { title: "Other" }));

      const res = await request(app).get(`${API}/maintenance-requests`).set(adminAuth);
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it("Requestor cannot open another user’s ticket by id", async () => {
      const { auth: a } = await signInAs("requestor");
      const other = await createUser({ role: "requestor" });
      const area = await createArea({ name: "Athletics" });
      const type = await createType();
      const vehicle = await createFleetVehicle(area, type);
      const ticket = await MaintenanceRequest.create({
        reporterId: other.id,
        vehicleId: vehicle.id,
        title: "Other ticket",
        description: GOOD_DESCRIPTION,
        urgency: "low",
        status: "open",
      });

      const res = await request(app).get(`${API}/maintenance-requests/${ticket.id}`).set(a);
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: "Maintenance request not found." });
    });
  });
});

import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { syncTestDatabase, signInAs, createArea } from "./helpers.js";

const Vehicle = db.vehicle;
const VehicleType = db.vehicleType;

async function createFleetVehicle(overrides = {}) {
  const area = overrides.area ?? (await createArea({ name: `Status Area ${Date.now()}` }));
  const type =
    overrides.type ??
    (await VehicleType.create({
      name: `Type ${Date.now()}`,
      defaultPassengerCapacity: 5,
      isActive: true,
    }));
  const stamp = Date.now().toString().slice(-8);
  const vehicle = await Vehicle.create({
    areaId: area.id,
    vehicleTypeId: type.id,
    make: "Ford",
    model: "Transit",
    year: 2022,
    vin: `VIN${stamp}${Math.floor(Math.random() * 1000)}`.slice(0, 17),
    purchasedDate: "2022-01-01",
    color: "White",
    capacity: 8,
    licensePlate: `PL${stamp}`.slice(0, 15),
    licensePlateExpireMonth: 6,
    currentMileage: 1000,
    status: "available",
    ...overrides.vehicle,
  });
  return { area, type, vehicle };
}

describe("Feature 7 — Vehicle status endpoint", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  it("Maintenance sets vehicle status via status endpoint", async () => {
    const { auth } = await signInAs("maintenance");
    const { vehicle } = await createFleetVehicle();

    const res = await request(app)
      .put(`/vehicle-t2/vehicles/${vehicle.id}/status`)
      .set(auth)
      .send({ status: "maintenance" });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("maintenance");
  });

  it("Admin sets vehicle available via status endpoint", async () => {
    const { auth } = await signInAs("admin");
    const { vehicle } = await createFleetVehicle({ vehicle: { status: "maintenance" } });

    const res = await request(app)
      .put(`/vehicle-t2/vehicles/${vehicle.id}/status`)
      .set(auth)
      .send({ status: "available" });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("available");
  });

  it("Status endpoint rejects retired", async () => {
    const { auth } = await signInAs("maintenance");
    const { vehicle } = await createFleetVehicle();

    const res = await request(app)
      .put(`/vehicle-t2/vehicles/${vehicle.id}/status`)
      .set(auth)
      .send({ status: "retired" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Status must be available or maintenance." });
  });
});

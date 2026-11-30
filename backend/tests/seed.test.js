import db from "../app/models/index.js";
import { seed, seedFleet, SEED_EMAILS } from "../scripts/seed.mjs";

const User = db.user;
const Area = db.area;
const AreaAdmin = db.areaAdmin;
const VehicleType = db.vehicleType;
const Vehicle = db.vehicle;
const VehicleUnavailability = db.vehicleUnavailability;
const Destination = db.destination;
const Request = db.request;
const VehicleAssignment = db.vehicleAssignment;
const TripLog = db.tripLog;

async function clearSeedTables() {
  await TripLog.destroy({ where: {} });
  await VehicleAssignment.destroy({ where: {} });
  await Request.destroy({ where: {} });
  await VehicleUnavailability.destroy({ where: {} });
  await Vehicle.destroy({ where: {} });
  await VehicleType.destroy({ where: {} });
  await Destination.destroy({ where: {} });
  await AreaAdmin.destroy({ where: {} });
  await Area.destroy({ where: {} });
  await db.session.destroy({ where: {} });
  await User.destroy({ where: {} });
}

describe("Feature 2 — Areas, Area Admins & Deployment", () => {
  beforeAll(async () => {
    await db.sequelize.sync({ alter: true });
  });

  beforeEach(async () => {
    await clearSeedTables();
  });

  describe("US-2.6 — Load sample data with one command", () => {
    it("Seed loads sample users, areas and area admins", async () => {
      await seed();

      const admins = await User.findAll({ where: { role: "admin" } });
      const areaAdmins = await User.findAll({ where: { role: "area_admin" } });
      const requestors = await User.findAll({ where: { role: "requestor" } });
      expect(admins).toHaveLength(1);
      expect(areaAdmins).toHaveLength(2);
      expect(requestors).toHaveLength(3);

      const driver = await User.findOne({ where: { email: SEED_EMAILS.requestorDriver } });
      expect(driver.isApprovedDriver).toBe(true);
      expect(driver.licenseExpiration).toBeTruthy();
      expect(new Date(driver.licenseExpiration).getTime()).toBeGreaterThan(Date.now());

      for (const name of ["Athletics", "Support Central", "Maintenance"]) {
        const area = await Area.findOne({ where: { name } });
        expect(area).not.toBeNull();
        expect(area.isActive).toBe(true);
      }

      const firstAdmin = await User.findOne({ where: { email: SEED_EMAILS.areaAdmin1 } });
      const secondAdmin = await User.findOne({ where: { email: SEED_EMAILS.areaAdmin2 } });
      const athletics = await Area.findOne({ where: { name: "Athletics" } });
      const support = await Area.findOne({ where: { name: "Support Central" } });
      const maintenance = await Area.findOne({ where: { name: "Maintenance" } });

      expect(await AreaAdmin.findOne({ where: { userId: firstAdmin.id, areaId: athletics.id } })).not.toBeNull();
      expect(await AreaAdmin.findOne({ where: { userId: secondAdmin.id, areaId: support.id } })).not.toBeNull();
      expect(
        await AreaAdmin.findOne({ where: { userId: secondAdmin.id, areaId: maintenance.id } })
      ).not.toBeNull();
    });

    it("Running the seed twice creates no duplicates", async () => {
      await seed();
      const userCount = await User.count();
      const areaCount = await Area.count();
      const areaAdminCount = await AreaAdmin.count();
      const vehicleCount = await Vehicle.count();
      const requestCount = await Request.count();

      await seed();

      expect(await User.count()).toBe(userCount);
      expect(await Area.count()).toBe(areaCount);
      expect(await AreaAdmin.count()).toBe(areaAdminCount);
      expect(await Vehicle.count()).toBe(vehicleCount);
      expect(await Request.count()).toBe(requestCount);
    });
  });
});

describe("Feature 3 — Fleet Management", () => {
  beforeAll(async () => {
    await db.sequelize.sync({ alter: true });
    for (const name of ["Athletics", "Support Central", "Maintenance"]) {
      const existing = await Area.findOne({ where: { name } });
      if (!existing) {
        await Area.create({ name, isActive: true });
      }
    }
  });

  beforeEach(async () => {
    await VehicleUnavailability.destroy({ where: {} });
    await Vehicle.destroy({ where: {} });
    await VehicleType.destroy({ where: {} });
  });

  describe("US-3.7 — Load sample fleet data with the existing seed", () => {
    it("Seed loads vehicle types and vehicles", async () => {
      await seedFleet();

      const types = await VehicleType.findAll();
      const names = types.map((type) => type.name).sort();
      expect(names).toEqual(["Car", "Golf Cart", "Truck", "Van"]);
      expect(types.every((type) => type.isActive)).toBe(true);

      for (const areaName of ["Athletics", "Support Central", "Maintenance"]) {
        const area = await Area.findOne({ where: { name: areaName } });
        const count = await Vehicle.count({ where: { areaId: area.id } });
        expect(count).toBeGreaterThan(0);
      }

      const maintenance = await Area.findOne({ where: { name: "Maintenance" } });
      const blocked = await Vehicle.findOne({ where: { areaId: maintenance.id, status: "maintenance" } });
      expect(blocked).not.toBeNull();
    });

    it("Running the seed twice creates no duplicates", async () => {
      await seedFleet();
      const typeCount = await VehicleType.count();
      const vehicleCount = await Vehicle.count();

      await seedFleet();

      expect(await VehicleType.count()).toBe(typeCount);
      expect(await Vehicle.count()).toBe(vehicleCount);

      for (const name of ["Car", "Truck", "Van", "Golf Cart"]) {
        expect(await VehicleType.count({ where: { name } })).toBe(1);
      }
      for (const vin of ["ATHCAR000001", "SUPTRK000001", "MNTVAN000001", "MNTGLF000001"]) {
        expect(await Vehicle.count({ where: { vin } })).toBe(1);
      }
    });
  });
});

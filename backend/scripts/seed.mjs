import path from "path";
import { pathToFileURL } from "url";
import db from "../app/models/index.js";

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

/** Replace these with your OC emails so Google sign-in links the seeded rows. */
export const SEED_EMAILS = {
  admin: "admin@oc.edu",
  areaAdmin1: "areaadmin1@oc.edu",
  areaAdmin2: "areaadmin2@oc.edu",
  requestorDriver: "driver@oc.edu",
  requestor2: "requestor2@oc.edu",
  requestor3: "requestor3@oc.edu",
};

const USERS = [
  {
    email: SEED_EMAILS.admin,
    firstName: "Ada",
    lastName: "Admin",
    role: "admin",
    phone: "405-555-0100",
  },
  {
    email: SEED_EMAILS.areaAdmin1,
    firstName: "Alex",
    lastName: "Athletics",
    role: "area_admin",
    phone: "405-555-0101",
  },
  {
    email: SEED_EMAILS.areaAdmin2,
    firstName: "Sam",
    lastName: "Support",
    role: "area_admin",
    phone: "405-555-0102",
  },
  {
    email: SEED_EMAILS.requestorDriver,
    firstName: "Riley",
    lastName: "Driver",
    role: "requestor",
    phone: "405-555-0103",
    isApprovedDriver: true,
    licenseExpiration: futureLicenseDate(),
  },
  {
    email: SEED_EMAILS.requestor2,
    firstName: "Pat",
    lastName: "Requestor",
    role: "requestor",
    phone: "405-555-0104",
  },
  {
    email: SEED_EMAILS.requestor3,
    firstName: "Jordan",
    lastName: "Traveler",
    role: "requestor",
    phone: "405-555-0105",
  },
];

const AREAS = [
  {
    name: "Athletics",
    description: "Team vans and buses for OC Athletics.",
  },
  {
    name: "Support Central",
    description: "Campus support and shuttle vehicles.",
  },
  {
    name: "Maintenance",
    description: "Facilities and grounds vehicles.",
  },
];

const TYPES = [
  { name: "Car", defaultPassengerCapacity: 5 },
  { name: "Truck", defaultPassengerCapacity: 3 },
  { name: "Van", defaultPassengerCapacity: 12 },
  { name: "Golf Cart", defaultPassengerCapacity: 4 },
];

const VEHICLES = [
  {
    areaName: "Athletics",
    typeName: "Car",
    vin: "ATHCAR000001",
    licensePlate: "ATH-001",
    make: "Toyota",
    model: "Camry",
    year: 2022,
    color: "White",
    capacity: 5,
    status: "available",
  },
  {
    areaName: "Support Central",
    typeName: "Truck",
    vin: "SUPTRK000001",
    licensePlate: "SUP-001",
    make: "Ford",
    model: "F-150",
    year: 2021,
    color: "Black",
    capacity: 3,
    status: "available",
  },
  {
    areaName: "Maintenance",
    typeName: "Van",
    vin: "MNTVAN000001",
    licensePlate: "MNT-001",
    make: "Ford",
    model: "Transit",
    year: 2020,
    color: "White",
    capacity: 12,
    status: "available",
  },
  {
    areaName: "Maintenance",
    typeName: "Golf Cart",
    vin: "MNTGLF000001",
    licensePlate: "MNT-002",
    make: "Club Car",
    model: "Onward",
    year: 2023,
    color: "Red",
    capacity: 4,
    status: "maintenance",
  },
];

const DESTINATIONS = ["OC Campus", "Will Rogers Airport", "Downtown OKC"];

const SEED_PURPOSE = {
  pending: "[Seed] Athletics away game — pending",
  approved: "[Seed] Support Central campus run — approved",
  completed: "[Seed] Maintenance supply run — completed",
};

function futureLicenseDate() {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
}

function atLocalHour(daysFromNow, hour) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function findByName(model, name) {
  return model.findOne({
    where: db.sequelize.where(db.sequelize.fn("LOWER", db.sequelize.col("name")), name.toLowerCase()),
  });
}

async function seedUsers() {
  const byEmail = new Map();
  for (const sample of USERS) {
    const email = sample.email.trim().toLowerCase();
    let user = await User.findOne({ where: { email } });
    if (!user) {
      user = await User.create({
        email,
        firstName: sample.firstName,
        lastName: sample.lastName,
        phone: sample.phone ?? null,
        role: sample.role,
        isApprovedDriver: sample.isApprovedDriver ?? false,
        licenseExpiration: sample.licenseExpiration ?? null,
        isActive: true,
      });
    }
    byEmail.set(email, user);
  }
  return byEmail;
}

async function seedAreas() {
  const byName = new Map();
  for (const sample of AREAS) {
    let area = await Area.findOne({ where: { name: sample.name } });
    if (!area) {
      area = await Area.create({
        name: sample.name,
        description: sample.description,
        isActive: true,
      });
    }
    byName.set(sample.name, area);
  }
  return byName;
}

async function seedAreaAdmins(usersByEmail, areasByName) {
  const links = [
    { email: SEED_EMAILS.areaAdmin1, areaName: "Athletics" },
    { email: SEED_EMAILS.areaAdmin2, areaName: "Support Central" },
    { email: SEED_EMAILS.areaAdmin2, areaName: "Maintenance" },
  ];

  for (const link of links) {
    const user = usersByEmail.get(link.email.trim().toLowerCase());
    const area = areasByName.get(link.areaName);
    if (!user || !area) {
      continue;
    }
    const existing = await AreaAdmin.findOne({
      where: { userId: user.id, areaId: area.id },
    });
    if (!existing) {
      await AreaAdmin.create({
        userId: user.id,
        areaId: area.id,
        assignedAt: new Date(),
      });
    }
  }
}

export async function seedFleet() {
  const typesByName = new Map();

  for (const type of TYPES) {
    const existing = await findByName(VehicleType, type.name);
    if (existing) {
      typesByName.set(type.name, existing);
      continue;
    }
    const created = await VehicleType.create({
      name: type.name,
      defaultPassengerCapacity: type.defaultPassengerCapacity,
      isActive: true,
    });
    typesByName.set(type.name, created);
  }

  for (const sample of VEHICLES) {
    const existing = await Vehicle.findOne({
      where: db.sequelize.where(db.sequelize.fn("LOWER", db.sequelize.col("vin")), sample.vin.toLowerCase()),
    });
    if (existing) {
      continue;
    }

    const area = await Area.findOne({ where: { name: sample.areaName } });
    if (!area) {
      throw new Error(`Area ${sample.areaName} was not found. Run the Feature 2 seed first.`);
    }

    const type = typesByName.get(sample.typeName);
    await Vehicle.create({
      areaId: area.id,
      vehicleTypeId: type.id,
      make: sample.make,
      model: sample.model,
      year: sample.year,
      vin: sample.vin,
      purchasedDate: "2020-01-15",
      color: sample.color,
      capacity: sample.capacity,
      licensePlate: sample.licensePlate,
      licensePlateExpireMonth: 6,
      currentMileage: 1000,
      status: sample.status,
    });
  }

  return typesByName;
}

async function seedDestinations() {
  const byName = new Map();
  for (const name of DESTINATIONS) {
    let destination = await findByName(Destination, name);
    if (!destination) {
      destination = await Destination.create({ name, isActive: true });
    }
    byName.set(name, destination);
  }
  return byName;
}

async function seedUnavailability(usersByEmail) {
  const golfCart = await Vehicle.findOne({ where: { vin: "MNTGLF000001" } });
  const admin = usersByEmail.get(SEED_EMAILS.admin.trim().toLowerCase());
  if (!golfCart || !admin) {
    return;
  }

  const startsAt = atLocalHour(1, 8);
  const endsAt = atLocalHour(3, 17);
  const reason = "[Seed] Scheduled service";
  const existing = await VehicleUnavailability.findOne({
    where: { vehicleId: golfCart.id, reason },
  });
  if (!existing) {
    await VehicleUnavailability.create({
      vehicleId: golfCart.id,
      startsAt,
      endsAt,
      reason,
      createdBy: admin.id,
    });
  }
}

async function seedRequests(usersByEmail, areasByName, typesByName, destinationsByName) {
  const driver = usersByEmail.get(SEED_EMAILS.requestorDriver.trim().toLowerCase());
  const requestor = usersByEmail.get(SEED_EMAILS.requestor2.trim().toLowerCase());
  const admin = usersByEmail.get(SEED_EMAILS.admin.trim().toLowerCase());
  if (!driver || !requestor || !admin) {
    return;
  }

  const athletics = areasByName.get("Athletics");
  const support = areasByName.get("Support Central");
  const maintenance = areasByName.get("Maintenance");
  const car = typesByName.get("Car");
  const truck = typesByName.get("Truck");
  const van = typesByName.get("Van");
  const campus = destinationsByName.get("OC Campus");
  const airport = destinationsByName.get("Will Rogers Airport");

  const samples = [
    {
      purpose: SEED_PURPOSE.pending,
      requesterId: requestor.id,
      areaId: athletics.id,
      vehicleTypeId: car.id,
      vehiclesNeeded: 1,
      passengerCount: 3,
      destination: airport.name,
      destinationId: airport.id,
      departureAt: atLocalHour(5, 8),
      returnAt: atLocalHour(5, 18),
      status: "pending",
    },
    {
      purpose: SEED_PURPOSE.approved,
      requesterId: driver.id,
      areaId: support.id,
      vehicleTypeId: truck.id,
      vehiclesNeeded: 1,
      passengerCount: 2,
      destination: campus.name,
      destinationId: campus.id,
      departureAt: atLocalHour(2, 9),
      returnAt: atLocalHour(2, 15),
      status: "approved",
      reviewedBy: admin.id,
      reviewedAt: atLocalHour(-1, 12),
      reviewNotes: "[Seed] Approved for demo",
    },
    {
      purpose: SEED_PURPOSE.completed,
      requesterId: driver.id,
      areaId: maintenance.id,
      vehicleTypeId: van.id,
      vehiclesNeeded: 1,
      passengerCount: 4,
      destination: "Home Depot",
      destinationId: null,
      departureAt: atLocalHour(-7, 8),
      returnAt: atLocalHour(-7, 14),
      status: "completed",
      reviewedBy: admin.id,
      reviewedAt: atLocalHour(-8, 10),
      reviewNotes: "[Seed] Completed trip",
    },
  ];

  const requestsByPurpose = new Map();
  for (const sample of samples) {
    let request = await Request.findOne({ where: { purpose: sample.purpose } });
    if (!request) {
      request = await Request.create(sample);
    }
    requestsByPurpose.set(sample.purpose, request);
  }
  return requestsByPurpose;
}

async function seedAssignmentsAndTripLogs(usersByEmail, requestsByPurpose) {
  const driver = usersByEmail.get(SEED_EMAILS.requestorDriver.trim().toLowerCase());
  const admin = usersByEmail.get(SEED_EMAILS.admin.trim().toLowerCase());
  const truck = await Vehicle.findOne({ where: { vin: "SUPTRK000001" } });
  const van = await Vehicle.findOne({ where: { vin: "MNTVAN000001" } });
  if (!driver || !admin || !truck || !van) {
    return;
  }

  const approved = requestsByPurpose.get(SEED_PURPOSE.approved);
  const completed = requestsByPurpose.get(SEED_PURPOSE.completed);

  if (approved) {
    const existing = await VehicleAssignment.findOne({
      where: { requestId: approved.id, vehicleId: truck.id },
    });
    if (!existing) {
      await VehicleAssignment.create({
        requestId: approved.id,
        vehicleId: truck.id,
        driverId: driver.id,
        assignedBy: admin.id,
        assignedAt: atLocalHour(-1, 12),
      });
    }
  }

  if (completed) {
    let assignment = await VehicleAssignment.findOne({
      where: { requestId: completed.id, vehicleId: van.id },
    });
    if (!assignment) {
      assignment = await VehicleAssignment.create({
        requestId: completed.id,
        vehicleId: van.id,
        driverId: driver.id,
        assignedBy: admin.id,
        assignedAt: atLocalHour(-8, 10),
      });
    }

    const existingLog = await TripLog.findOne({ where: { assignmentId: assignment.id } });
    if (!existingLog) {
      await TripLog.create({
        assignmentId: assignment.id,
        startMileage: 1000,
        endMileage: 1042,
        fuelAddedGallons: 8.5,
        pickedUpAt: atLocalHour(-7, 8),
        returnedAt: atLocalHour(-7, 14),
        issuesReported: null,
      });
    }
  }
}

/**
 * Full demo seed: users, areas, area admins, fleet, destinations,
 * unavailability, sample requests, assignments, and a completed trip log.
 */
export async function seed() {
  const usersByEmail = await seedUsers();
  const areasByName = await seedAreas();
  await seedAreaAdmins(usersByEmail, areasByName);
  const typesByName = await seedFleet();
  const destinationsByName = await seedDestinations();
  await seedUnavailability(usersByEmail);
  const requestsByPurpose = await seedRequests(
    usersByEmail,
    areasByName,
    typesByName,
    destinationsByName
  );
  await seedAssignmentsAndTripLogs(usersByEmail, requestsByPurpose ?? new Map());
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  seed()
    .then(async () => {
      console.log("Seed complete.");
      console.log("Sign in with a seeded email (Google links by email on first sign-in):");
      for (const [key, email] of Object.entries(SEED_EMAILS)) {
        console.log(`  ${key}: ${email}`);
      }
      await db.sequelize.close();
    })
    .catch(async (err) => {
      console.error(err.message);
      await db.sequelize.close();
      process.exit(1);
    });
}

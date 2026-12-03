/**
 * Feature 1 — Sign-in, Roles & User Management
 * Spec: features/feature-1-google-auth-user-management.md
 * Feature 4 — Making and Tracking Requests (US-4.8 test-role)
 * Spec: features/feature-4-making-and-tracking-requests.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { syncTestDatabase, createUser, signInAs } from "./helpers.js";

const API = "/vehicle-t2";

beforeEach(async () => {
  await syncTestDatabase();
});

afterAll(async () => {
  await db.sequelize.close();
});

describe("Feature 1 — Sign-in, Roles & User Management", () => {
  describe("US-1.8 — View and edit my profile", () => {
    it("User updates their name and phone", async () => {
      const { user, auth } = await signInAs("requestor", { firstName: "Jane", lastName: "Doe" });
      const other = await createUser({ firstName: "Other" });

      const res = await request(app)
        .put(`${API}/profile`)
        .set(auth)
        .send({ firstName: "  Janet ", lastName: "Doe", phone: " 405-555-0199 " });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: user.id, firstName: "Janet", phone: "405-555-0199" });
      expect(res.body).not.toHaveProperty("googleId");

      const reload = await request(app).get(`${API}/profile`).set(auth);
      expect(reload.body.firstName).toBe("Janet");
      expect((await db.user.findByPk(other.id)).firstName).toBe("Other");
    });

    it("User cannot change their own role through the profile", async () => {
      const { user, auth } = await signInAs("requestor");

      const res = await request(app)
        .put(`${API}/profile`)
        .set(auth)
        .send({
          firstName: "Jane",
          lastName: "Doe",
          role: "admin",
          email: "other@oc.edu",
          isApprovedDriver: true,
          isActive: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.role).toBe("requestor");
      expect(await db.user.findByPk(user.id)).toMatchObject({
        role: "requestor",
        email: user.email,
        isApprovedDriver: false,
        isActive: true,
      });
    });

    it("testing role endpoint switches the signed-in user's role", async () => {
      const { user, auth } = await signInAs("requestor");

      const res = await request(app)
        .put(`${API}/profile/test-role`)
        .set(auth)
        .send({ role: "admin" });

      expect(res.status).toBe(200);
      expect(res.body.role).toBe("admin");
      expect((await db.user.findByPk(user.id)).role).toBe("admin");
    });

    it("testing role endpoint is disabled in production", async () => {
      const previousEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = "production";
      const { user, auth } = await signInAs("requestor");

      try {
        const res = await request(app)
          .put(`${API}/profile/test-role`)
          .set(auth)
          .send({ role: "admin" });

        expect(res.status).toBe(404);
        expect((await db.user.findByPk(user.id)).role).toBe("requestor");
      } finally {
        process.env.NODE_ENV = previousEnv;
      }
    });

    it("rejects a whitespace-only first name, a missing last name, and a long phone", async () => {
      const { auth } = await signInAs("requestor");

      const first = await request(app)
        .put(`${API}/profile`)
        .set(auth)
        .send({ firstName: "   ", lastName: "Doe" });
      expect(first.status).toBe(400);
      expect(first.body).toEqual({ message: "First name is required." });

      const last = await request(app).put(`${API}/profile`).set(auth).send({ firstName: "Jane" });
      expect(last.status).toBe(400);
      expect(last.body).toEqual({ message: "Last name is required." });

      const phone = await request(app)
        .put(`${API}/profile`)
        .set(auth)
        .send({ firstName: "Jane", lastName: "Doe", phone: "1".repeat(21) });
      expect(phone.status).toBe(400);
      expect(phone.body).toEqual({ message: "Phone must be 20 characters or fewer." });

      const longName = await request(app)
        .put(`${API}/profile`)
        .set(auth)
        .send({ firstName: "J".repeat(101), lastName: "Doe" });
      expect(longName.status).toBe(400);
    });
  });
});

describe("Feature 4 — Making and Tracking Requests", () => {
  describe("US-4.8 — Toggle admin role for testing", () => {
    it("Requestor switches to admin via profile toggle", async () => {
      const { user, auth } = await signInAs("requestor");

      const res = await request(app)
        .put(`${API}/profile/test-role`)
        .set(auth)
        .send({ role: "admin" });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: user.id, role: "admin" });
      expect(res.body).not.toHaveProperty("googleId");
      expect((await db.user.findByPk(user.id)).role).toBe("admin");
    });

    it("Admin switches to requestor via profile toggle", async () => {
      const { user, auth } = await signInAs("admin");

      const res = await request(app)
        .put(`${API}/profile/test-role`)
        .set(auth)
        .send({ role: "requestor" });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: user.id, role: "requestor" });
      expect((await db.user.findByPk(user.id)).role).toBe("requestor");
    });

    it("Requestor switches to area admin via profile toggle", async () => {
      const { user, auth } = await signInAs("requestor");

      const res = await request(app)
        .put(`${API}/profile/test-role`)
        .set(auth)
        .send({ role: "area_admin" });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: user.id, role: "area_admin" });
      expect((await db.user.findByPk(user.id)).role).toBe("area_admin");
    });

    it("Test-role rejects an invalid role", async () => {
      const { user, auth } = await signInAs("requestor");

      const res = await request(app)
        .put(`${API}/profile/test-role`)
        .set(auth)
        .send({ role: "superuser" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Role must be admin, area_admin, requestor, or maintenance." });
      expect((await db.user.findByPk(user.id)).role).toBe("requestor");
    });

    it("Leaving area_admin via test-role clears area assignments", async () => {
      const { user, auth } = await signInAs("area_admin", { firstName: "Alex", lastName: "Reed" });
      const area = await db.area.create({
        name: "Athletics",
        description: null,
        isActive: true,
      });
      await db.areaAdmin.create({ userId: user.id, areaId: area.id, assignedAt: new Date() });
      expect(await db.areaAdmin.count({ where: { userId: user.id } })).toBe(1);

      const res = await request(app)
        .put(`${API}/profile/test-role`)
        .set(auth)
        .send({ role: "requestor" });

      expect(res.status).toBe(200);
      expect(res.body.role).toBe("requestor");
      expect(await db.areaAdmin.count({ where: { userId: user.id } })).toBe(0);
    });
  });
});

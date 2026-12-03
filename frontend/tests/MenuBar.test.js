/**
 * Feature 1 — Sign-in, Roles & User Management
 * Spec: features/feature-1-google-auth-user-management.md
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { h } from "vue";
import { mount, flushPromises } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import { VApp } from "vuetify/components";

vi.mock("../src/services/authServices.js", () => ({
  default: { loginUser: vi.fn(), logoutUser: vi.fn() },
}));

import authServices from "../src/services/authServices.js";
import Utils from "../src/config/utils.js";
import MenuBar from "../src/components/MenuBar.vue";
import { vuetify } from "./testUtils.js";

const Blank = { render: () => null };

async function mountMenuBar(path = "/") {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", name: "home", component: Blank },
      { path: "/login", name: "login", component: Blank },
      { path: "/users", name: "users", component: Blank },
      { path: "/profile", name: "profile", component: Blank },
      { path: "/areas", name: "areas", component: Blank },
      { path: "/my-areas", name: "my-areas", component: Blank },
      { path: "/vehicle-types", name: "vehicle-types", component: Blank },
      { path: "/fleet", name: "fleet", component: Blank },
      { path: "/review", name: "review", component: Blank },
      { path: "/calendar", name: "calendar", component: Blank },
      { path: "/availability", name: "availability", component: Blank },
      { path: "/my-requests", name: "my-requests", component: Blank },
      { path: "/maintenance-requests", name: "maintenance-requests", component: Blank },
    ],
  });
  await router.push(path);
  await router.isReady();

  const wrapper = mount(
    { render: () => h(VApp, null, { default: () => h(MenuBar) }) },
    { global: { plugins: [vuetify, router] } }
  );
  await flushPromises();
  return { wrapper, router };
}

const navButtons = (wrapper) =>
  wrapper
    .findAll(".v-app-bar .v-btn")
    .filter(
      (button) =>
        button.attributes("data-test") !== "nav-menu" &&
        button.attributes("data-test") !== "brand-home" &&
        button.text().trim()
    );

const labels = (wrapper) => navButtons(wrapper).map((button) => button.text().trim());

const clickButton = async (wrapper, label) => {
  const button = navButtons(wrapper).find((b) => b.text().trim() === label);
  await button.trigger("click");
  await flushPromises();
};

function signInAs(role, overrides = {}) {
  Utils.setStore("user", {
    userId: 1,
    firstName: "Jane",
    lastName: "Doe",
    role,
    token: "session-token",
    ...overrides,
  });
}

beforeEach(() => {
  localStorage.clear();
  window.google = { accounts: { id: { disableAutoSelect: vi.fn() } } };
  // Wide viewport so inline nav (name + Sign out) is used in tests
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: true,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});

afterEach(() => {
  delete window.google;
  vi.clearAllMocks();
});

describe("Feature 5 — Vehicle Management", () => {
  describe("US-5.1 — Select to work with the review queue", () => {
    it("Menu Selection", async () => {
      signInAs("area_admin");
      const { wrapper, router } = await mountMenuBar("/");

      await clickButton(wrapper, "Review");

      expect(router.currentRoute.value.name).toBe("review");
    });
  });

  describe("US-5.13 — Restrict review to area admins and admins", () => {
    it("Requestor does not see Review in the menu", async () => {
      signInAs("requestor");
      const { wrapper } = await mountMenuBar("/");

      expect(labels(wrapper)).not.toContain("Review");
    });
  });
});

describe("Feature 1 — Sign-in, Roles & User Management", () => {
  describe("US-1.3 — Sign out", () => {
    it("User signs out", async () => {
      signInAs("requestor");
      authServices.logoutUser.mockResolvedValue({ data: {} });
      const { wrapper, router } = await mountMenuBar("/");

      await clickButton(wrapper, "Sign out");

      expect(authServices.logoutUser).toHaveBeenCalledTimes(1);
      expect(window.google.accounts.id.disableAutoSelect).toHaveBeenCalled();
      expect(Utils.getStore("user")).toBeNull();
      expect(router.currentRoute.value.name).toBe("login");
      expect(wrapper.find(".v-app-bar").exists()).toBe(true);
      expect(labels(wrapper)).not.toContain("Sign out");
    });

    it("still clears the local session when the server logout fails", async () => {
      signInAs("requestor");
      authServices.logoutUser.mockRejectedValue(new Error("Network Error"));
      const { wrapper, router } = await mountMenuBar("/");

      await clickButton(wrapper, "Sign out");

      expect(Utils.getStore("user")).toBeNull();
      expect(router.currentRoute.value.name).toBe("login");
    });
  });

  describe("US-1.4 — Role-based menus and API access", () => {
    it("MenuBar is visible on the login page without nav items", async () => {
      const { wrapper } = await mountMenuBar("/login");

      expect(wrapper.find(".v-app-bar").exists()).toBe(true);
      expect(wrapper.find("[data-test='brand-home']").exists()).toBe(true);
      expect(wrapper.text()).toContain("Vehicle Scheduling");
      expect(labels(wrapper)).toEqual([]);
      expect(wrapper.text()).not.toMatch(/Profile|Users|Sign out/);
    });

    it("Requestor does not see admin-only menu items", async () => {
      signInAs("requestor");
      const { wrapper } = await mountMenuBar("/");

      expect(labels(wrapper)).toEqual([
        "My Requests",
        "Maintenance requests",
        "Check availability",
        "Profile",
        "Sign out",
      ]);
      expect(wrapper.find("[data-test='user-name']").text()).toBe("Jane Doe");
      expect(wrapper.find("[data-test='profile-link']").exists()).toBe(true);
    });

    it("area admin does not see Users either", async () => {
      signInAs("area_admin");
      const { wrapper } = await mountMenuBar("/");

      expect(labels(wrapper)).not.toContain("Users");
    });

    it("Admin sees Users in the menu", async () => {
      signInAs("admin");
      const { wrapper } = await mountMenuBar("/");

      expect(labels(wrapper)).toEqual([
        "Users",
        "Areas",
        "Vehicle Types",
        "Fleet",
        "Review",
        "Calendar",
        "Maintenance requests",
        "Check availability",
        "Profile",
        "Sign out",
      ]);
    });

    it("Maintenance MenuBar is limited", async () => {
      signInAs("maintenance");
      const { wrapper } = await mountMenuBar("/");

      expect(labels(wrapper)).toEqual([
        "Maintenance requests",
        "Check availability",
        "Profile",
        "Sign out",
      ]);
      expect(labels(wrapper)).not.toContain("Fleet");
      expect(labels(wrapper)).not.toContain("Review");
      expect(labels(wrapper)).not.toContain("Users");
      expect(labels(wrapper)).not.toContain("My Requests");
    });
  });

  describe("US-1.5 — View and search users", () => {
    it("Menu Selection", async () => {
      signInAs("admin");
      const { wrapper, router } = await mountMenuBar("/");

      await clickButton(wrapper, "Users");

      expect(router.currentRoute.value.name).toBe("users");
    });
  });

  describe("US-1.8 — View and edit my profile", () => {
    it("opens the profile view from the menu", async () => {
      signInAs("requestor");
      const { wrapper, router } = await mountMenuBar("/");

      await clickButton(wrapper, "Profile");

      expect(router.currentRoute.value.name).toBe("profile");
    });

    it("shows the new name after a profile save", async () => {
      signInAs("requestor");
      const { wrapper } = await mountMenuBar("/profile");

      signInAs("requestor", { firstName: "Janet" });
      window.dispatchEvent(new CustomEvent("user-changed"));
      await flushPromises();

      expect(wrapper.find("[data-test='user-name']").text()).toBe("Janet Doe");
    });
  });
});

describe("Feature 2 — Areas, Area Admins & Deployment", () => {
  describe("US-2.1 — Add, edit and deactivate areas", () => {
    it("Menu Selection", async () => {
      signInAs("admin");
      const { wrapper, router } = await mountMenuBar("/");

      await clickButton(wrapper, "Areas");

      expect(router.currentRoute.value.name).toBe("areas");
    });
  });

  describe("US-2.4 — See the areas I manage", () => {
    it("Area admin opens My Areas", async () => {
      signInAs("area_admin");
      const { wrapper, router } = await mountMenuBar("/");

      await clickButton(wrapper, "My Areas");

      expect(router.currentRoute.value.name).toBe("my-areas");
    });

    it("Role-based area menu items", async () => {
      signInAs("requestor");
      const requestor = await mountMenuBar("/");
      expect(labels(requestor.wrapper)).not.toContain("Areas");
      expect(labels(requestor.wrapper)).not.toContain("My Areas");

      signInAs("area_admin");
      const areaAdmin = await mountMenuBar("/");
      expect(labels(areaAdmin.wrapper)).toContain("My Areas");
      expect(labels(areaAdmin.wrapper)).not.toContain("Areas");

      signInAs("admin");
      const admin = await mountMenuBar("/");
      expect(labels(admin.wrapper)).toContain("Areas");
      expect(labels(admin.wrapper)).not.toContain("My Areas");
    });
  });
});

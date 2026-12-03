import { flushPromises } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MaintenanceRequests from "../src/views/MaintenanceRequests.vue";
import Utils from "../src/config/utils.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/maintenanceRequestServices.js", () => ({
  default: {
    list: vi.fn().mockResolvedValue({ data: [] }),
    vehicleOptions: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    start: vi.fn(),
    resolve: vi.fn(),
  },
}));

describe("Feature 7 — Maintenance requests UI", () => {
  beforeEach(() => {
    Utils.setStore("user", {
      userId: 1,
      firstName: "Morgan",
      lastName: "Mechanic",
      email: "maintenance@oc.edu",
      role: "maintenance",
      token: "token",
    });
  });

  it("Empty maintenance queue", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", name: "home", component: { template: "<div />" } },
        {
          path: "/maintenance-requests",
          name: "maintenance-requests",
          component: MaintenanceRequests,
        },
        {
          path: "/maintenance-requests/new",
          name: "maintenance-request-new",
          component: { template: "<div />" },
        },
        {
          path: "/maintenance-requests/:id",
          name: "maintenance-request-detail",
          component: { template: "<div />" },
        },
      ],
    });
    await router.push("/maintenance-requests");
    await router.isReady();

    const { wrapper } = await mountWithPlugins(MaintenanceRequests, { router });
    await flushPromises();
    expect(wrapper.text()).toContain("No maintenance requests.");
  });
});

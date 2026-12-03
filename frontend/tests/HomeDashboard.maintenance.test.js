import { flushPromises } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "../src/views/Home.vue";
import Utils from "../src/config/utils.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/scheduleServices.js", () => ({
  default: {
    dashboard: vi.fn().mockResolvedValue({
      data: {
        role: "maintenance",
        openMaintenanceRequests: [
          {
            id: 9,
            title: "Brake warning light",
            urgency: "high",
            status: "open",
            vehicleName: "Van 3",
            vehicleId: 8,
          },
        ],
      },
    }),
  },
}));

describe("Feature 7 — Maintenance home", () => {
  beforeEach(() => {
    Utils.setStore("user", {
      userId: 3,
      firstName: "Morgan",
      lastName: "Mechanic",
      email: "maintenance@oc.edu",
      role: "maintenance",
      token: "token",
    });
  });

  it("Maintenance home shows open queue", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", name: "home", component: Home },
        {
          path: "/maintenance-requests",
          name: "maintenance-requests",
          component: { template: "<div />" },
        },
        {
          path: "/maintenance-requests/:id",
          name: "maintenance-request-detail",
          component: { template: "<div />" },
        },
      ],
    });
    await router.push("/");
    await router.isReady();

    const { wrapper } = await mountWithPlugins(Home, { router });
    await flushPromises();
    expect(wrapper.text()).toContain("Open maintenance requests");
    expect(wrapper.text()).toContain("Brake warning light");
    expect(wrapper.text()).toContain("Van 3");
  });
});

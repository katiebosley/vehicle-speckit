/**
 * Feature 4 — Making and Tracking Requests
 * Spec: features/feature-4-making-and-tracking-requests.md
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";

vi.mock("../src/services/requestServices.js", () => ({
  default: { list: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn(), cancel: vi.fn() },
}));

import requestServices from "../src/services/requestServices.js";
import MyRequests from "../src/views/MyRequests.vue";
import { mountWithPlugins } from "./testUtils.js";

async function mountList() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/my-requests", name: "my-requests", component: MyRequests },
      { path: "/my-requests/new", name: "request-new", component: { template: "<div />" } },
      { path: "/my-requests/:id", name: "request-detail", component: { template: "<div />" } },
    ],
  });
  await router.push("/my-requests");
  await router.isReady();
  const { wrapper } = await mountWithPlugins(MyRequests, { router });
  await flushPromises();
  return { wrapper, router };
}

describe("Feature 4 — Making and Tracking Requests", () => {
  beforeEach(() => {
    requestServices.list.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("US-4.3 — List my requests", () => {
    it("Empty my requests list", async () => {
      const { wrapper } = await mountList();

      expect(wrapper.find("h1").text()).toBe("My Requests");
      expect(wrapper.text()).toContain("No requests yet. Create your first request.");
      expect(requestServices.list).toHaveBeenCalledTimes(1);
    });

    it("shows schedule window and strips status suffix from purpose", async () => {
      requestServices.list.mockResolvedValue({
        data: [
          {
            id: 7,
            purpose: "Band trip — approved",
            areaName: "Athletics",
            departureAt: "2026-12-02T15:00:00.000Z",
            returnAt: "2026-12-02T21:00:00.000Z",
            status: "approved",
          },
        ],
      });

      const { wrapper } = await mountList();
      const text = wrapper.text();

      expect(text).toContain("Band trip");
      expect(text).not.toMatch(/Band trip\s*[—–-]\s*approved/i);
      expect(wrapper.findAll("[data-test='request-row']").length).toBeGreaterThan(0);
      expect(wrapper.find(".oc-schedule-time").exists()).toBe(true);
      expect(wrapper.find(".oc-schedule-time").text()).toMatch(/–/);
      expect(wrapper.find(".oc-status").text().toLowerCase()).toBe("approved");
    });

    it("Retry reloads after list error", async () => {
      requestServices.list
        .mockRejectedValueOnce({ response: { data: { message: "Could not load requests." } } })
        .mockResolvedValueOnce({ data: [] });

      const { wrapper } = await mountList();
      expect(wrapper.find("[data-test='requests-error']").text()).toContain("Could not load requests.");

      await wrapper.find("[data-test='requests-retry']").trigger("click");
      await flushPromises();

      expect(requestServices.list).toHaveBeenCalledTimes(2);
      expect(wrapper.text()).toContain("No requests yet. Create your first request.");
    });
  });
});

/**
 * Feature 8 — Calendar Month Grid
 * Spec: features/feature-8-calendar-grid.md
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Calendar from "../src/views/Calendar.vue";
import scheduleServices from "../src/services/scheduleServices.js";
import areaServices from "../src/services/areaServices.js";
import vehicleServices from "../src/services/vehicleServices.js";
import Utils from "../src/config/utils.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/scheduleServices.js", () => ({
  default: { calendar: vi.fn(), checkout: vi.fn(), checkin: vi.fn() },
}));

vi.mock("../src/services/areaServices.js", () => ({
  default: { mine: vi.fn(), list: vi.fn() },
}));

vi.mock("../src/services/vehicleServices.js", () => ({
  default: { list: vi.fn() },
}));

const athletics = {
  assignmentId: 1,
  requestId: 10,
  vehicleId: 5,
  vehicleName: "Van 2",
  licensePlate: "ABC-123",
  driverId: 7,
  driverFirstName: "Alex",
  driverLastName: "Nguyen",
  purpose: "Field trip",
  departureAt: "2026-12-01T09:00:00.000Z",
  returnAt: "2026-12-02T15:00:00.000Z",
  areaId: 2,
};
const maintenance = {
  assignmentId: 2,
  requestId: 11,
  vehicleId: 8,
  vehicleName: "Bus 1",
  licensePlate: "BUS-1",
  driverId: 9,
  driverFirstName: "Sam",
  driverLastName: "Lee",
  purpose: "Supply run",
  departureAt: "2026-12-05T09:00:00.000Z",
  returnAt: "2026-12-05T15:00:00.000Z",
  areaId: 3,
};

describe("Feature 8 — Calendar Month Grid", () => {
  let wrapper;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-15T12:00:00"));
    Utils.setStore("user", { userId: 1, firstName: "Ada", lastName: "Admin", role: "admin", token: "t" });
    areaServices.mine.mockResolvedValue({
      data: [
        { id: 2, name: "Athletics" },
        { id: 3, name: "Maintenance" },
      ],
    });
    vehicleServices.list.mockResolvedValue({
      data: [
        { id: 5, displayName: "Van 2", areaId: 2 },
        { id: 8, displayName: "Bus 1", areaId: 3 },
      ],
    });
    scheduleServices.calendar.mockImplementation(async (params) => {
      if (Number(params.areaId) === 2 && Number(params.vehicleId) === 5) {
        return { data: [athletics] };
      }
      return { data: [athletics, maintenance] };
    });
  });

  afterEach(() => {
    wrapper?.unmount();
    vi.clearAllMocks();
    vi.useRealTimers();
    localStorage.clear();
  });

  describe("US-8.1 — Month grid", () => {
    it("Multi-day assignment appears on each overlapped day", async () => {
      ({ wrapper } = await mountWithPlugins(Calendar, { attachTo: document.body }));
      await flushPromises();

      expect(wrapper.find("[data-test='calendar-grid']").exists()).toBe(true);
      expect(wrapper.findAll("[data-test='chip-1']").length).toBeGreaterThanOrEqual(2);
      expect(wrapper.text()).toContain("Van 2");
    });
  });

  describe("US-8.2 — Change months", () => {
    it("Next advances the month and refetches", async () => {
      ({ wrapper } = await mountWithPlugins(Calendar, { attachTo: document.body }));
      await flushPromises();

      expect(wrapper.find("[data-test='month-label']").text()).toContain("December");
      const callsBefore = scheduleServices.calendar.mock.calls.length;

      await wrapper.find("[data-test='calendar-next']").trigger("click");
      await flushPromises();

      expect(wrapper.find("[data-test='month-label']").text()).toContain("January");
      expect(scheduleServices.calendar.mock.calls.length).toBeGreaterThan(callsBefore);
      const lastCall = scheduleServices.calendar.mock.calls.at(-1)[0];
      expect(lastCall.view).toBe("month");
      expect(lastCall.start).toBeTruthy();
      expect(lastCall.end).toBeTruthy();
      expect(new Date(lastCall.start).getTime()).toBeLessThan(new Date(lastCall.end).getTime());
    });
  });

  describe("US-8.3 — Read-only detail", () => {
    it("Chip opens read-only dialog", async () => {
      ({ wrapper } = await mountWithPlugins(Calendar, { attachTo: document.body }));
      await flushPromises();

      await wrapper.find("[data-test='chip-1']").trigger("click");
      await flushPromises();

      // Vuetify dialogs teleport to document.body
      const dialog = document.querySelector("[data-test='reservation-dialog']");
      expect(dialog).toBeTruthy();
      expect(dialog.textContent).toContain("Van 2");
      expect(dialog.textContent).toContain("Alex Nguyen");
      expect(dialog.textContent).toContain("Field trip");
      expect(dialog.textContent).not.toMatch(/Check out|Check in|Check Out|Check In/i);
    });
  });

  describe("US-8.4 — Filters", () => {
    it("Admin filters calendar by area and vehicle", async () => {
      ({ wrapper } = await mountWithPlugins(Calendar, { attachTo: document.body }));
      await flushPromises();

      expect(wrapper.text()).toContain("Van 2");
      expect(wrapper.text()).toContain("Bus 1");

      const selects = wrapper.findAllComponents({ name: "VSelect" });
      await selects[0].setValue(2);
      await flushPromises();
      await selects[1].setValue(5);
      await flushPromises();

      expect(scheduleServices.calendar).toHaveBeenCalledWith(
        expect.objectContaining({ areaId: 2, vehicleId: 5, view: "month" })
      );
      expect(wrapper.text()).toContain("Van 2");
      expect(wrapper.text()).not.toContain("Bus 1");
    });
  });
});

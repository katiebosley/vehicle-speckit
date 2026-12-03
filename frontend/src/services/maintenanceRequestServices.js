import apiClient from "./services.js";

const maintenanceRequestServices = {
  vehicleOptions() {
    return apiClient.get("maintenance-vehicle-options");
  },

  list(params = {}) {
    return apiClient.get("maintenance-requests", { params });
  },

  get(id) {
    return apiClient.get(`maintenance-requests/${id}`);
  },

  create(body) {
    return apiClient.post("maintenance-requests", body);
  },

  start(id) {
    return apiClient.put(`maintenance-requests/${id}/start`);
  },

  resolve(id, body = {}) {
    return apiClient.put(`maintenance-requests/${id}/resolve`, body);
  },
};

export default maintenanceRequestServices;

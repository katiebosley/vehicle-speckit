import apiClient from "./services.js";

export default {
  loginUser(credential) {
    return apiClient.post("login", { credential });
  },
  demoLogin(role) {
    return apiClient.post("login/demo", { role });
  },
  logoutUser() {
    return apiClient.post("logout");
  },
};

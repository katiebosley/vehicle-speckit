import { createRouter, createWebHistory } from "vue-router";
import Utils from "./config/utils.js";
import Home from "./views/Home.vue";
import Login from "./views/Login.vue";
import Users from "./views/Users.vue";
import Profile from "./views/Profile.vue";
import VehicleTypes from "./views/VehicleTypes.vue";
import Fleet from "./views/Fleet.vue";
import Areas from "./views/Areas.vue";
import MyAreas from "./views/MyAreas.vue";
import MyRequests from "./views/MyRequests.vue";
import RequestNew from "./views/RequestNew.vue";
import RequestDetail from "./views/RequestDetail.vue";
import RequestEdit from "./views/RequestEdit.vue";
import ReviewQueue from "./views/ReviewQueue.vue";
import Calendar from "./views/Calendar.vue";
import Availability from "./views/Availability.vue";
import MaintenanceRequests from "./views/MaintenanceRequests.vue";
import MaintenanceRequestNew from "./views/MaintenanceRequestNew.vue";
import MaintenanceRequestDetail from "./views/MaintenanceRequestDetail.vue";

export const routes = [
  {
    path: "/login",
    name: "login",
    component: Login,
  },
  {
    path: "/",
    name: "home",
    component: Home,
  },
  {
    path: "/users",
    name: "users",
    component: Users,
    meta: { roles: ["admin"] },
  },
  {
    path: "/profile",
    name: "profile",
    component: Profile,
  },
  {
    path: "/areas",
    name: "areas",
    component: Areas,
    meta: { roles: ["admin"] },
  },
  {
    path: "/my-areas",
    name: "my-areas",
    component: MyAreas,
    meta: { roles: ["area_admin"] },
  },
  {
    path: "/vehicle-types",
    name: "vehicle-types",
    component: VehicleTypes,
    meta: { roles: ["admin"] },
  },
  {
    path: "/fleet",
    name: "fleet",
    component: Fleet,
    meta: { roles: ["admin", "area_admin"] },
  },
  {
    path: "/my-requests",
    name: "my-requests",
    component: MyRequests,
    meta: { roles: ["requestor"] },
  },
  {
    path: "/my-requests/new",
    name: "request-new",
    component: RequestNew,
    meta: { roles: ["requestor"] },
  },
  {
    path: "/my-requests/:id",
    name: "request-detail",
    component: RequestDetail,
    props: true,
    meta: { roles: ["requestor"] },
  },
  {
    path: "/my-requests/:id/edit",
    name: "request-edit",
    component: RequestEdit,
    props: true,
    meta: { roles: ["requestor"] },
  },
  {
    path: "/review",
    name: "review",
    component: ReviewQueue,
    meta: { roles: ["admin", "area_admin"] },
  },
  {
    path: "/calendar",
    name: "calendar",
    component: Calendar,
    meta: { roles: ["admin", "area_admin"] },
  },
  {
    path: "/availability",
    name: "availability",
    component: Availability,
  },
  {
    path: "/maintenance-requests",
    name: "maintenance-requests",
    component: MaintenanceRequests,
    meta: { roles: ["admin", "area_admin", "requestor", "maintenance"] },
  },
  {
    path: "/maintenance-requests/new",
    name: "maintenance-request-new",
    component: MaintenanceRequestNew,
    meta: { roles: ["admin", "area_admin", "requestor"] },
  },
  {
    path: "/maintenance-requests/:id",
    name: "maintenance-request-detail",
    component: MaintenanceRequestDetail,
    props: true,
    meta: { roles: ["admin", "area_admin", "requestor", "maintenance"] },
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: { name: "home" },
  },
];

export function authGuard(to) {
  const user = Utils.getStore("user");

  if (!user?.token) {
    return to.name === "login" ? true : { name: "login" };
  }

  if (to.name === "login") {
    return { name: "home" };
  }

  if (to.meta.roles && !to.meta.roles.includes(user.role)) {
    return { name: "home" };
  }

  return true;
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(authGuard);

export default router;

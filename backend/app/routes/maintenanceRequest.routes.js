import { Router } from "express";
import { authenticate, requireRole } from "../authorization/authorization.js";
import controller from "../controllers/maintenanceRequest.controller.js";

const router = Router();

const creators = [authenticate, requireRole("admin", "area_admin", "requestor")];
const viewers = [authenticate, requireRole("admin", "area_admin", "requestor", "maintenance")];
const shop = [authenticate, requireRole("admin", "maintenance")];

router.get("/maintenance-vehicle-options", creators, controller.vehicleOptions);
router.post("/maintenance-requests", creators, controller.create);
router.get("/maintenance-requests", viewers, controller.findAll);
router.get("/maintenance-requests/:maintenanceRequestId", viewers, controller.findOne);
router.put("/maintenance-requests/:maintenanceRequestId/start", shop, controller.start);
router.put("/maintenance-requests/:maintenanceRequestId/resolve", shop, controller.resolve);

export default router;

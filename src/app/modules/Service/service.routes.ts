import express from "express";
import validateRequest from "../../middlewares/validateRequest";
import { ServiceValidation } from "./service.validation";
import { ServiceController } from "./service.controller";
import auth from "../../middlewares/auth";
import { UserRole } from "@prisma/client";

const router = express.Router();

router.post(
  "/create",
  validateRequest(ServiceValidation.createServiceValidationSchema),
  ServiceController.createService
);

router.patch(
  "/update/:id",
  validateRequest(ServiceValidation.updateServiceValidationSchema),
  ServiceController.updateService
);
router.get("/",  auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER), ServiceController.getAllServices);
router.get("/dropdown",   auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN), ServiceController.getAllFromDBForDropDown);
router.get("/:id", ServiceController.getServiceById);
router.delete("/:id", ServiceController.removeServiceById);
router.patch(
  "/status-update/:id",
  validateRequest(ServiceValidation.serviceStatusUpdateValidationSchema),
  ServiceController.statusUpdateForService
);
export const serviceRoutes = router;

import express from "express";
import validateRequest from "../../middlewares/validateRequest";
import { VehicleValidation } from "./vehicle.validation";
import { vehicleController } from "./vehicle.controller";
import { UserRole } from "@prisma/client";
import auth from "../../middlewares/auth";

const router = express.Router();

router.post(
  "/create",
  validateRequest(VehicleValidation.createVehicleValidationSchema),
  vehicleController.createVehicle
);

router.patch(
  "/update/:id",
  validateRequest(VehicleValidation.updateVehicleValidationSchema),
  vehicleController.updateVehicle
);

router.get("/",  auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER), vehicleController.getAllVehicles);
router.get("/dropdown",   auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN), vehicleController.getAllFromDBForDropDown);
router.get("/:id", vehicleController.getVehicleById);
router.delete("/:id", vehicleController.removeVehicleById);
router.patch(
  "/status-update/:id",
  validateRequest(VehicleValidation.vehicleStatusUpdateValidationSchema),
  vehicleController.statusUpdateForVehicle
);

export const vehicleRoutes = router;

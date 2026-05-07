import express from "express";
import validateRequest from "../../middlewares/validateRequest";
import { SupplierValidation } from "./supplier.validation";
import { SupplierController } from "./supplier.controller";
import { UserRole } from "@prisma/client";
import auth from "../../middlewares/auth";

const router = express.Router();

router.post(
  "/create",
  validateRequest(SupplierValidation.createSupplierSchema),
  SupplierController.createSupplier
);

router.patch(
  "/update/:id",
  validateRequest(SupplierValidation.updateSupplierSchema),
  SupplierController.updateSupplier
);
router.get(
  "/",
  auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER),
  SupplierController.getAllSupplier
);
router.get(
  "/dropdown",
  auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
  SupplierController.getAllFromDBForDropDown
);
router.get("/:id", SupplierController.getSupplierById);
router.delete("/:id", SupplierController.removeSupplierById);
// router.patch(
//   "/status/:id",
//   validateRequest(SupplierValidation.supplierStatusUpdateSchema),
//   SupplierController.statusUpdateForSupplier
// );

export const SupplierRoutes = router;

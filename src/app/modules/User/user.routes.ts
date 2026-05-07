import express from "express";
import validateRequest from "../../middlewares/validateRequest";
import { userValidationSchemas } from "./user.validation";
import { UserController } from "./user.controller";
import auth from "../../middlewares/auth";
import { UserRole } from "@prisma/client";

const router = express.Router();

router.post(
  "/create",
  auth(UserRole.COMPANY_ADMIN),
  validateRequest(userValidationSchemas.createUserAsCompanyAdmin),
  UserController.createUser
);

router.get(
  "/:id",
  // auth(UserRole.SUPER_ADMIN),
  UserController.getSingleUser
);

router.get(
  "/",
  // auth(UserRole.SUPER_ADMIN),
  UserController.getAllUsers
);

router.put(
  "/status-update/:id",
    auth(UserRole.COMPANY_ADMIN),
  validateRequest(userValidationSchemas.updateStatusValidationSchema),
  UserController.updateUserStatus
);

router.get(
    "/get-all-technicians/:id",
    auth(UserRole.MANAGER, UserRole.COMPANY_ADMIN),
    UserController.getAllTechnicians
);

router.get(
    "/get-all-technicians-dropdown/:id",
    auth(UserRole.MANAGER, UserRole.COMPANY_ADMIN),
    UserController.getAllTechniciansDropDown
);


export const UserRoutes = router;

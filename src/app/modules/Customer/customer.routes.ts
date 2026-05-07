import express from "express";
import validateRequest from "../../middlewares/validateRequest";
import {CustomerValidation} from "./customer.validation";
import {CustomerController} from "./customer.controller";
import auth from "../../middlewares/auth";
import {UserRole} from "@prisma/client";

const router = express.Router();

router.post(
    "/create",
    validateRequest(CustomerValidation.createCustomer),
    CustomerController.createCustomer
);

router.put(
    "/update/:id",
    validateRequest(CustomerValidation.updateCustomer),
    CustomerController.updateCustomer
);


router.get("/", auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER), CustomerController.getAllCustomers);
router.get("/dropdown", auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN), CustomerController.getAllFromDBForDropDown);

router.get("/:id", CustomerController.getCustomerById);
router.get(
    "/get-all-customers-by-company/:id",
    CustomerController.getAllCustomersByCompanyId
);
router.patch(
    "/status-update/:id",
    validateRequest(CustomerValidation.statusUpdate),
    CustomerController.statusUpdate
);
router.delete("/soft-delete/:id", CustomerController.softDeleteCustomer);
router.delete("/:id", CustomerController.removeCustomerById);

export const CustomerRoutes = router;

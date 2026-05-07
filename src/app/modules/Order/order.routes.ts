import express from "express";
import validateRequest from "../../middlewares/validateRequest";
import { OrderValidation } from "./order.validation";
import { OrderController } from "./order.controller";
import multer from "multer";
import { createStorage } from "../../../helpars/fileUploader";
import auth from "../../middlewares/auth";
import { UserRole } from "@prisma/client";

const upload = multer({ storage: createStorage("order") });
const fileUpload = upload.array("damageImages", 5);

const router = express.Router();

router.post(
    "/create",
    fileUpload,
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
    OrderController.createOrder
);

router.patch(
    "/update/:id",
//   validateRequest(OrderValidation.updateOrderValidationSchema),
    fileUpload,
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
    OrderController.updateOrder
);

router.get(
  "/get-all-jobs-for-calender",
  auth(),
  OrderController.getAllJobsForCalendar
);

router.get("/:id", OrderController.getOrderById);
router.get("/",   auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER), OrderController.getAllOrder);
router.get("/customer/:customerId", OrderController.getAllOrdersByCustomerId);
router.get("/vehicle/:vehicleId", OrderController.getAllOrdersByVehicleId);

router.delete("/:id", OrderController.removeOrderById);
router.patch(
  "/status-update/:id",
  validateRequest(OrderValidation.orderStatusUpdateValidationSchema),
  auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
  OrderController.orderStatusUpdate
);

router.post(
  "/warranty-claim/:orderId",
  auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
  OrderController.warrantyClaim
);

export const orderRoutes = router;

import express from "express";
import validateRequest from "../../middlewares/validateRequest";
import { ClientController } from "./client.controller";
import { clientValidationSchemas } from "./client.validation";

const router = express.Router();

router.post(
  "/signup",
  validateRequest(clientValidationSchemas.createClient),
  ClientController.signupClient
);


export const ClientRoutes = router;

import express from "express";
import { MessageController } from "./message.controller";
import validateRequest from "../../middlewares/validateRequest";
import { messageValidationSchemas } from "./message.validation";
import auth from "../../middlewares/auth";
import { UserRole } from "@prisma/client";

const router = express.Router();

router.post(
  "/send",
  validateRequest(messageValidationSchemas.create),
  MessageController.sendMessage
);



router.get("/", 
    // auth(UserRole.SUPER_ADMIN),
     MessageController.getAllMessages);

router.get(
  "/:id",
//   auth(UserRole.SUPER_ADMIN),
  MessageController.getMessageById
);



router.delete(
    "/remove/:id",
    // auth(UserRole.SUPER_ADMIN),
    MessageController.removeMessageById
)

router.put(
  "/status-update/:id",
//   auth(UserRole.SUPER_ADMIN),
  validateRequest(messageValidationSchemas.statusUpdate),
  MessageController.statusUpdateForMessage
);

router.put(
  "/reply/:id",
    // auth(UserRole.SUPER_ADMIN),
    validateRequest(messageValidationSchemas.reply),
    MessageController.replyToMessage
);
 

export const MessageRoutes = router;

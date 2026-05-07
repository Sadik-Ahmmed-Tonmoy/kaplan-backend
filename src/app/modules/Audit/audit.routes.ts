import express from 'express';
import { AuditController } from './audit.controller';


const router = express.Router();

router.get(
  "/",
  // auth(UserRole.SUPER_ADMIN),

  AuditController.getAllAudit
);

router.delete(
  "/:id",
  // auth(UserRole.SUPER_ADMIN),
  AuditController.deleteAudit
);

export const AuditRoutes = router;

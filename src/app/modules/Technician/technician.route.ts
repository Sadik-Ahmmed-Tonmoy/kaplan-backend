import express from "express";
import auth from "../../middlewares/auth";
import {UserRole} from "@prisma/client";
import {technicianController} from "./technician.controller";


const router = express.Router();


router.get(
    "/get-technician-name", auth(UserRole.TECHNICIAN),
    technicianController.getTechnician
);

router.get(
    "/get-technician-job-status", auth(UserRole.TECHNICIAN),
    technicianController.getTechnicianJobStatus
);

router.get(
    "/get-technician-sick-casual-leave-count", auth(UserRole.TECHNICIAN),
    technicianController.getTechnicianSickAndCasualLeaveCount
);

router.get(
    "/get-technician-today-job", auth(UserRole.TECHNICIAN),
    technicianController.getTodayJobs
);

router.get(
    "/get-job-details/:id", auth(UserRole.TECHNICIAN),
    technicianController.getJobDetailsById
);

router.get(
    "/get-warranty-claim-notes/:orderId", auth(UserRole.TECHNICIAN),
    technicianController.getWarrantyClaimNotes
);

router.get(
    "/get-calender-summary", auth(UserRole.TECHNICIAN),
    technicianController.getCalendarSummary
);

router.get(
    "/get-day-summary", auth(UserRole.TECHNICIAN),
    technicianController.getFlatCalendarDaySummary
);

router.get(
    "/get-per-day-j-n-m", auth(UserRole.TECHNICIAN),
    technicianController.getPerDayJobNotesAndMeetings
);


router.get(
    "/get-notification", auth(UserRole.TECHNICIAN),
    technicianController.getNotification
);

router.get(
    "/get-technician-profile/:technicianId", auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
    technicianController.GetTechnicianProfile
);

router.get(
    "/get-technician-profile-calender/:technicianId", auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
    technicianController.getTechnicianProfileCalendarSummary
);

router.patch(
    "/changed-technician-status/:id", auth(UserRole.MANAGER, UserRole.COMPANY_ADMIN),
    technicianController.changeTechnicianStatus
);

export const TechnicianRoutes = router;

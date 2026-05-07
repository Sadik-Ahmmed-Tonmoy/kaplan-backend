import express from "express";
import auth from "../../middlewares/auth";
import {UserRole} from "@prisma/client";
import {meetingController} from "./meeting.controller";

const router = express.Router();
router.post(
    '/create-meeting',
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    meetingController.createMeeting
);

router.get(
    '/get-meetings',
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    meetingController.getMeetings
);

router.get(
    '/get-single-meeting/:id',
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
    meetingController.getSingleMeeting
);

router.patch(
    '/update-meetings/:id',
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
    meetingController.updateMeetings
);

router.delete(
    '/delete-meetings/:id',
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    meetingController.deleteMeeting
);

export const MeetingRoutes = router;

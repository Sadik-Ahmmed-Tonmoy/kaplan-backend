import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import {Request, Response} from "express";
import {technicianService} from "./technician.service";
import httpStatus from "http-status";
import {TechnicianStatus} from "@prisma/client";


const getTechnician = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user.id;
    const result = await technicianService.getTechnician(userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: 'Technician details retrieved successfully',
        data: result,
    });

});

const getTechnicianJobStatus = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user.id;
    const result = await technicianService.getTechnicianJobStatus(userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: 'Technician job status retrieved successfully',
        data: result,
    });
});

const changeTechnicianStatus = catchAsync(async (req: Request, res: Response) => {
    const techId = req.params.id;
    const technicianStatus = req.body.technicianStatus;
    const result = await technicianService.changeTechnicianStatus(techId, technicianStatus);
    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: 'Technician status changed successfully',
        data: result,
    });
});

const getTechnicianSickAndCasualLeaveCount = catchAsync(async (req: Request, res: Response) => {
    const techId = req.user.id;
    const result = await technicianService.getTechnicianSickAndCasualLeaveCount(techId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: 'Technician sick and casual leave count fetched successfully',
        data: result,
    });
});

const getTodayJobs = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user.id;

    const filters = {
        page: Number(req.query.page),
        limit: Number(req.query.limit),
    };

    const result = await technicianService.getTodayJobs(userId, filters);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Today's jobs fetched successfully",
        data: result,
    });
});


const getJobDetailsById = catchAsync(async (req: Request, res: Response) => {
    const jobId = req.params.id;

    const result = await technicianService.getJobDetailsById(jobId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Job details fetched successfully",
        data: result,
    });
});

const getWarrantyClaimNotes = catchAsync(async (req: Request, res: Response) => {
    const orderId = req.params.orderId;

    const filters = {
        page: Number(req.query.page),
        limit: Number(req.query.limit),
    };

    const result = await technicianService.getWarrantyClaimNotes(orderId, filters);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "All warranty claim notes fetched successfully",
        data: result,
    });
});

const getCalendarSummary = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user.id;

    const month = req.query.month as string;
    const search = req.query.search as string | undefined;
    const type = req.query.type as string | undefined;

    const result = await technicianService.getCalendarSummary(month, userId, search, type);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Get calendar summary successfully",
        data: result,
    });
});

const getFlatCalendarDaySummary = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user.id;

    const dateStr = req.query.dateStr as string;
    const search = req.query.search as string | undefined;

    const result = await technicianService.getFlatCalendarDaySummary(dateStr, userId, search);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Get day summary successfully",
        data: result,
    });
});

const getPerDayJobNotesAndMeetings = catchAsync(async (req: Request, res: Response) => {

    const userId = req.user.id;
    const notes = req.body.notes;
    const meetings = req.body.meetings;
    const jobs = req.body.jobs;

    const result = await technicianService.getPerDayJobNotesAndMeetings(userId, notes, meetings, jobs);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Get per day job notes and meetings successfully",
        data: result,
    });
});

const getNotification = catchAsync(async (req: Request, res: Response) => {

    const userId = req.user.id;

    const filters = {
        page: Number(req.query.page),
        limit: Number(req.query.limit),
    };

    const result = await technicianService.getNotification(userId, filters);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Get notification successfully",
        data: result,
    });
});

const GetTechnicianProfile = catchAsync(async (req: Request, res: Response) => {

    const technicianId = req.params.technicianId

    const result = await technicianService.GetTechnicianProfile(technicianId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Technician profile fetched successfully",
        data: result,
    });
});

const getTechnicianProfileCalendarSummary = catchAsync(async (req: Request, res: Response) => {

    const month = req.query.month as string;

    const technicianId = req.params.technicianId

    const result = await technicianService.getTechnicianProfileCalendarSummary(month, technicianId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Technician profile calendar summary fetched successfully",
        data: result,
    });
});

export const technicianController = {
    getTechnician,
    getTechnicianJobStatus,
    changeTechnicianStatus,
    getTechnicianSickAndCasualLeaveCount,
    getTodayJobs,
    getJobDetailsById,
    getWarrantyClaimNotes,
    getCalendarSummary,
    getFlatCalendarDaySummary,
    getPerDayJobNotesAndMeetings,
    getNotification,
    GetTechnicianProfile,
    getTechnicianProfileCalendarSummary
}
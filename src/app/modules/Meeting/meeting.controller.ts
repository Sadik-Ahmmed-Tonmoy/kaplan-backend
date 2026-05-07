import catchAsync from "../../../shared/catchAsync";
import {Request, Response} from "express";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";
import {meetingService} from "./meeting.service";

const createMeeting = catchAsync(async (req: Request, res: Response) => {

    const userId = req.user.id;

    const result = await meetingService.createMeeting(userId, req.body);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Meeting created successfully",
        data: result,
    });
});

const getMeetings = catchAsync(async (req: Request, res: Response) => {

    const userId = req.user.id;

    const filters = {
        searchTerm: req.query.searchTerm as string || undefined,
        technicianId: req.query.technicianId as string || undefined,
        page: Number(req.query.page),
        limit: Number(req.query.limit),
        dateFilter: req.query.dateFilter as "week" | "month" | "year" || undefined,
        month: Number(req.query.month) as number || undefined,
        year: Number(req.query.year) as number || undefined
    };

    const result = await meetingService.getMeetings(userId, filters);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Meetings fetched successfully",
        data: result,
    });
});

const updateMeetings = catchAsync(async (req: Request, res: Response) => {

    const meetingId = req.params.id;

    const result = await meetingService.updateMeetings(meetingId, req.body);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Meeting updated successfully",
        data: result,
    });
});

const deleteMeeting = catchAsync(async (req: Request, res: Response) => {

    const meetingId = req.params.id;

    const result = await meetingService.deleteMeeting(meetingId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Meeting deleted successfully",
        data: result,
    });
});


const getSingleMeeting = catchAsync(async (req: Request, res: Response) => {

    const meetingId = req.params.id;

    const result = await meetingService.getSingleMeeting(meetingId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Meeting fetched successfully",
        data: result,
    });
});

export const meetingController = {
    createMeeting,
    getMeetings,
    updateMeetings,
    deleteMeeting,
    getSingleMeeting
}
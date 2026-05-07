import catchAsync from "../../../shared/catchAsync";
import {Request, Response} from "express";
import {CompanyService} from "../Company/company.services";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";
import {noteService} from "./note.service";


const createNote = catchAsync(async (req: Request, res: Response) => {

    const userId = req.user.id;

    const result = await noteService.createNote(userId, req.body);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Note created successfully",
        data: result,
    });
});

const getAllNotes = catchAsync(async (req: Request, res: Response) => {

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

    const result = await noteService.getAllNotes(userId, filters);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Notes fetched successfully",
        data: result,
    });
});

const updateNote = catchAsync(async (req: Request, res: Response) => {

    const noteId = req.params.id;

    const result = await noteService.updateNote(noteId, req.body);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Note updated successfully",
        data: result,
    });
});

const deleteNote = catchAsync(async (req: Request, res: Response) => {

    const noteId = req.params.id;

    const result = await noteService.deleteNote(noteId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Note deleted successfully",
        data: result,
    });
});


const getSingleNote = catchAsync(async (req: Request, res: Response) => {

    const noteId = req.params.id;

    const result = await noteService.getSingleNote(noteId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Note fetched successfully",
        data: result,
    });
});

export const noteController = {
    createNote,
    getAllNotes,
    updateNote,
    deleteNote,
    getSingleNote
}
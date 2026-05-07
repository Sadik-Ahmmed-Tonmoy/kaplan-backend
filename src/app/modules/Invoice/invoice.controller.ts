import {Request, Response} from "express";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";
import {invoiceService} from "./invoice.service";
import config from "../../../config";
import {myProgressPhotoValidation} from "./invoice.validation";
import {noteService} from "../Note/note.service";


const createInvoice = catchAsync(async (req: Request, res: Response) => {

    const userId = req.user.id
    const file: any = req.file;

    let fileUrl: any;
    if (file) {

        // profileImgUrl = await fileUploadToS3(
        //     "profilePhoto",
        //     "Profile",
        //     file.originalname,
        //     file.mimetype,
        //     file.path
        // );

        fileUrl = `${config.backend_image_url}/invoiceFile/${file.filename}`;
    }

    const data = req.body.data && JSON.parse(req.body.data)

    const newData = {
        ...data,
        fileUrl: fileUrl,
    }


    const validationResult = myProgressPhotoValidation.myInvoiceSchema.safeParse(newData);

    if (!validationResult.success) {
        return res.status(httpStatus.BAD_REQUEST).json({
            success: false,
            message: "Validation Error",
            errors: validationResult.error.errors,
        });
    }


    const result = await invoiceService.createInvoice(userId, newData);
    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: "Invoice created successfully",
        data: result,
    });
});


const getAllInvoice = catchAsync(async (req: Request, res: Response) => {

    const userId = req.user.id;

    const filters = {
        searchTerm: req.query.searchTerm as string || undefined,
        page: Number(req.query.page),
        limit: Number(req.query.limit),
        orderBy: req.query.orderBy as "asc" | "desc" || undefined,
    };

    const result = await invoiceService.getAllInvoice(userId, filters);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "All invoice fetched successfully",
        data: result,
    });
});

const updateInvoice = catchAsync(async (req: Request, res: Response) => {

    const userId = req.user.id
    const invoiceId = req.params.id
    const file: any = req.file;

    let fileUrl: any;
    if (file) {

        // profileImgUrl = await fileUploadToS3(
        //     "profilePhoto",
        //     "Profile",
        //     file.originalname,
        //     file.mimetype,
        //     file.path
        // );

        fileUrl = `${config.backend_image_url}/invoiceFile/${file.filename}`;
    }

    const data = req.body.data && JSON.parse(req.body.data)

    const newData = {
        ...data,
        fileUrl: fileUrl,
    }


    const validationResult = myProgressPhotoValidation.updateMyInvoiceSchema.safeParse(newData);

    if (!validationResult.success) {
        return res.status(httpStatus.BAD_REQUEST).json({
            success: false,
            message: "Validation Error",
            errors: validationResult.error.errors,
        });
    }


    const result = await invoiceService.updateInvoice(userId,invoiceId, newData);
    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: "Invoice updated successfully",
        data: result,
    });
});

const deleteInvoice = catchAsync(async (req: Request, res: Response) => {

    const invoiceId = req.params.id

    const result = await invoiceService.deleteInvoice(invoiceId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Invoice deleted successfully",
        data: result,
    });
});

const getInvoiceById = catchAsync(async (req: Request, res: Response) => {

    const invoiceId = req.params.id

    const result = await invoiceService.getInvoiceById(invoiceId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Invoice fetched successfully",
        data: result,
    });
});

export const invoiceController = {
    createInvoice,
    getAllInvoice,
    updateInvoice,
    deleteInvoice,
    getInvoiceById
}
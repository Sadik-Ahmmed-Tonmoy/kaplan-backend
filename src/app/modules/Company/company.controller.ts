import {Request, Response} from "express";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import {CompanyService} from "./company.services";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import config from "../../../config";
import {CompanyValidation} from "./company.validation";
import pick from "../../../shared/pick";
import {companyFilterableFields, companyFilterableFieldsForUsersByCompanyId} from "./company.constant";

const createCompany = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user.id;
    const result = await CompanyService.createCompany(userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Company created successfully",
        data: result,
    });
});

const reverseToClient = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user.id;
    const result = await CompanyService.reverseToClient(userId);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Company reversed to client successfully",
        data: result,
    });
});

const updateCompany = catchAsync(async (req: Request, res: Response) => {
    let logo = "";

    if (req.file) {
        // logo = await fileUploadToS3(
        //     "logo",
        //     "recipe",
        //     req.file.originalname,
        //     req.file.mimetype,
        //     req.file.path
        // );

        logo = `${config.backend_image_url}/company/${req.file.filename}`;
    }
    const parseData = req.body.data && JSON.parse(req.body.data);
    const data = {
        logo,
        ...parseData,
    };

    const validationResult = CompanyValidation.updateCompany.safeParse({
        body: data,
    });

    if (!validationResult.success) {
        return res.status(httpStatus.BAD_REQUEST).json({
            success: false,
            message: "Validation Error",
            errors: validationResult.error.errors,
        });
    }

    const result = await CompanyService.updateCompany(data);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Company updated successfully",
        data: result,
    });
});

const getAllCompany = catchAsync(async (req, res) => {
    const filters = pick(req.query, companyFilterableFields);
    const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
    const result = await CompanyService.getAllFromDB(filters, options);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Companies retrieved successfully",
        meta: result.meta,
        data: result.data,
    });
});

const companyStatusUpdate = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.params;
    const {status} = req.body;
    const updatedCompany = await CompanyService.companyStatusUpdate(id, status);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Company status updated successfully",
        data: updatedCompany,
    });
});

const getCompanyDashboardCards = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.user;

    const date = req.query.date as string || null;

    const updatedCompany = await CompanyService.getCompanyDashboardCards(id, date);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Company dashboard card fetched successfully",
        data: updatedCompany,
    });
});

const getOrderKpiByMonth = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.user;

    const date = req.query.date;

    if (!date || typeof date !== 'string') {
        throw new ApiError(httpStatus.NOT_FOUND, "Date is not provided or invalid")
    }

    const filters = {
        page: Number(req.query.page),
        limit: Number(req.query.limit),
    };

    const updatedCompany = await CompanyService.getOrderKpiByMonth(date, id, filters);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Order KPI by month fetched successfully",
        data: updatedCompany,
    });
});

const getTop10CustomerOrderCounts = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.user;

    const date = req.query.date;


    const updatedCompany = await CompanyService.getTop10CustomerOrderCounts(date as string, id);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Top 10 customer order counts fetched successfully",
        data: updatedCompany,
    });
});

const getTopTechniciansByCompletedJobs = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.user;

    const date = req.query.date;


    const updatedCompany = await CompanyService.getTopTechniciansByCompletedJobs(date as string, id);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Top technicians by completed jobs fetched successfully",
        data: updatedCompany,
    });
});

const getCompanyById = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.params;
    const company = await CompanyService.getCompanyById(id);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Company retrieved successfully123",
        data: company,
    });
});

const getAllUsersByCompanyId = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.params;
   const filters = pick(req.query, companyFilterableFieldsForUsersByCompanyId);
    const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
    const result = await CompanyService.getAllUsersByCompanyId(id, filters, options);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Users retrieved successfully",
        meta: result.meta,
        data: result.data,
    });
});

const getAllPaymentHistoryBasedOnCompanyId = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.params;
    const filters = {
        page: Number(req.query.page),
        limit: Number(req.query.limit),
    };
    const result = await CompanyService.getAllPaymentHistoryBasedOnCompanyId(id, filters);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Payment history retrieved successfully",
        meta: result.meta,
        data: result.data,
    });
});

const deleteEmployee = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.params;

    const result = await CompanyService.deleteEmployee(id);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Employee deleted successfully",
        data: result,
    });
});


export const CompanyController = {
    createCompany,
    reverseToClient,
    updateCompany,
    getAllCompany,
    companyStatusUpdate,
    getCompanyDashboardCards,
    getOrderKpiByMonth,
    getTop10CustomerOrderCounts,
    getTopTechniciansByCompletedJobs,
    getCompanyById,
    getAllUsersByCompanyId,
    getAllPaymentHistoryBasedOnCompanyId,
    deleteEmployee
};

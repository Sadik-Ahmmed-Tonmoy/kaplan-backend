import {Request, Response} from "express";
import catchAsync from "../../../shared/catchAsync";
import {CustomerService} from "./customer.service";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";
import pick from "../../../shared/pick";
import {customerFilterableFields} from "./customer.constant";
import {IPaginationOptions} from "../../interfaces/pagination";

const createCustomer = catchAsync(async (req: Request, res: Response) => {
    const result = await CustomerService.createCustomer(req.body);
    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: "Customer created successfully",
        data: result,
    });
});

const updateCustomer = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.params;
    const result = await CustomerService.updateCustomer(id, req.body);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Customer updated successfully",
        data: result,
    });
});

const getCustomerById = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.params;
    const customer = await CustomerService.getCustomerById(id);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Customer retrieved successfully",
        data: customer,
    });
});

const getAllCustomers = catchAsync(async (req, res) => {
    const userId = req.user.id;
    const filters = pick(req.query, customerFilterableFields);
    const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
    const result = await CustomerService.getAllFromDB(userId, filters, options);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Customers retrieved successfully",
        meta: result.meta,
        data: result.data,
    });
});

const getAllFromDBForDropDown = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user.id;
    const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
    const result = await CustomerService.getAllFromDBForDropDown(userId, options as IPaginationOptions);

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Customers retrieved successfully",
        meta: result.meta,
        data: result.data,
    });
});


const statusUpdate = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.params;
    const {status} = req.body;
    const updatedCustomer = await CustomerService.statusUpdate(id, status);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Customer status updated successfully",
        data: updatedCustomer,
    });
});


const softDeleteCustomer = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.params;
    const customer = await CustomerService.softDeleteCustomer(id);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Customer soft deleted successfully",
        data: customer,
    });
});

const removeCustomerById = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.params;
    const customer = await CustomerService.removeCustomerById(id);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Customer deleted successfully",
        data: customer,
    });
});


const getAllCustomersByCompanyId = catchAsync(
    async (req: Request, res: Response) => {
        const companyId = req.params.id;
        const filters = pick(req.query, customerFilterableFields);
        const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
        const result = await CustomerService.getAllCustomersByCompanyId(
            companyId,
            filters,
            options
        );
        sendResponse(res, {
            statusCode: httpStatus.OK,
            success: true,
            message: "Customers retrieved successfully",
            meta: result.meta,
            data: result.data,
        });
    }
);
export const CustomerController = {
    createCustomer,
    updateCustomer,
    getCustomerById,
    getAllCustomers,
    getAllFromDBForDropDown,
    statusUpdate,
    softDeleteCustomer,
    removeCustomerById,
    getAllCustomersByCompanyId
};

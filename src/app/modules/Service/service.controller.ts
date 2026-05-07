import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import { ServiceService } from "./service.service";
import pick from "../../../shared/pick";
import { serviceFilterableFields } from "./service.constant";
import { IPaginationOptions } from "../../interfaces/pagination";

const createService = catchAsync(async (req, res) => {
  const service = await ServiceService.createService(req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Service created successfully",
    data: service,
  });
});

const updateService = catchAsync(async (req, res) => {
  const { id } = req.params;
  const updatedService = await ServiceService.updateService(id, req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Service updated successfully",
    data: updatedService,
  });
});
const getServiceById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const service = await ServiceService.getServiceById(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Service retrieved successfully",
    data: service,
  });
});
const getAllServices = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const filters = pick(req.query, serviceFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await ServiceService.getAllFromDB(userId, filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Services retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getAllFromDBForDropDown = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await ServiceService.getAllFromDBForDropDown(userId, options as IPaginationOptions);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Services retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const removeServiceById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const service = await ServiceService.removeServiceById(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Service deleted successfully",
    data: service,
  });
});
const statusUpdateForService = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const updatedService = await ServiceService.statusUpdateForService(
    id,
    status
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Service status updated successfully",
    data: updatedService,
  });
});
export const ServiceController = {
  createService,
  updateService,
  getServiceById,
  getAllServices,
  getAllFromDBForDropDown,
  removeServiceById,
  statusUpdateForService,
};

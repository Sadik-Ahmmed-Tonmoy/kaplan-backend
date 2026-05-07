import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import { vehicleService } from "./vehicle.service";
import pick from "../../../shared/pick";
import { vehicleFilterableFields } from "./vehicle.constant";
import { IPaginationOptions } from "../../interfaces/pagination";

const createVehicle = catchAsync(async (req, res) => {
  const vehicle = await vehicleService.createVehicle(req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Vehicle created successfully",
    data: vehicle,
  });
});

const updateVehicle = catchAsync(async (req, res) => {
  const { id } = req.params;
  const updatedVehicle = await vehicleService.updateVehicle(id, req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Vehicle updated successfully",
    data: updatedVehicle,
  });
});

const getVehicleById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const vehicle = await vehicleService.getVehicleById(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Vehicle retrieved successfully",
    data: vehicle,
  });
});

const getAllVehicles = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const filters = pick(req.query, vehicleFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await vehicleService.getAllFromDB(userId, filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Vehicles retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getAllFromDBForDropDown = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await vehicleService.getAllFromDBForDropDown(userId, options as IPaginationOptions);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Vehicles retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const removeVehicleById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const vehicle = await vehicleService.removeVehicleById(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Vehicle deleted successfully",
    data: vehicle,
  });
});

const statusUpdateForVehicle = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const updatedVehicle = await vehicleService.statusUpdateForVehicle(
    id,
    status
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Vehicle status updated successfully",
    data: updatedVehicle,
  });
});

export const vehicleController = {
  createVehicle,
  updateVehicle,
  getVehicleById,
  getAllVehicles,
  getAllFromDBForDropDown,
  removeVehicleById,
  statusUpdateForVehicle,
};

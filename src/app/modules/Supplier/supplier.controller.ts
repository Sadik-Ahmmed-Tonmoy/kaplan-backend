import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import { SupplierService } from "./supplier.service";
import pick from "../../../shared/pick";
import { supplierFilterableFields } from "./supplier.constant";
import { IPaginationOptions } from "../../interfaces/pagination";

const createSupplier = catchAsync(async (req, res) => {
  const supplier = await SupplierService.createSupplier(req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Supplier created successfully",
    data: supplier,
  });
});

const updateSupplier = catchAsync(async (req, res) => {
  const { id } = req.params;
  const updatedSupplier = await SupplierService.updateSupplier(id, req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Supplier updated successfully",
    data: updatedSupplier,
  });
});

const getSupplierById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const supplier = await SupplierService.getSupplierById(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Supplier retrieved successfully",
    data: supplier,
  });
});

const getAllSupplier = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const filters = pick(req.query, supplierFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await SupplierService.getAllFromDB(userId, filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Messages retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getAllFromDBForDropDown = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await SupplierService.getAllFromDBForDropDown(
    userId,
    options as IPaginationOptions
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Suppliers retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const removeSupplierById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const supplier = await SupplierService.deleteSupplier(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Supplier deleted successfully",
    data: supplier,
  });
});

// const statusUpdateForSupplier = catchAsync(async (req, res) => {
//   const { id } = req.params;
//   const { status } = req.body;
//   const updatedSupplier = await SupplierService.statusUpdateForSupplier(id, status);
//   sendResponse(res, {
//     statusCode: httpStatus.OK,
//     success: true,
//     message: "Supplier status updated successfully",
//     data: updatedSupplier,
//   });
// });

export const SupplierController = {
  createSupplier,
  updateSupplier,
  getSupplierById,
  getAllSupplier,
  getAllFromDBForDropDown,
  removeSupplierById,
};

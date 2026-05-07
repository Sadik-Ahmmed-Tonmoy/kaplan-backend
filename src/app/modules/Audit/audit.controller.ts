import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import { AuditService } from "./audit.service";
import pick from "../../../shared/pick";
import { auditFilterableFields } from "./audit.constant";
import { AuthServices } from "../Auth/auth.service";

const createAudit = catchAsync(async (req, res) => {
  const result = await AuditService.createAudit(req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Audit created successfully",
    data: result,
  });
});


const getAllAudit = catchAsync(async (req, res) => {
  const filters = pick(req.query, auditFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await AuditService.getAllFromDB(filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Audits retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const deleteAudit = catchAsync(async (req, res) => {
  const { id } = req.params;
  const deletedAudit = await AuditService.deleteAudit(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Audit deleted successfully",
    data: deletedAudit,
  });
});

export const AuditController = {
  createAudit,
  getAllAudit,
  deleteAudit,
};

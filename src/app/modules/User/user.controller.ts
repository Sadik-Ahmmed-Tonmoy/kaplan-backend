import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import pick from "../../../shared/pick";
import sendResponse from "../../../shared/sendResponse";
import { userFilterableFields } from "./user.constant";
import { UserService } from "./user.service";
import { TechnicianStatus } from "@prisma/client";

const createUser = catchAsync(async (req: Request, res: Response) => {
  const result = await UserService.createUser(req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User created successfully",
    data: {
      id: result.user.id,
      email: result.user.email,
      role: result.user.role,
      provider: result.user.provider,
      status: result.user.status,
      isVerified: result.user.isVerified,
      name: result.profile?.name,
      phone: result.profile?.phone,
      profilePhoto: result.profile?.profilePhoto,
    },
  });
});

const getSingleUser = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await UserService.getSingleUser(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User retrieved successfully",
    data: result,
  });
});

const getAllUsers = catchAsync(async (req, res) => {
  const filters = pick(req.query, userFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await UserService.getAllFromDB(filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Users retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const updateUserStatus = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  const updatedUser = await UserService.updateStatus(id, status);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User status updated successfully",
    data: updatedUser,
  });
});

const getAllTechnicians = catchAsync(async (req: Request, res: Response) => {
  const companyId = req.params.id;

  const filters = pick(req.query, userFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);

  const result = await UserService.getAllTechnicians(
    companyId,
    filters,
    options
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "All technicians fetched successfully",
    data: result,
  });
});

const getAllTechniciansDropDown = catchAsync(
  async (req: Request, res: Response) => {
    const companyId = req.params.id;

    const filters = {
      page: Number(req.query.page),
      limit: Number(req.query.limit),
    };

    const result = await UserService.getAllTechniciansDropDown(
      companyId,
      filters
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "All technicians fetched successfully",
      data: result,
    });
  }
);

export const UserController = {
  createUser,
  getSingleUser,
  getAllUsers,
  updateUserStatus,
  getAllTechnicians,
  getAllTechniciansDropDown,
};

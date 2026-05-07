import { Request, Response } from "express";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";
import { ClientService } from "./client.service";

const signupClient = catchAsync(async (req: Request, res: Response) => {
  const result = await ClientService.signupToDb(req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Verification OTP sent to your email",
    data: {
      email: result.user.email,
      role: result.user.role,
      provider: result.user.provider,
      status: result.user.status,
      isVerified: result.user.isVerified,
      name: result.client.name,
      phone: result.client.phone,
      profilePhoto: result.client.profilePhoto,
      purpose: result.otp.purpose,
    },
  });
});

export const ClientController = {
  signupClient,
};

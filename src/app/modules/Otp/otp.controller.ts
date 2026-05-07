import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import { OTPService } from "./otp.service";

const verifyOTP = catchAsync(async (req: Request, res: Response) => {
  const {
    isValid,
    isVerified,
    accessToken,
    refreshToken,
    resetPasswordToken,
    email,
  } = await OTPService.verifyOTP(req.body);

  if (!isValid) {
    sendResponse(res, {
      statusCode: httpStatus.BAD_REQUEST,
      success: false,
      message: "Invalid OTP or expired",
      data: null,
    });
    return;
  }
  if (isValid && isVerified) {
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: "none",
      secure: true,
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      maxAge: 30 * 24 * 60 * 60 * 1000,
      sameSite: "none",
      secure: true,
    });
  }

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "OTP verified successfully",
    data: isVerified
      ? {
          accessToken,
          refreshToken,
          isVerified,
        }
      : {
          isVerified,
          resetPasswordToken,
          email,
        },
  });
});

const resendOTP = catchAsync(async (req: Request, res: Response) => {
  const result = await OTPService.resendOTP(req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "OTP resent successfully",
    data: result,
  });
});

export const OTPController = {
  verifyOTP,
  resendOTP,
};

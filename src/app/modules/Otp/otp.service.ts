import {
  OTP,
  OTPPurpose,
  PrismaClient,
  User,
  UserStatus,
} from "@prisma/client";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";
import { OTPGeneratePayload, OTPVerifyPayload } from "./otp.interface";
import config from "../../../config";

import { otpEmail } from "../../../emails/otpEmail";
import emailSender from "../../../helpars/emailSender/emailSender";
import { jwtHelpers } from "../../../helpars/jwtHelpers";
import { Secret } from "jsonwebtoken";
import { generateRandomCode } from "../../../helpars/generateCode";

const prisma = new PrismaClient();

const generateOTP = async (
  email: string,
  purpose: OTPPurpose
): Promise<{ id: string }> => {
  // First, find the user by email
  const user = await prisma.user.findUnique({
    where: { email: email },
  });

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  // Delete any existing unused OTPs for this user/purpose
  await prisma.oTP.deleteMany({
    where: {
      expiresAt: { lt: new Date() },
    },
  });

  // Generate new OTP code
  const code = generateRandomCode(6);

  // Set expiration time (10 minutes from now)
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + 10);

  // Create new OTP
  const otp = await prisma.oTP.create({
    data: {
      email: user.email,
      code,
      userId: user.id,
      purpose,
      expiresAt,
    },
  });

  // Here you would typically send the OTP via email
  const html = otpEmail(otp.code, user.email);
  await emailSender("Reset Password", user.email, html);

  return { id: otp.id };
};

const verifyOTP = async (payload: OTPVerifyPayload) => {
  const { email, code, purpose } = payload;
  // First, find the user by email
  const user = await prisma.user.findUnique({
    where: { email: email },
  });

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  // Find the valid OTP for this user
  const otp = await prisma.oTP.findFirst({
    where: {
      userId: user.id,
      code,
      purpose,
      used: false,
      expiresAt: { gt: new Date() },
    },
  });

  if (!otp) {
    return { isValid: false, user };
  }

  // Mark OTP as used
  await prisma.oTP.update({
    where: { id: otp.id },
    data: { used: true },
  });

  if (purpose === OTPPurpose.EMAIL_VERIFICATION) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
      },
    });
    const accessToken = jwtHelpers.generateToken(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      config.jwt.jwt_secret as Secret,
      config.jwt.expires_in as string
    );

    const refreshToken = jwtHelpers.generateToken(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      config.jwt.refresh_token_secret as Secret,
      "90d" as string
    );

    return { isValid: true, isVerified: true, accessToken, refreshToken, user };
  } else {

      const resetPasswordToken = jwtHelpers.generateToken(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      config.jwt.jwt_secret as Secret,
      config.jwt.expires_in as string
    );

    return { isValid: true, isVerified: false, resetPasswordToken, email, user };
  }
};

const resendOTP = async (payload: { email: string; purpose: OTPPurpose }) => {
  // First, find the user by email
  const user = await prisma.user.findUnique({
    where: { email: payload?.email, status: UserStatus.ACTIVE },
  });

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  // Delete any existing unused OTPs for this user/purpose (both expired and unexpired)
  await prisma.oTP.deleteMany({
    where: {
      expiresAt: { lt: new Date() },
    },
  });

  // Generate new OTP code
  const code = generateRandomCode(6);

  // Set expiration time (10 minutes from now)
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + 10);

  // Create new OTP
  const otp = await prisma.oTP.create({
    data: {
      userId: user.id,
      code,
      email: user.email,
      purpose: OTPPurpose.EMAIL_VERIFICATION,
      expiresAt,
    },
  });

  const html = otpEmail(otp.code, user.email);
  await emailSender("Verify Your Email Address", user.email, html);

  return {
    email: user.email,
    role: user.role,
    provider: user.provider,
    status: user.status,
    isVerified: user.isVerified,
    expiresAt: otp?.expiresAt,
  };
};

export const OTPService = {
  generateOTP,
  verifyOTP,
  resendOTP,
};

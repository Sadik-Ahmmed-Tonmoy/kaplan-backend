import * as bcrypt from "bcrypt";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import prisma from "../../../shared/prisma";
import { generateRandomCode } from "../../../helpars/generateCode";
import emailSender from "../../../helpars/emailSender/emailSender";
import { otpEmail } from "../../../emails/otpEmail";
import { OTPPurpose } from "@prisma/client";
import { TCreateClientInput } from "./client.interface";

const signupToDb = async (payload: TCreateClientInput) => {
  const existingUser = await prisma.user.findUnique({
    where: { email: payload.email },
  });

  if (existingUser) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "User with this email already exists"
    );
  }

  const hashedPassword = await bcrypt.hash(payload.password, 12);
  const code = generateRandomCode(6);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  const { user, client, otp } = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: payload.email,
        password: hashedPassword,
      },
    });

    const client = await tx.client.create({
      data: {
        userId: user.id,
        name: payload.name,
        phone: payload.phone,
      },
    });

    const otp = await tx.oTP.create({
      data: {
        userId: user.id,
        code,
        email: user.email,
        purpose: OTPPurpose.EMAIL_VERIFICATION,
        expiresAt,
      },
    });

    return { user, client, otp };
  });

  // Clean up expired OTPs outside the transaction
  await prisma.oTP.deleteMany({
    where: {
      expiresAt: { lt: new Date() },
    },
  });

  // Send verification email
  const html = otpEmail(otp.code, user.email);
  await emailSender("Verify Your Email Address", user.email, html);

  return { user, client, otp };
};

export const ClientService = {
  signupToDb,
};

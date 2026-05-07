

import { OTPPurpose } from "@prisma/client";

export interface OTPGeneratePayload {
  userId: string;
  purpose: OTPPurpose;
  expiresInMinutes?: number;
}

export interface OTPVerifyPayload {
  email: string;
  code: string;
  purpose: OTPPurpose;
}
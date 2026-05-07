import { z } from "zod";

const verify = z.object({
  body: z.object({
    email: z
      .string({
        required_error: "Email is required",
      })
      .email({ message: "Invalid email address" }),
    code: z.string({ required_error: "OTP code is required" }),
    purpose: z.enum(["EMAIL_VERIFICATION", "PASSWORD_RESET"] as const, {
      required_error: "Purpose is required",
    }),
  }),
});

const resend = z.object({
  body: z.object({
    email: z
      .string({
        required_error: "Email is required",
      })
      .email({ message: "Invalid email address" }),
    purpose: z.enum(["EMAIL_VERIFICATION", "PASSWORD_RESET"] as const, {
      required_error: "Purpose is required",
    }),
  }),
});

export const otpValidationSchemas = {

  verify,
  resend
};

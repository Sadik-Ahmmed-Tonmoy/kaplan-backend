import { z } from "zod";

const forgetPasswordValidationSchema = z.object({
  body: z.object({
    email: z.string().email({ message: "Invalid email address" }),
  }),
});

const userValidationSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string(),
  userName: z.string().optional(),
  bio: z.string().optional(),
  publicVisibility: z.boolean().optional(),
  profileImage: z.string().url().optional(),
});

const updateUserValidationSchema = userValidationSchema.partial();

const changePasswordValidationSchema = z.object({
  body: z.object({
    oldPassword: z
      .string({
        required_error: "Old password is required",
      })
      .min(6, "Old password must be at least 6 characters"),
    newPassword: z
      .string({
        required_error: "New password is required",
      })
      .min(6, "New password must be at least 6 characters"),
  }),
});

const resetPasswordValidationSchema = z.object({
  body: z.object({
    email: z.string({
      required_error: "Email is required",
    }).email({ message: "Invalid email address" }),
    password: z
      .string({
        required_error: "New password is required",
      })
      .min(6, "New password must be at least 6 characters"),
    token: z.string({
      required_error: "Reset token is required",
    }),
  }),
});

const userProfileUpdate = z.object({
  body: z.object({
    name: z.string().optional(),
    phone: z.string().optional(),
    profilePhoto: z.string().optional(),
  }),
});

export const authValidation = {
  forgetPasswordValidationSchema,
  changePasswordValidationSchema,
  userValidationSchema,
  updateUserValidationSchema,
  resetPasswordValidationSchema,
  userProfileUpdate
};

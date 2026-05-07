import { z } from "zod";

const createClient = z.object({
  body: z.object({
    name: z
      .string({
        required_error: "Name is required",
      })
      .min(1, "Name is required"),
    email: z
      .string({
        required_error: "Email is required",
      })
      .email(),
    phone: z.string({
      required_error: "Phone number is required",
    }),
    password: z
      .string({
        required_error: "Password is required",
      })
      .min(6),
    role: z
      .enum(["MANAGER", "TECHNICIAN"], {
        message: "Role must be either MANAGER or TECHNICIAN",
      })
      .optional(),
  }),
});



export const clientValidationSchemas = {
  createClient,
};

import { z } from "zod";

const createCustomer = z.object({
  body: z.object({
    companyId: z
      .string({
        required_error: "Company ID is required",
      })
      .min(1, "Company ID is required"),

    customerName: z
      .string({
        required_error: "Customer name is required",
      })
      .min(1, "Customer name is required"),
    customerType: z.enum(["PRIVATE", "FIRM"], {
      message: "Customer type must be either PRIVATE or FIRM",
    }),
    customerEmail: z
      .string({
        required_error: "Customer email is required",
      })
      .email()
      .optional(),
    customerPhone: z
      .string({
        required_error: "Customer phone is required",
      })
      .optional(),
    customerAddress: z
      .string({
        required_error: "Customer address is required",
      })
      .optional(),
    customerNotes: z.string().optional(),
  }),
});

const updateCustomer = z.object({
  body: z.object({
    customerName: z.string().optional(),
    customerType: z
      .enum(["PRIVATE", "FIRM"], {
        message: "Customer type must be either PRIVATE or FIRM",
      })
      .optional(),
    customerEmail: z.string().email().optional(),
    customerPhone: z.string().optional(),
    customerAddress: z.string().optional(),
    customerNotes: z.string().optional(),
  }),
});

const statusUpdate = z.object({
  body: z.object({
    status: z.enum(["ACTIVE", "INACTIVE"], {
      message: "Status must be either ACTIVE or INACTIVE",
    }),
  }),
});

export const CustomerValidation = {
  createCustomer,
  updateCustomer,
  statusUpdate,
};

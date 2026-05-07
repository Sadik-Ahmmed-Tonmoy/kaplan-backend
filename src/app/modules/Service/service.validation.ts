

import { z } from "zod";

const createServiceValidationSchema = z.object({
  body: z.object({
    companyId: z
      .string({
        required_error: "Company ID is required",
      })
      .min(1, "Company ID is required"),
    serviceName: z
      .string({
        required_error: "Service name is required",
      })
      .min(1, "Service name is required"),
    serviceCategory: z
      .string({
        required_error: "Service category is required",
      })
      .min(1, "Service category is required"),
    serviceDescription: z
      .string({
        required_error: "Service description is required",
      })
      .min(1, "Service description is required"),
    estimatedTime: z.string().optional(),
    orderQuantity: z.number().optional(),
    servicePrice: z
      .number({
        required_error: "Service price is required",
      })
      .min(0, "Service price must be a positive number"),
    serviceStatus: z
      .string({
        required_error: "Service status is required",
      })
      .min(1, "Service status is required"),
  }),
});

const updateServiceValidationSchema = z.object({
  body: z.object({
    companyId: z.string().optional(),
    serviceName: z.string().optional(),
    serviceCategory: z.string().optional(),
    serviceDescription: z.string().optional(),
    estimatedTime: z.string().optional(),
    orderQuantity: z.number().optional(),
    servicePrice: z.number().optional(),
    serviceStatus: z.string().optional(),
  }),
});

const serviceStatusUpdateValidationSchema = z.object({
  body: z.object({
    status: z.enum(["ACTIVE", "INACTIVE"], {
      required_error: "Status is required",
    }),
  }),
});
export const ServiceValidation = {
  createServiceValidationSchema,
  updateServiceValidationSchema,
  serviceStatusUpdateValidationSchema,
};

import { z } from "zod";

export const createSupplierSchema = z.object({
  body: z.object({
    companyId: z
      .string({
        required_error: "Company ID is required",
      })
      .min(1, "Company ID is required"),
    // articleId: z
    //   .string({
    //     required_error: "Article ID is required",
    //   })
    //   .min(1, "Article ID is required"),
    supplierCompanyName: z
      .string({ required_error: "Supplier company name is required" })
      .min(1, "Supplier company name is required"),
    contactPerson: z
      .string({
        required_error: "Contact person is required",
      })
      .min(1, "Contact person is required"),
    supplierPhone: z.string({
      required_error: "Supplier phone is required",
    }),
    supplierEmail: z
      .string({
        required_error: "Supplier email is required",
      })
      .email(),
    quantity: z
      .number({
        required_error: "Quantity is required",
      })
      .min(1, "Quantity must be greater than 0"),
    pricePerUnit: z
      .number({
        required_error: "Price per unit is required",
      })
      .min(0, "Price per unit must be greater than or equal to 0"),
  }),
});

export const updateSupplierSchema = z.object({
  body: z.object({
    companyId: z.string().optional(),
    // articleId: z.string().optional(),
    supplierCompanyName: z.string().optional(),
    contactPerson: z.string().optional(),
    supplierPhone: z.string().optional(),
    supplierEmail: z.string().email().optional(),
    quantity: z.number().optional(),
    pricePerUnit: z.number().optional(),
  }),
});

export const supplierStatusUpdateSchema = z.object({
  body: z.object({
    status: z.enum(["ACTIVE", "INACTIVE"], {
      required_error: "Status is required",
    }),
  }),
});

export const SupplierValidation = {
  createSupplierSchema,
  updateSupplierSchema,
  supplierStatusUpdateSchema,
};

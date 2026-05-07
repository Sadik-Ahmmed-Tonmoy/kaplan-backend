import {z} from "zod";

const createOrderValidationSchema = z.object({
    //   body: z.object({
    isPaid: z.boolean().optional(),
    // orderStatus: z
    //   .string({
    //     required_error: "Order status is required",
    //   })
    //   .min(1, "Order status is required"),
    price: z
        .number({
            required_error: "Price is required",
        })
        .min(0, "Price must be a positive number"),
    date: z.coerce.date().optional(),
    generatedOrderId: z.string(),
    source: z.string().optional(),
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional(),
    damageImages: z
        .array(z.string().url({message: "Each image must be a valid URL"}))
        .min(1, "At least one image is required")
        .max(5, "A maximum of 5 images is allowed"),
    articleId: z
        .string({
            required_error: "Article ID is required",
        })
        .min(1, "Article ID is required"),
    vehicleId: z
        .string({
            required_error: "Vehicle ID is required",
        })
        .min(1, "Vehicle ID is required"),
    technicianId: z
        .string({
            required_error: "Technician ID is required",
        })
        .min(1, "Technician ID is required"),
    customerId: z
        .string({
            required_error: "Customer ID is required",
        })
        .min(1, "Customer ID is required"),

    // contactPerson: z
    //     .string()
    //     .min(1, "Minimum one character is required").optional(),

    serviceId: z
        .string({
            required_error: "Service ID is required",
        })
        .min(1, "Service ID is required"),
    //   }),
});

const updateOrderValidationSchema = z.object({
//   body: z.object({
    isPaid: z.boolean().optional(),
    orderStatus: z.string().optional(),
    price: z.number().optional(),
    date: z.coerce.date().optional(),
    source: z.string().optional(),
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional(),
    damageImages: z
        .array(z.string().url({message: "Each image must be a valid URL"}))
        .min(1, "At least one image is required")
        .max(5, "A maximum of 5 images is allowed").optional(),
    articleId: z.string().optional(),
    vehicleId: z.string().optional(),
    technicianId: z.string().optional(),
    customerId: z.string().optional(),
    serviceId: z.string().optional(),
    companyId: z.string().optional(),
//   }),
});

const orderStatusUpdateValidationSchema = z.object({
    body: z.object({
        status: z.enum(["PENDING", "COMPLETED", "CANCELED"], {
            required_error: "Status is required",
        }),
    }),
});

export const OrderValidation = {
    createOrderValidationSchema,
    updateOrderValidationSchema,
    orderStatusUpdateValidationSchema,
};

import {z} from "zod";

export const createSubscriptionZodSchema = z.object({

    body: z.object({
        planName: z
            .string({
                required_error: "Plan name is required",
            })
            .min(1, "Plan name cannot be empty"),
        price: z
            .number({
                required_error: "Price is required",
            }),
        interval: z
            .string({
                required_error: "Interval is required",
            })
            .min(1, "Duration cannot be empty"),
        benefits: z
            .string({
                required_error: "Benefits field is required",
            }).array(),
            status: z.enum(["ACTIVE", "INACTIVE"], {
                required_error: "Status is required",
            }),
    })


});

const updateSubscriptionSchema = ({
    body: z.object({
        planName: z.string().optional(),
        price: z.number().optional(),
        interval: z.string().optional(),
        benefits: z.string().array().optional(),
        status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    }),
})

export const SubscriptionValidation = {
    createSubscriptionZodSchema,
    updateSubscriptionSchema
};
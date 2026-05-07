import {z} from "zod";

const createArticleValidationSchema = z.object({
    body: z.object({
        companyId: z
            .string({
                required_error: "Company ID is required",
            })
            .min(1, "Company ID is required"),
        supplierId: z
            .string({
                required_error: "Supplier ID is required",
            })
            .min(1, "Supplier ID is required"),
        articleName: z
            .string({
                required_error: "Article name is required",
            })
            .min(1, "Article name is required"),
        modelNumber: z
            .string({
                required_error: "Model number is required",
            })
            .min(1, "Model number is required"),
        inventoryAmount: z
            .number({
                required_error: "Inventory amount is required",
            })
            .min(0, "Inventory amount must be a positive number"),
        grossAmount: z
            .number({
                required_error: "Gross amount is required",
            })
            .min(0, "Gross amount must be a positive number"),
        installationTime: z.string().optional(),
        pricePerUnit: z
            .number({
                required_error: "Price per unit is required",
            })
            .min(0, "Price per unit must be a positive number"),
        // supplier: z
        //   .string({
        //     required_error: "Supplier is required",
        //   })
        //   .min(1, "Supplier is required"),
        note: z.string().optional(),
        services: z.array(z.string())
    }),
});

const updateArticleValidationSchema = z.object({
    body: z.object({
        articleName: z.string().optional(),
        modelNumber: z.string().optional(),
        inventoryAmount: z.number().optional(),
        grossAmount: z.number().optional(),
        installationTime: z.string().optional(),
        pricePerUnit: z.number().optional(),
        // supplier: z.string().optional(),
        note: z.string().optional(),
        services: z.array(z.string())
    }),
});

export const ArticleValidation = {
    createArticleValidationSchema,
    updateArticleValidationSchema,
};

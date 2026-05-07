import {z} from "zod";

const createUserAsCompanyAdmin = z.object({
    body: z.object({
        companyId: z
            .string({
                required_error: "Company ID is required",
            })
            .min(1, "Company ID is required"),
        name: z
            .string({
                required_error: "Name is required",
            })
            .min(1, "Name is required"),


        address: z.string().optional(),
        SocialInsuranceNumber: z.string().optional(),

        joiningDate: z
            .string()
            .refine((date) => !isNaN(Date.parse(date)), {
                message: "Joining date must be a valid ISO date string",
            }),

        workSchedule: z.string().optional(),
        notes: z.string().optional(),

        email: z
            .string({
                required_error: "Email is required",
            })
            .email(),
        phone: z.string({
            required_error: "Phone is required",
        }).min(1, "Phone is required"),
        color: z.string().optional(),
        password: z
            .string({
                required_error: "Password is required",
            })
            .min(6),
        role: z.enum(["MANAGER", "TECHNICIAN"], {
            required_error: "Role must be either MANAGER or TECHNICIAN",
        }),
    }),
});

const updateStatusValidationSchema = z.object({
    body: z.object({
        status: z.enum(["ACTIVE", "INACTIVE"], {
            required_error: "Status is required",
        }),
    }),
});

export const userValidationSchemas = {
    createUserAsCompanyAdmin,
    updateStatusValidationSchema,
};

import e from "express";
import {z} from "zod";

const updateCompany = z.object({
    body: z.object({
        companyId: z
            .string({
                required_error: "Company ID is required",
            })
            .min(1, "Company ID is required"),
        companyEmail: z.string().email().optional(),
        companyName: z.string().min(1, "Company name is required").optional(),
        logo: z.string().optional(),
        industry: z.string().optional(),
        website: z.string().url().optional(),
        employeesCount: z.string().optional(),
        companyDescription: z.string().optional(),
        businessAddress: z.string().optional(),
        companyPhone: z.string().optional(),
        taxOrTin: z.string().optional(),
    }),
});


const updateCompanyStatus = z.object({
    body: z.object({
        status: z.enum(["ACTIVE", "INACTIVE"], {
            required_error: "Status is required",
        }),
    }),
});


const parseMonthYearDate = (input: string): { startDate: Date; endDate: Date } => {
    const [monthStr, yearStr] = input.split('/');
    const month = Number(monthStr);
    const year = Number(yearStr);

    if (
        !monthStr || !yearStr ||
        isNaN(month) || isNaN(year) ||
        month < 1 || month > 12 ||
        year < 1900 || year > 2100
    ) {
        throw new Error('Invalid date format. Expected "MM/YYYY"');
    }

    const startDate = new Date(year, month - 1, 1, 0, 0, 0);  // 1st of the month at 00:00:00
    const endDate = new Date(year, month, 0, 23, 59, 59);     // Last day of the month at 23:59:59

    return { startDate, endDate };
}

export const CompanyValidation = {
    updateCompany,
    updateCompanyStatus,
    parseMonthYearDate
}

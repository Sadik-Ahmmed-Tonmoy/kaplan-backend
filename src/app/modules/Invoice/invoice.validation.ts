import {z} from "zod";

const myInvoiceSchema = z.object({

    items: z.array(z.record(z.string(), z.any())),
    customerName: z.string(),
    customerEmail: z.string().email(),
    customerPhone: z.string(),
    customerAddress: z.string(),
    dueDate: z.string(),
    fileUrl: z.string().url(),
    generatedOrderId: z.string().optional(),

});

const updateMyInvoiceSchema = myInvoiceSchema.partial()


export type IInvoiceData = z.infer<typeof myInvoiceSchema>;

export const myProgressPhotoValidation = {
    myInvoiceSchema,
    updateMyInvoiceSchema,
}
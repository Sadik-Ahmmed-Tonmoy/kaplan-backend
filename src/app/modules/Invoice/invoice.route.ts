import express from "express";
import {invoiceController} from "./invoice.controller";
import multer from "multer";
import {createStorage} from "../../../helpars/fileUploader";
import auth from "../../middlewares/auth";


const invoiceFile = multer({
    storage: createStorage("invoiceFile"),
});
const uploadInvoiceFile = invoiceFile.single("invoiceFile");


const router = express.Router();

router.post(
    "/create-invoice",
    auth(),
    uploadInvoiceFile,
    invoiceController.createInvoice
);

router.patch(
    "/update-invoice/:id",
    auth(),
    uploadInvoiceFile,
    invoiceController.updateInvoice
);

router.get(
    "/get-all-invoice",
    auth(),
    invoiceController.getAllInvoice
);

router.delete(
    "/delete-invoice/:id",
    auth(),
    invoiceController.deleteInvoice
);

router.get(
    "/get-invoice-by-Id/:id",
    auth(),
    invoiceController.getInvoiceById
);

export const InvoiceRoutes = router;
import express from 'express';
import {CompanyController} from './company.controller';
import {s3Uploader} from '../../../helpars/s3Bucket/fileUploadToS3';
import multer from 'multer';
import {createStorage} from '../../../helpars/fileUploader';
import auth from '../../middlewares/auth';
import {UserRole} from "@prisma/client";
import validateRequest from '../../middlewares/validateRequest';
import {CompanyValidation} from './company.validation';

const upload = multer({storage: createStorage("company")});
const fileUpload = upload.single("logo");

const router = express.Router();

router.post("/create", auth(), CompanyController.createCompany);

router.post("/reverse-to-client", auth(), CompanyController.reverseToClient);

router.put("/update", fileUpload, CompanyController.updateCompany);
router.post(
    '/create',
    auth(),
    CompanyController.createCompany
)


router.post(
    '/reverse-to-client',
    auth(),
    CompanyController.reverseToClient
)

router.put(
    "/status-update/:id",
    validateRequest(CompanyValidation.updateCompanyStatus),
    CompanyController.companyStatusUpdate
);

router.get(
    "/",
    // auth(UserRole.SUPER_ADMIN),

    CompanyController.getAllCompany
);

router.get(
    "/get-dashboard-cards",
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    CompanyController.getCompanyDashboardCards
);

router.get(
    "/get-order-kpi-per-month",
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    CompanyController.getOrderKpiByMonth
);

router.get(
    "/get-top-10-customer",
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    CompanyController.getTop10CustomerOrderCounts
);

router.get(
    "/get-top-5-technician",
    auth(UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    CompanyController.getTopTechniciansByCompletedJobs
);

router.get(
    "/:id",
    auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    CompanyController.getCompanyById
);
router.get(
    "/get-all-users-by-company-id/:id",
    auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    CompanyController.getAllUsersByCompanyId
);


router.get(
    "/get-all-payment-history/:id",
    auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER),
    CompanyController.getAllPaymentHistoryBasedOnCompanyId
);

router.delete(
    "/delete-employee/:id",
    auth(),
    CompanyController.deleteEmployee
);

export const CompanyRoutes = router;

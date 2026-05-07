import express from "express";
import auth from "../../middlewares/auth";
import {UserRole} from "@prisma/client";
import validateRequest from "../../middlewares/validateRequest";
import {SubscriptionValidation} from "./subscription.validation";
import {subscriptionController} from "./subscription.controller";

const router = express.Router();


router.post(
    "/create-subscription-plan",
    validateRequest(SubscriptionValidation.createSubscriptionZodSchema), auth(UserRole.SUPER_ADMIN),
    subscriptionController.createSubscriptionPlanByAdmin
);

router.patch(
    "/update-subscription-plan/:id",
    validateRequest(SubscriptionValidation.updateSubscriptionSchema.body),
     auth(UserRole.SUPER_ADMIN),
    subscriptionController.updateSubscriptionPlanByAdmin
);

router.get(
    "/get-all-subscription-plans",
    subscriptionController.getAllSubscriptions
);

router.get(
    "/get-all-subscription-plans-for-user",
    subscriptionController.getAllSubscriptionsPlansForUser
);

router.get(
    "/get-subscription-plan-by-id/:id", auth(UserRole.SUPER_ADMIN),
    subscriptionController.getSubscriptionById
);


router.get(
    "/get-my-current-plan", auth(UserRole.COMPANY_ADMIN),
    subscriptionController.getMyCurrentPlan
);

router.get(
    "/get-cards-details", auth(UserRole.COMPANY_ADMIN),
    subscriptionController.getCardsDetails
);


router.post(
    "/create-user-subscription",auth(),
    subscriptionController.createUserSubscription
);

router.post(
    "/cancel-user-subscription",auth(),
    subscriptionController.cancelUserSubscription
);

router.post(
    "/update-card",auth(UserRole.COMPANY_ADMIN),
    subscriptionController.updateCards
);

router.post(
    "/removed-card",auth(UserRole.COMPANY_ADMIN),
    subscriptionController.removeCards
);


export const SubscriptionRoutes = router;


import catchAsync from "../../../shared/catchAsync";
import {subscriptionService} from "./subscription.service";
import sendResponse from "../../../shared/sendResponse";
import {Request, Response} from "express";

const createSubscriptionPlanByAdmin = catchAsync(async (req: Request, res: Response) => {
    const subscriptionData = req.body;
    const result = await subscriptionService.createSubscriptionPlanByAdmin(subscriptionData);
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: 'Subscription plan created successfully',
        data: result,
    });

});

const updateSubscriptionPlanByAdmin = catchAsync(async (req: Request, res: Response) => {
    const {id} = req.params;
    const subscriptionData = req.body;
    const result = await subscriptionService.updateSubscriptionPlanByAdmin(id, subscriptionData);
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: 'Subscription plan updated successfully',
        data: result,
    });

});

const createUserSubscription = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user.id;
    const {planId, paymentMethodId} = req.body;
    const result = await subscriptionService.createUserSubscription(userId, planId, paymentMethodId);
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: 'Subscription created successfully',
        data: result,
    });

});

const cancelUserSubscription = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user.id;
    const result = await subscriptionService.cancelUserSubscription(userId);
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: 'Subscription will be cancelled at the end of subscription period',
        data: result,
    });
});

const getAllSubscriptions = catchAsync(async (req: Request, res: Response) => {

    const result = await subscriptionService.getAllSubscriptions();
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: 'Subscription plans fetched successfully',
        data: result,
    });
});

const getAllSubscriptionsPlansForUser = catchAsync(async (req: Request, res: Response) => {

    const result = await subscriptionService.getAllSubscriptionsPlansForUser();
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: 'Subscription plans fetched successfully',
        data: result,
    });
});

const getSubscriptionById = catchAsync(async (req: Request, res: Response) => {
    const id = req.params.id;
    const result = await subscriptionService.getSubscriptionById(id);
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: 'Single subscription plan fetched successfully',
        data: result,
    });
});

const getMyCurrentPlan = catchAsync(async (req: Request, res: Response) => {
    const id = req.user.id;
    const result = await subscriptionService.getMyCurrentPlan(id);
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: 'My current plan fetched successfully',
        data: result,
    });
});

const getCardsDetails = catchAsync(async (req: Request, res: Response) => {
    const id = req.user.id;
    const result = await subscriptionService.getCardsDetails(id);
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: 'Cards details fetched successfully',
        data: result,
    });
});

const updateCards = catchAsync(async (req: Request, res: Response) => {
    const id = req.user.id;

    const result = await subscriptionService.updateCards(id, req.body);
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: 'Card updated successfully',
        data: result,
    });
});

const removeCards = catchAsync(async (req: Request, res: Response) => {
    const id = req.user.id;

    const result = await subscriptionService.removeCards(id, req.body);
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message: 'Card removed successfully',
        data: result,
    });
});

export const subscriptionController = {
    createSubscriptionPlanByAdmin,
    updateSubscriptionPlanByAdmin,
    createUserSubscription,
    getAllSubscriptions,
    getSubscriptionById,
    cancelUserSubscription,
    getMyCurrentPlan,
    getCardsDetails,
    updateCards,
    removeCards,
    getAllSubscriptionsPlansForUser
};
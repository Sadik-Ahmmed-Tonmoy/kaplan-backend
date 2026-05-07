import {ISubscription} from "./subscription.interface";
import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import {
    addNewCard, attachPaymentMethod,
    cancelStripeSubscription,
    createStripeCustomer,
    createStripeProduct,
    createStripeProductPrice,
    createStripeSubscription,
    removeCard,
    retrieveCardDetails,
    updateStripeProduct,
    updateStripeProductPrice,
    updateStripeSubscription
} from "../../../helpars/stripe/stripe";
import httpStatus from "http-status";
import {SubscriptionPlanStatus, UserRole} from "@prisma/client";


const createSubscriptionPlanByAdmin = async (subscriptionData: ISubscription) => {

    const isSubscriptionExist = await prisma.subscriptionPlan.findFirst({
        where: {
            planName: subscriptionData.planName.toUpperCase(),
        },
    })
    if (isSubscriptionExist) {
        throw new ApiError(409, "Subscription already exist for this plan");
    }

    // if (isSubscriptionExist) {
    //     throw new ApiError(409, "Subscription already exist for this plan");
    // }

    const product = await createStripeProduct(subscriptionData.planName.toUpperCase())
    const price = await createStripeProductPrice(subscriptionData.price, product?.id, subscriptionData.interval.toLowerCase())

    if (!product || !price) {
        throw new ApiError(400, "Failed to create subscription");
    }

    const SubscriptionPlan = await prisma.subscriptionPlan.create({
        data: {
            planName: subscriptionData.planName.toUpperCase(),
            price: subscriptionData.price,
            description: subscriptionData.description,
            interval: subscriptionData.interval,
            benefits: subscriptionData.benefits,
            stripePriceId: price.id,
            productId: product.id,
            status: subscriptionData.status
        },
    });
    return SubscriptionPlan;
};


const updateSubscriptionPlanByAdmin = async (id: string, subscriptionData: ISubscription) => {

    const isSubscriptionExist = await prisma.subscriptionPlan.findUnique({
        where: {id},
    });

    if (!isSubscriptionExist) {
        throw new ApiError(400, "Subscription does not exist!");
    }

    let product;
    let price;

    if (subscriptionData.planName) {

        product = await updateStripeProduct(
            isSubscriptionExist.productId,
            subscriptionData.planName.toUpperCase() ?? isSubscriptionExist.planName.toUpperCase() ?? undefined);
    }

    if (subscriptionData.price || subscriptionData.interval) {
        if (subscriptionData.price !== isSubscriptionExist.price || subscriptionData.interval !== isSubscriptionExist.interval) {
            price = await updateStripeProductPrice(
                isSubscriptionExist.stripePriceId,
                subscriptionData.price ?? isSubscriptionExist.price,
                isSubscriptionExist.productId,
                subscriptionData.interval ?? isSubscriptionExist.interval
            );
        }

    }

    const updatedSubscription = await prisma.subscriptionPlan.update({
        where: {id},
        data: {
            ...subscriptionData,
            stripePriceId: price?.id || isSubscriptionExist.stripePriceId
        },
    });

    return updatedSubscription;
};

const getAllSubscriptions = async () => {

    const Subscriptions = await prisma.subscriptionPlan.findMany({
        orderBy: {
            createdAt: "desc"
        }
    });

    return Subscriptions;
};

const getAllSubscriptionsPlansForUser = async () => {

    const Subscriptions = await prisma.subscriptionPlan.findMany({
        where: {
            status: SubscriptionPlanStatus.ACTIVE
        },
        orderBy: {
            createdAt: "desc"
        }
    });

    return Subscriptions;
};


const getSubscriptionById = async (id: string) => {

    const Subscription = await prisma.subscriptionPlan.findUnique({
        where: {
            id,
        },
    });

    return Subscription;
};


const createUserSubscription = async (userId: string, planId: string, paymentMethodId: string) => {

    const user = await prisma.user.findUnique({
        where: {id: userId}, include: {
            client: {
                select: {
                    name: true
                }
            }
        }
    });

    if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");
    if (user.role === UserRole.SUPER_ADMIN || user.role === UserRole.MANAGER || user.role === UserRole.TECHNICIAN)
        throw new ApiError(httpStatus.NOT_FOUND, "Your are not allowed to create subscription");

    console.log("ju")

    const plan = await prisma.subscriptionPlan.findUnique({where: {id: planId}});

    if (!plan) throw new ApiError(httpStatus.NOT_FOUND, "Subscription plan not found");

    // Create or get Stripe customer
    let customerId = user.stripeCustomerId;
    if (!customerId) {

        const customer = await createStripeCustomer(user.email, user.client?.name as string, paymentMethodId)

        customerId = customer.id;

        await prisma.user.update({
            where: {id: userId},
            data: {stripeCustomerId: customer.id}
        });
    } else {

        // Attach new payment method to existing customer
        await attachPaymentMethod(paymentMethodId, customerId)

    }

    const isSubscriptionExists = await prisma.userSubscription.findFirst({
        where: {userId, status: "active"},
        include: {plan: true}
    });

    if (isSubscriptionExists?.planId === planId) throw new ApiError(httpStatus.CONFLICT, "You already have this plan")

    if (isSubscriptionExists) {
        const newDub = await updateStripeSubscription(isSubscriptionExists.stripeSubId, plan.stripePriceId, userId, plan.id, plan.planName, plan.price)
        if (!newDub) {
            throw new ApiError(httpStatus.BAD_REQUEST, "Failed to update subscription");
        }
    } else {
        const newDub = await createStripeSubscription(customerId, plan.stripePriceId, userId, plan.id, plan.planName, plan.price)
        if (!newDub) {
            throw new ApiError(httpStatus.BAD_REQUEST, "Failed to create subscription");
        }
    }

};

const cancelUserSubscription = async (userId: string) => {
    const subscription = await prisma.userSubscription.findFirst({where: {userId}});

    if (!subscription) throw new ApiError(httpStatus.NOT_FOUND, "User subscription not found");

    await cancelStripeSubscription(subscription.stripeSubId, userId)
};

const getMyCurrentPlan = async (userId: string) => {

    const user = await prisma.user.findUnique({
        where: {id: userId},
        select: {
            UserSubscription: {
                select: {
                    stripeSubId: true,
                    currentPeriodEnd: true,
                    status: true,
                    plan: {
                        select: {
                            planName: true,
                            price: true,
                            interval: true,
                            benefits: true
                        },
                    }
                }
            }
        }
    });

    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, "User not found");
    }

    return user
}

const getCardsDetails = async (userId: string) => {

    const user = await prisma.user.findUnique({
        where: {id: userId},
        select: {
            stripeCustomerId: true,
        }
    });

    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, "User not found");
    }

    const getCards = await retrieveCardDetails(user.stripeCustomerId as string);

    return getCards
}

const updateCards = async (userId: string, payload: { paymentMethodId: string }) => {

    const user = await prisma.user.findUnique({
        where: {id: userId},
        select: {
            stripeCustomerId: true,
            UserSubscription: {
                select: {
                    stripeSubId: true,
                }
            }
        }
    });

    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, "User not found");
    }

    const addNewCards = await addNewCard(user.stripeCustomerId as string, payload.paymentMethodId, user.UserSubscription?.stripeSubId as string);

    return addNewCards
}

const removeCards = async (userId: string, payload: { previousPaymentMethodId: string }) => {

    const user = await prisma.user.findUnique({
        where: {id: userId},
        select: {
            stripeCustomerId: true,
            UserSubscription: {
                select: {
                    stripeSubId: true,
                }
            }
        }
    });

    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, "User not found");
    }

    const removeCardFromStripe = await removeCard(user.stripeCustomerId as string, payload.previousPaymentMethodId);

    return removeCardFromStripe
}

export const subscriptionService = {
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
}
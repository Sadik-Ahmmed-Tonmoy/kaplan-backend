import {SubscriptionPlanStatus} from "@prisma/client";

export interface ISubscription {
    planName: string;
    price: number;
    description: string;
    interval: string;
    benefits: string[];
    status: SubscriptionPlanStatus
}

export interface ISubscriptionResponse extends ISubscription {
}

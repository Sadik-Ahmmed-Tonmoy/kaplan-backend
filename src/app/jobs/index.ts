import cron from "node-cron";
import prisma from "../../shared/prisma";
import stripe from "../../helpars/stripe/stripe";
import {CompanyService} from "../modules/Company/company.services";


const downgradeManuallyCanceledSubscriptions = async () => {
    console.log("Checking for expired subscriptions to downgrade...");
    const now = new Date();

    try {
        const expiredSubscriptions = await prisma.userSubscription.findMany({
            where: {
                shouldDowngradeRole: true,
                currentPeriodEnd: {lte: now}
            },
            include: {
                user: true
            }
        });

        console.log(`Found ${expiredSubscriptions.length} subscriptions to process`);

        for (const sub of expiredSubscriptions) {
            try {


                // here user will turn into customer user

                await CompanyService.reverseToClient(sub.userId as string)

                // await prisma.user.update({
                //   where: {id: sub.userId as string},
                //   data: {role: UserRole.NORMAL_USER}
                // });

                await prisma.userSubscription.update({
                    where: {id: sub.id},
                    data: {status: 'canceled', shouldDowngradeRole: false}
                });

                console.log(`Downgraded user ${sub.userId} to normal role`);
            } catch (error) {
                console.error(`Failed to downgrade user ${sub.userId}:`, error);
            }
        }
    } catch (error) {
        console.error("Error processing expired subscriptions:", error);
    }
};


const downgradeUnpaidSubscriptions = async () => {
    console.log("Checking for expired subscriptions to downgrade...");

    try {
        const expiredSubscriptions = await prisma.userSubscription.findMany({
            where:{
                status: 'active',
                shouldDowngradeRole: false,
                currentPeriodEnd: {
                    lte: new Date()
                }
            },
            select: {
                id: true,
                stripeSubId: true,
                userId: true
            }
        });

        console.log(`Found ${expiredSubscriptions.length} subscriptions to process`);

        for (const sub of expiredSubscriptions) {
            try {


                const subscription = await stripe.subscriptions.retrieve(sub.stripeSubId);

                if (subscription.status === 'canceled' || subscription.status === 'unpaid') {

                    // here user will turn into customer user

                    await CompanyService.reverseToClient(sub.userId as string)

                    await prisma.userSubscription.update({
                        where: {id: sub.id},
                        data: {status: 'canceled'}
                    });
                    console.log(`Downgraded user ${sub.userId} to customer role`);
                    return
                }


            } catch (error) {
                console.error(`Failed to downgrade user ${sub.userId}:`, error);
            }
        }
    } catch (error) {
        console.error("Error processing expired subscriptions:", error);
    }
};

// Initialize all cron jobs
export function initializeCronJobs() {
    // Schedule the example task to run every 12:00 AM
    cron.schedule("* * * * *", async () => {
        await downgradeManuallyCanceledSubscriptions();
    });

    // Runs: Every day at 12:05 AM.
    cron.schedule("5 0 * * *", async () => {
        await downgradeUnpaidSubscriptions();
    });
}

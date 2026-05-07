import express from "express";

import {AuthRoutes} from "../modules/Auth/auth.routes";
import {MessageRoutes} from "../modules/Message/message.routes";
import {UserRoutes} from "../modules/User/user.routes";
import {CompanyRoutes} from "../modules/Company/company.routes";
import {SubscriptionRoutes} from "../modules/Subscription/subscription.route";
import {ClientRoutes} from "../modules/Client/client.routes";
import {AuditRoutes} from "../modules/Audit/audit.routes";
import {NoteRoutes} from "../modules/Note/note.route";
import {CustomerRoutes} from "../modules/Customer/customer.routes";
import {vehicleRoutes} from "../modules/Vehicle/vehicle.routes";
import {articleRoutes} from "../modules/Article/article.routes";
import {serviceRoutes} from "../modules/Service/service.routes";
import {orderRoutes} from "../modules/Order/order.routes";
import {MeetingRoutes} from "../modules/Meeting/meeting.route";
import {SupplierRoutes} from "../modules/Supplier/supplier.routes";
import {InvoiceRoutes} from "../modules/Invoice/invoice.route";
import {TechnicianRoutes} from "../modules/Technician/technician.route";

const router = express.Router();

const moduleRoutes = [
    {
        path: "/auth",
        route: AuthRoutes,
    },
    // {
    //   path: "/customer",
    //   route: CustomerRoutes,
    // },
    {
        path: "/client",
        route: ClientRoutes,
    },
    {
        path: "/audit",
        route: AuditRoutes,
    },
    {
        path: "/user",
        route: UserRoutes,
    },
    {
        path: "/message",
        route: MessageRoutes,
    },
    {
        path: "/company",
        route: CompanyRoutes,
    },
    {
        path: "/subscription",
        route: SubscriptionRoutes,
    },

    {
        path: "/note",
        route: NoteRoutes,
    },
    {
        path: "/customer",
        route: CustomerRoutes,
    },
    {
        path: "/vehicle",
        route: vehicleRoutes,
    },
    {
        path: "/article",
        route: articleRoutes,
    },
    {
        path: "/service",
        route: serviceRoutes,
    },
    {
        path: "/order",
        route: orderRoutes,
    },

    {
        path: "/meeting",
        route: MeetingRoutes,
    },
    {
        path: "/supplier",
        route: SupplierRoutes,
    },

    {
        path: "/invoice",
        route: InvoiceRoutes,
    },

    {
        path: "/technician",
        route: TechnicianRoutes,
    },
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;

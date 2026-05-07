import express, {Application, NextFunction, Request, Response} from "express";
import httpStatus from "http-status";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import bodyParser from "body-parser";
import router from "./app/routes";
import GlobalErrorHandler from "./app/middlewares/globalErrorHandler";
import passport from "./helpars/passport";
import {webhookController} from "./helpars/stripe/StripeWebhook/webhookController";
import {initializeCronJobs} from "./app/jobs";

const app: Application = express();

export const corsOptions = {
    origin: [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:5005",
        "http://172.252.13.76:5005",
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
};

app.post(
    "/api/v1/subscription/webhooks/stripe",
    express.raw({type: "application/json"}),
    webhookController.stripeWebhookHandler
);

// Middleware setup
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({extended: true}));
app.use(express.static("public"));
app.use(passport.initialize());

// Route handler for the root endpoint
app.get("/", (req: Request, res: Response) => {
    res.send({
        message: "How's Project API",
    });
});


// app.use("/uploads", express.static(path.join("/var/www/uploads")));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads'))); // Serve static files from the "uploads" directory

// Setup API routes
app.use("/api/v1", router);

// Error handling middleware
app.use(GlobalErrorHandler);

initializeCronJobs();

// 404 Not Found handler
app.use((req: Request, res: Response, next: NextFunction) => {
    res.status(httpStatus.NOT_FOUND).json({
        success: false,
        message: "API NOT FOUND!",
        error: {
            path: req.originalUrl,
            message: "Your requested path is not found!",
        },
    });
});

export default app;

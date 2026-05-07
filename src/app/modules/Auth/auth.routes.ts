import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { AuthController } from "./auth.controller";
import { authValidation } from "./auth.validation";
import { OTPController } from "../Otp/otp.controller";
import { otpValidationSchemas } from "../Otp/otp.validation";
import passport from "../../../helpars/passport";
import multer from "multer";
import { createStorage } from "../../../helpars/fileUploader";


const upload = multer({ storage: createStorage("user") });
const fileUpload = upload.single("profilePhoto");

const router = express.Router();

// user login route
router.post("/login", AuthController.loginUser);

router.get(
  "/login-with-google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

router.get(
  "/callback/google",
  passport.authenticate("google", {
    session: false,
  }),
  AuthController.loginWithGoogle
);

router.post(
  "/verify-otp",
  validateRequest(otpValidationSchemas.verify),
  OTPController.verifyOTP
);

router.post(
  "/resend-otp",
  validateRequest(otpValidationSchemas.resend),
  OTPController.resendOTP
);

router.get("/get-me", auth(), AuthController.getMyProfile);

router.put(
  "/change-password",
  auth(),
  validateRequest(authValidation.changePasswordValidationSchema),
  AuthController.changePassword
);

router.post(
  "/forget-password",
  validateRequest(authValidation.forgetPasswordValidationSchema),
  AuthController.forgetPassword
);

router.post(
  "/reset-password",
  validateRequest(authValidation.resetPasswordValidationSchema),
  AuthController.resetPassword
);

router.post("/refresh-token", AuthController.refreshToken);

router.put("/update-profile", auth(), fileUpload, AuthController.updateProfile);

router.post("/logout", AuthController.logoutUser);

export const AuthRoutes = router;

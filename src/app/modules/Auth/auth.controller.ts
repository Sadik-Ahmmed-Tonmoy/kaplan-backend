import {Request, Response} from "express";
import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import {AuthServices} from "./auth.service";
import ApiError from "../../../errors/ApiErrors";
import config from "../../../config";
import {authValidation} from "./auth.validation";
import {fileUploadToS3} from "../../../helpars/s3Bucket/fileUploadToS3";

const loginUser = catchAsync(async (req: Request, res: Response) => {
    const result = await AuthServices.loginUser(req.body);

    if (result.isVerified) {
        res.cookie("accessToken", result.accessToken, {
            httpOnly: true,
            maxAge: 7 * 24 * 60 * 60 * 1000,
            sameSite: "none",
            secure: true,
        });

        res.cookie("refreshToken", result.refreshToken, {
            httpOnly: true,
            maxAge: result.keepMeLogin
                ? 30 * 24 * 60 * 60 * 1000
                : 7 * 24 * 60 * 60 * 1000,
            sameSite: "none",
            secure: true,
        });
    }

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: result.isVerified
            ? "User logged in successfully"
            : "OTP sent successfully",
        data: result,
    });
});

const loginWithGoogle = catchAsync(async (req: Request, res: Response) => {
    const googleProfile: any = req.user;

    try {
        const result = await AuthServices.loginWithGoogle(googleProfile);

        res.cookie("accessToken", result.accessToken, {
            httpOnly: true,
            maxAge: 7 * 24 * 60 * 60 * 1000,
            sameSite: "none",
            secure: true,
        });

        res.cookie("refreshToken", result.refreshToken, {
            httpOnly: true,
            maxAge: 7 * 24 * 60 * 60 * 1000,
            sameSite: "none",
            secure: true,
        });

        // Redirect to the desired URL after successful login
        res.redirect("http://localhost:3000");
    } catch (error) {
        if (error instanceof ApiError) {
            const redirectUrl = `https://localhost:3000/auth/login?message=${error.message}`;
            res.redirect(redirectUrl);
            return sendResponse(res, {
                statusCode: error.statusCode,
                success: false,
                message: error.message,
                data: null,
            });
        } else {
            return sendResponse(res, {
                statusCode: 500,
                success: false,
                message: "Something went wrong. Please try again.",
                data: null,
            });
        }
    }
});

// get user profile
const getMyProfile = catchAsync(async (req: Request, res: Response) => {
    const result = await AuthServices.getMyProfile(req.user);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "User profile fetch successfully",
        data: result,
    });
});

// change password
const changePassword = catchAsync(async (req: Request, res: Response) => {
    const id = req.user.id;
    const {oldPassword, newPassword} = req.body;

    await AuthServices.changePassword(id, newPassword, oldPassword);
    sendResponse(res, {
        success: true,
        statusCode: 201,
        message: "Password changed successfully",
        data: null,
    });
});

// forgot password
const forgetPassword = catchAsync(async (req: Request, res: Response) => {
    const data = await AuthServices.forgetPassword(req.body);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Password reset OTP sent to your email",
        data: data,
    });
});

const resetPassword = catchAsync(async (req: Request, res: Response) => {
    await AuthServices.resetPassword(req.body);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Password Reset!",
        data: null,
    });
});

const refreshToken = catchAsync(async (req: Request, res: Response) => {
    let refreshToken = req.headers["authorization"];
    if (!refreshToken) {
        refreshToken = req.cookies.refreshToken;
    }
    if (!refreshToken) {
        throw new ApiError(httpStatus.UNAUTHORIZED, "Please login first");
    }

    // const { refreshToken } = req.cookies;
    const result = await AuthServices.refreshToken(refreshToken as string);

    res.cookie("accessToken", result.accessToken, {
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        sameSite: "none",
        secure: true,
    });

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Token refreshed successfully",
        data: result,
    });
});

const updateProfile = catchAsync(async (req: Request, res: Response) => {

    const user = req.user;

    if (!user) {
        throw new ApiError(httpStatus.UNAUTHORIZED, "User not found");
    }

  // if (!req.file) {
  //   throw new ApiError(httpStatus.NOT_FOUND, "Please upload profile image");
  // }
  let profilePhoto = "";

    if (req.file) {
        // logo = await fileUploadToS3(
        //     "logo",
        //     "recipe",
        //     req.file.originalname,
        //     req.file.mimetype,
        //     req.file.path
        // );

        profilePhoto = `${config.backend_image_url}/user/${req.file.filename}`;
    }

    const parseData = req.body.data && JSON.parse(req.body.data);
    const data = {
        profilePhoto,
        ...parseData,
    };

    const validationResult = authValidation.userProfileUpdate.safeParse({
        body: data,
    });

    if (!validationResult.success) {
        return res.status(httpStatus.BAD_REQUEST).json({
            success: false,
            message: "Validation Error",
            errors: validationResult.error.errors,
        });
    }

    const result = await AuthServices.updateProfile(req.user, data);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "User profile updated successfully",
        data: result,
    });
});

const logoutUser = catchAsync(async (req: Request, res: Response) => {
    // Clear the token cookie
    res.clearCookie("accessToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
    });

    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
    });

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "User Successfully logged out",
        data: null,
    });
});

export const AuthController = {
    loginUser,
    getMyProfile,
    changePassword,
    forgetPassword,
    resetPassword,
    refreshToken,
    loginWithGoogle,
    updateProfile,
    logoutUser
};

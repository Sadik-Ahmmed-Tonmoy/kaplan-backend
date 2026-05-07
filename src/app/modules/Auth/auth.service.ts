import {
  OTPPurpose,
  Provider,
  User,
  UserRole,
  UserStatus,
} from "@prisma/client";
import * as bcrypt from "bcrypt";
import httpStatus from "http-status";
import { Secret } from "jsonwebtoken";
import config from "../../../config";
import { otpEmail } from "../../../emails/otpEmail";
import ApiError from "../../../errors/ApiErrors";
import emailSender from "../../../helpars/emailSender/emailSender";

import { jwtHelpers } from "../../../helpars/jwtHelpers";
import {
  comparePassword,
  hashPassword,
} from "../../../helpars/passwordHelpers";
import prisma from "../../../shared/prisma";
import { ForgetPasswordPayload } from "./auth.interface";
import { generateRandomCode } from "../../../helpars/generateCode";

// login
const loginUser = async (payload: {
  email: string;
  password: string;
  keepMeLogin: boolean;
}) => {
  const userData = await prisma.user.findUnique({
    where: {
      email: payload.email,
      status: UserStatus.ACTIVE,
    },
  });
  if (!userData) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }
  if (userData.provider !== Provider.EMAIL) {
    throw new ApiError(400, `Please login with your google account`);
  }
  if (userData.status === UserStatus.INACTIVE) {
    throw new ApiError(httpStatus.FORBIDDEN, "Your account is Suspended");
  }
  if (!payload.password || !userData?.password) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "User does not have a password set"
    );
  }
  const isCorrectPassword: boolean = await bcrypt.compare(
    payload.password,
    userData.password
  );

  if (!isCorrectPassword) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Password is incorrect");
  }

  if (userData?.isVerified === false) {
    const code = generateRandomCode(6);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const otp = await prisma.oTP.create({
      data: {
        userId: userData.id,
        code,
        email: userData.email,
        purpose: OTPPurpose.EMAIL_VERIFICATION,
        expiresAt,
      },
    });

    // Clean up expired OTPs
    await prisma.oTP.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });

    // Send verification email
    const html = otpEmail(otp.code, userData.email);
    await emailSender("Verify Your Email Address", userData.email, html);

    return {
      email: userData.email,
      isVerified: userData.isVerified,
    };
  } else {
    const accessToken = jwtHelpers.generateToken(
      {
        id: userData.id,
        email: userData.email,
        role: userData.role,
      },
      config.jwt.jwt_secret as Secret,
      config.jwt.expires_in as string
    );

    let refreshToken;

    if (payload.keepMeLogin) {
      refreshToken = jwtHelpers.generateToken(
        {
          id: userData.id,
          role: userData.role,
        },
        config.jwt.refresh_token_secret as Secret,
        payload.keepMeLogin as boolean // keepMeLogin as boolean
      );
    } else {
      refreshToken = jwtHelpers.generateToken(
        {
          id: userData.id,
          role: userData.role,
        },
        config.jwt.refresh_token_secret as Secret,
        config.jwt.refresh_token_expires_in as string
      );
    }

    return {
      isVerified: userData.isVerified,
      accessToken,
      refreshToken,
      keepMeLogin: payload.keepMeLogin,
    };
  }
};

const loginWithGoogle = async (payload: {
  name: string;
  email: string;
  profileImage: string;
}) => {
  const userData = await prisma.user.findFirst({
    where: {
      email: payload.email,
    },
  });

  if (!userData) {
    const { user, client } = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: payload.email,
          provider: Provider.GOOGLE,
          isVerified: true,
        },
      });

      const client = await tx.client.create({
        data: {
          userId: user.id,
          name: payload.name,
          profilePhoto: payload.profileImage,
        },
      });

      return { user, client };
    });

    const accessToken = jwtHelpers.generateToken(
      {
        id: user.id,
        role: UserRole.CLIENT,
      },
      config.jwt.jwt_secret as Secret,
      config.jwt.expires_in as string
    );

    const refreshToken = jwtHelpers.generateToken(
      {
        id: user.id,
        role: UserRole.CLIENT,
      },
      config.jwt.refresh_token_secret as Secret,
      config.jwt.expires_in as string
    );

    // await prisma.user.update({
    //     where: {
    //         id: newUser.id,
    //     },
    //     data: {
    //         accessToken: accessToken,
    //         refreshToken: refreshToken,
    //     },
    // });

    return { accessToken, refreshToken };
  }

  if (userData.provider !== Provider.GOOGLE) {
    throw new ApiError(400, `Please login with your email and password`);
  }

  if (userData.status === UserStatus.INACTIVE) {
    throw new ApiError(403, "Your account is Suspended");
  }

  const accessToken = jwtHelpers.generateToken(
    {
      id: userData.id,
      role: userData.role,
    },
    config.jwt.jwt_secret as Secret,
    config.jwt.expires_in as string
  );

  const refreshToken = jwtHelpers.generateToken(
    {
      id: userData.id,
      role: userData.role,
    },
    config.jwt.refresh_token_secret as Secret,
    config.jwt.expires_in as string
  );

  // await prisma.user.update({
  //     where: {
  //         id: userData.id,
  //     },
  //     data: {
  //         accessToken: accessToken,
  //         refreshToken: refreshToken,
  //     },
  // });

  return {
    accessToken,
    refreshToken,
  };
};

// get user profile

const getMyProfile = async (user: any) => {
  let includeObj: any = {};
  if (user.role === UserRole.SUPER_ADMIN) {
    includeObj = { super_admin: true };
  } else if (user.role === UserRole.COMPANY_ADMIN) {
    includeObj = {
      company_admin: {
        include: {
          company: true,
        },
      },
    };
  } else if (user.role === UserRole.MANAGER) {
    includeObj = {
      manager: {
        include: {
          company: true,
        },
      },
    };
  } else if (user.role === UserRole.TECHNICIAN) {
    includeObj = { technician: true };
  } else if (user.role === UserRole.CLIENT) {
    includeObj = { client: true };
  }

  const isUserExist = await prisma.user.findUnique({
    where: { id: user?.id },
    include: includeObj,
  });

  if (!isUserExist) {
    throw new ApiError(httpStatus.NOT_FOUND, "User does not exist!");
  }

  // console.log(isUserExist.manager.company.id);

  const { password, ...userProfile } = isUserExist;
  // Type assertion to fix the error
  const userWithRelations = isUserExist as any;

  return {
    companyId:
      isUserExist.role === UserRole.COMPANY_ADMIN
        ? userWithRelations?.company_admin?.company?.id
        : userWithRelations.manager?.company?.id,
    ...userProfile,
  };
};

// change password
const changePassword = async (
  id: string,
  newPassword: string,
  oldPassword: string
) => {
  if (!oldPassword) {
    throw new ApiError(httpStatus.FORBIDDEN, "Old Password is required");
  }

  if (!newPassword) {
    throw new ApiError(httpStatus.BAD_REQUEST, "New Password is required");
  }

  const userData = await prisma.user.findUnique({
    where: { id },
  });

  if (!userData) {
    throw new ApiError(httpStatus.NOT_FOUND, "No record found with this email");
  }

  if (userData.provider !== Provider.EMAIL) {
    throw new ApiError(400, `Please login with your ${userData.provider}`);
  }

  const isCorrectPassword = await comparePassword(
    oldPassword,
    userData.password as string
  );

  if (!isCorrectPassword) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Incorrect old password!");
  }

  const hashedPassword = await hashPassword(newPassword);

  await prisma.user.update({
    where: {
      id: userData?.id,
    },
    data: {
      password: hashedPassword,
    },
  });

  return;
};

const forgetPassword = async (payload: ForgetPasswordPayload) => {
  const { email } = payload;

  // Check if user exists
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "User not found with this email address"
    );
  }
  if (user.provider !== Provider.EMAIL) {
    throw new ApiError(400, `Please login with your ${user.provider}`);
  }

  // Check if user account is active
  if (user.status !== UserStatus.ACTIVE) {
    throw new ApiError(httpStatus.BAD_REQUEST, "User account is not active");
  }

  // Generate OTP for password reset
  const code = generateRandomCode(6);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const otp = await prisma.oTP.create({
    data: {
      userId: user.id,
      code,
      email: user.email,
      purpose: OTPPurpose.PASSWORD_RESET,
      expiresAt,
    },
  });

  // Clean up expired OTPs
  await prisma.oTP.deleteMany({
    where: {
      expiresAt: { lt: new Date() },
    },
  });

  // Send verification email
  const html = otpEmail(otp.code, user.email);
  await emailSender("Reset your password", user.email, html);

  return {
    email: user.email,
    role: user.role,
    provider: user.provider,
    purpose: otp.purpose,
    status: user.status,
    isVerified: user.isVerified,
    expiresAt: otp?.expiresAt,
  };
};

// reset password
const resetPassword = async (payload: {
  email: string;
  token: string;
  password: string;
}) => {
  const userData = await prisma.user.findUnique({
    where: {
      email: payload.email,
      status: UserStatus.ACTIVE,
    },
  });

  if (!userData) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const isValidToken = jwtHelpers.verifyToken(
    payload.token,
    config.jwt.jwt_secret as Secret
  );

  if (!isValidToken) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid or expired token");
  }

  // hash password
  const hashedPassword = await hashPassword(payload.password);
  // update into database
  await prisma.user.update({
    where: {
      email: payload.email,
    },
    data: {
      password: hashedPassword,
    },
  });
};

//refresh token
const refreshToken = async (refreshToken: string) => {
  const decodedToken = jwtHelpers.verifyToken(
    refreshToken,
    config.jwt.refresh_token_secret as Secret
  );

  if (!decodedToken) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Refresh token expired or invalid"
    );
  }

  const user = await prisma.user.findUnique({
    where: {
      id: decodedToken.id,
    },
  });

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const accessToken = jwtHelpers.generateToken(
    {
      id: user.id,
      role: user.role,
    },
    config.jwt.jwt_secret as Secret,
    config.jwt.expires_in as string
  );

  return { accessToken };
};

const updateProfile = async (user: any, data: any) => {
  const isUserExist = await prisma.user.findUnique({
    where: { id: user?.id },
  });

  if (!isUserExist) {
    throw new ApiError(httpStatus.NOT_FOUND, "User does not exist!");
  }

  if (isUserExist.role === UserRole.SUPER_ADMIN) {
    const updateUser = await prisma.super_Admin.update({
      where: { userId: isUserExist.id },
      data: {
        name: data.name,
        phone: data.phone,
        profilePhoto: data.profilePhoto,
      },
    });
    return updateUser;
  } else if (isUserExist.role === UserRole.COMPANY_ADMIN) {
    const updateUser = await prisma.cOMPANY_ADMIN.update({
      where: { userId: isUserExist.id },
      data: {
        name: data.name,
        phone: data.phone,
        profilePhoto: data.profilePhoto,
      },
    });
    return updateUser;
  } else if (isUserExist.role === UserRole.MANAGER) {
    const updateUser = await prisma.manager.update({
      where: { userId: isUserExist.id },
      data: {
        name: data.name,
        phone: data.phone,
        profilePhoto: data.profilePhoto,
      },
    });
    return updateUser;
  } else if (isUserExist.role === UserRole.TECHNICIAN) {
    const updateUser = await prisma.technician.update({
      where: { userId: isUserExist.id },
      data: {
        name: data.name,
        phone: data.phone,
        profilePhoto: data.profilePhoto,
      },
    });
    return updateUser;
  } else if (isUserExist.role === UserRole.CLIENT) {
    const updateUser = await prisma.client.update({
      where: { userId: isUserExist.id },
      data: {
        name: data.name,
        phone: data.phone,
        profilePhoto: data.profilePhoto,
      },
    });
    return updateUser;
  } else {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid user role");
  }
};

export const AuthServices = {
  loginUser,
  getMyProfile,
  changePassword,
  forgetPassword,
  resetPassword,
  refreshToken,
  loginWithGoogle,
  updateProfile,
};

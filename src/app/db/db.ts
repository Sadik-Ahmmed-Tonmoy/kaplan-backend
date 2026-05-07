import { UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import prisma from "../../shared/prisma";

export const initiateSuperAdmin = async () => {
  const payload = {
    name: "Super Admin",
    email: "superadmin@gmail10p.com",
    password: "123456",
    role: UserRole.SUPER_ADMIN,
    isVerified: true,
  };

  const existingSuperAdmin = await prisma.user.findUnique({
    where: { email: payload.email },
  });

  if (existingSuperAdmin) {
    return;
  }
  
  const hashedPassword: string = await bcrypt.hash(payload?.password, 12);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: payload.email,
        password: hashedPassword,
        role: UserRole.SUPER_ADMIN,
        isVerified: payload.isVerified,
      },
    });

    const superAdmin = await tx.super_Admin.create({
      data: {
        userId: user.id, 
        name: payload.name,
      },
    });

    return superAdmin;
  });
};

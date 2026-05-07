import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import prisma from "../../../shared/prisma";
import { TSupplier, TSupplierFilterRequest } from "./supplier.interface";
import { IPaginationOptions } from "../../interfaces/pagination";
import { paginationHelpers } from "../../../helpars/paginationHelper";
import { Prisma } from "@prisma/client";
import { supplierSearchableFields } from "./supplier.constant";

const createSupplier = async (payload: TSupplier) => {
  const isCompanyExist = await prisma.cOMPANY.findFirst({
    where: {
      id: payload.companyId,
    },
  });
  if (!isCompanyExist) {
    throw new ApiError(httpStatus.CONFLICT, "Company not found with this ID");
  }
  const isSupplierExist = await prisma.supplier.findFirst({
    where: {
      supplierEmail: payload.supplierEmail,
    },
  });

  if (isSupplierExist) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "Supplier already exists with this email"
    );
  }

  const supplier = await prisma.supplier.create({
    data: payload,
  });
  return supplier;
};

const updateSupplier = async (id: string, payload: TSupplier) => {
  const isSupplierExist = await prisma.supplier.findFirst({
    where: {
      id,
    },
  });
  if (!isSupplierExist) {
    throw new ApiError(httpStatus.NOT_FOUND, "Supplier not found with this ID");
  }

  const updatedSupplier = await prisma.supplier.update({
    where: {
      id,
    },
    data: payload,
  });
  return updatedSupplier;
};

const getAllFromDB = async (
  userId: string,
  filters: TSupplierFilterRequest,
  options: IPaginationOptions
) => {
  const { limit, page, skip } = paginationHelpers.calculatePagination(options);
  const { searchTerm, ...filterData } = filters;

  const isUserExist = await prisma.user.findUnique({
    where: { id: userId },

    select: {
      company_admin: {
        select: {
          company: {
            select: {
              id: true,
              companyName: true,
            },
          },
        },
      },
      manager: {
        select: {
          company: {
            select: {
              id: true,
              companyName: true,
            },
          },
        },
      },
      technician: {
        select: {
          company: {
            select: {
              id: true,
              companyName: true,
            },
          },
        },
      },
    },
  });
  if (!isUserExist) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const companyId =
    isUserExist.company_admin?.company?.id ||
    isUserExist.manager?.company?.id ||
    isUserExist.technician?.company?.id;

  if (!companyId) {
    throw new ApiError(httpStatus.NOT_FOUND, "Company not found for this user");
  }

  const andConditions: Prisma.SupplierWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: supplierSearchableFields.map((field) => ({
        [field]: {
          contains: searchTerm,
          mode: "insensitive",
        },
      })),
    });
  }

  if (Object.keys(filterData).length > 0) {
    const filterConditions = Object.keys(filterData).map((key) => ({
      [key]: {
        equals: (filterData as any)[key],
      },
    }));
    andConditions.push(...filterConditions);
  }

  const whereConditions: Prisma.SupplierWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const result = await prisma.supplier.findMany({
    where: {
      ...whereConditions,
      companyId: companyId, // Ensure the supplier belongs to the user's company
    },
    skip,
    take: limit,
    orderBy:
      options.sortBy && options.sortOrder
        ? { [options.sortBy]: options.sortOrder }
        : { createdAt: "desc" },
  });

  const total = await prisma.supplier.count({
    where: {
      ...whereConditions,
      companyId: companyId, // Ensure the count is also filtered by the user's company
    },
  });

  return {
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
    data: result,
  };
};

const getAllFromDBForDropDown = async (userId:string, options: IPaginationOptions) => {
  const { limit, page, skip } = paginationHelpers.calculatePagination(options);

    const isUserExist = await prisma.user.findUnique({
    where: { id: userId },  

    select :{
      company_admin:{
        select: {
          company:{
            select: {
              id: true,
              companyName: true,
            },
          }
        }
      },
      manager: {
        select: {
          company: {
            select: {
              id: true,
              companyName: true,
            },
          },
        },
      },
      technician: {
        select: {
          company: {
            select: {
              id: true,
              companyName: true,
            },
          },
        },
      },
    }
  });
  if (!isUserExist) {   
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const companyId = isUserExist.company_admin?.company?.id ||
    isUserExist.manager?.company?.id ||
    isUserExist.technician?.company?.id;
    
  if (!companyId) {
    throw new ApiError(httpStatus.NOT_FOUND, "Company not found for this user");
  }


  // No filters applied for dropdown, so whereConditions is an empty object
  const whereConditions = {};

  const result = await prisma.supplier.findMany({
    where: {
      ...whereConditions,
      companyId: companyId, // Ensure the supplier belongs to the user's company
    },
    skip,
    take: limit,
    select: {
      id: true,
      supplierCompanyName: true,
    },
  });

  const total = await prisma.supplier.count({ where: {
    ...whereConditions,
    companyId: companyId, // Ensure the count is also filtered by the user's company
  } });

  if (!result || result.length === 0) {
    throw new ApiError(httpStatus.NOT_FOUND, "No articles found");
  }

  return {
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
    data: result,
  };
};

const getSupplierById = async (id: string) => {
  const supplier = await prisma.supplier.findFirst({
    where: {
      id,
    },
  });
  if (!supplier) {
    throw new ApiError(httpStatus.NOT_FOUND, "Supplier not found with this ID");
  }
  return supplier;
};

const deleteSupplier = async (id: string) => {
  const isSupplierExist = await prisma.supplier.findFirst({
    where: {
      id,
    },
  });
  if (!isSupplierExist) {
    throw new ApiError(httpStatus.NOT_FOUND, "Supplier not found with this ID");
  }
  const deletedSupplier = await prisma.supplier.delete({
    where: {
      id,
    },
  });
  return deletedSupplier;
};

export const SupplierService = {
  createSupplier,
  updateSupplier,
  getAllFromDB,
  getAllFromDBForDropDown,
  getSupplierById,
  deleteSupplier,
};

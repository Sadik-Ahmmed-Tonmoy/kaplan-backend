import { Prisma, ServiceStatus } from "@prisma/client";
import prisma from "../../../shared/prisma";
import { TService, TServiceFilterRequest } from "./service.interface";
import { IPaginationOptions } from "../../interfaces/pagination";
import { paginationHelpers } from "../../../helpars/paginationHelper";
import { serviceSearchableFields } from "./service.constant";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";

const createService = async (payload: TService) => {
  const isCompanyExist = await prisma.cOMPANY.findUnique({
    where: { id: payload.companyId },
  });
  if (!isCompanyExist) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Company with ID ${payload.companyId} does not exist`
    );
  }
  const service = await prisma.service.create({
    data: payload,
  });
  return service;
};

const updateService = async (id: string, payload: Partial<TService>) => {
  const service = await prisma.service.update({
    where: { id },
    data: payload,
  });
  if (!service) {
    throw new ApiError(httpStatus.NOT_FOUND, "Service not found");
  }
  return service;
};

const getServiceById = async (id: string) => {
  const service = await prisma.service.findUnique({
    where: { id },
  });
  if (!service) {
    throw new ApiError(httpStatus.NOT_FOUND, "Service not found");
  }
  return service;
};

const getAllFromDB = async (
  userId: string,
  filters: TServiceFilterRequest,
  options: IPaginationOptions
) => {
  const { limit, page, skip } = paginationHelpers.calculatePagination(options);
  const { searchTerm, ...filterData } = filters;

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


  const andConditions: Prisma.ServiceWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: serviceSearchableFields.map((field) => ({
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

  const whereConditions: Prisma.ServiceWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const result = await prisma.service.findMany({
    where: {
      ...whereConditions,
      companyId: companyId, // Ensure the service belongs to the user's company
    },
    skip,
    take: limit,
    orderBy: options.sortBy
      ? { [options.sortBy]: options.sortOrder }
      : undefined,
      select:{
        id: true,
        serviceName: true,
        serviceStatus: true,
        companyId: true,  
        estimatedTime: true,
        orderQuantity: true,
        servicePrice: true,
        serviceCategory: true,
        serviceDescription: true,
        
        createdAt: true,
        updatedAt: true,
        order: {
          select: {
            id: true,

          },
        }
      }
  });

  const total = await prisma.service.count({ where: {
    ...whereConditions,
    companyId: companyId, // Ensure the count is also filtered by the user's company
  } });

  return {
    data: result,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};


const getAllFromDBForDropDown = async (userId: string, options: IPaginationOptions) => {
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

  const andConditions: Prisma.ServiceWhereInput[] = [
    {
      serviceStatus: ServiceStatus.ACTIVE,
    },
  ];

  const whereConditions: Prisma.ServiceWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const result = await prisma.service.findMany({
    where: {
      ...whereConditions,
      companyId: companyId, // Ensure the service belongs to the user's company
      serviceStatus: ServiceStatus.ACTIVE, // Only fetch active services
    },
    skip,
    take: limit,
    select: {
      id: true,
     serviceName: true,
    },
  });

  const total = await prisma.service.count({ where: {
    ...whereConditions,
    companyId: companyId, // Ensure the count is also filtered by the user's company
    serviceStatus: ServiceStatus.ACTIVE, // Only count active services
  } });

  if (!result || result.length === 0) {
    throw new ApiError(httpStatus.NOT_FOUND, "No services found");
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


const removeServiceById = async (id: string) => {
  const service = await prisma.service.delete({
    where: { id },
  });
  if (!service) {
    throw new ApiError(httpStatus.NOT_FOUND, "Service not found");
  }
  return service;
};

const statusUpdateForService = async (id: string, status: ServiceStatus) => {
  const service = await prisma.service.update({
    where: { id },
    data: { serviceStatus: status },
  });
  if (!service) {
    throw new ApiError(httpStatus.NOT_FOUND, "Service not found");
  }
  return service;
};

export const ServiceService = {
  createService,
  updateService,
  getServiceById,
  getAllFromDB,
  getAllFromDBForDropDown,
  removeServiceById,
  statusUpdateForService,
};

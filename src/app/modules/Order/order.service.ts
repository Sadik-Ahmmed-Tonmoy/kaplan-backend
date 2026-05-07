import {
  NotificationType,
  OrderStatus,
  Prisma,
  UserRole,
} from "@prisma/client";
import { paginationHelpers } from "../../../helpars/paginationHelper";
import prisma from "../../../shared/prisma";
import { IPaginationOptions } from "../../interfaces/pagination";
import { TOrder, TOrderFilterRequest } from "./order.interface";
import { orderSearchableFields } from "./order.constant";
import { generateUniqueProductId } from "../../../helpars/uniqueIdGenerator";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";
import { endOfMonth, startOfWeek, startOfYear } from "date-fns";

const createOrder = async (orderData: TOrder, userId: string) => {
  const isUserExits = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      company_admin: { select: { company: { select: { id: true } } } },
      manager: { select: { company: { select: { id: true } } } },
      technician: { select: { company: { select: { id: true } } } },
    },
  });

  if (!isUserExits) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const companyId =
    isUserExits.role === UserRole.COMPANY_ADMIN
      ? isUserExits?.company_admin?.company?.id
      : isUserExits.role === UserRole.MANAGER
      ? isUserExits?.manager?.company?.id
      : isUserExits.role === UserRole.TECHNICIAN
      ? isUserExits?.technician?.company?.id
      : null;

  const isExistVehicle = await prisma.vehicle.findUnique({
    where: { id: orderData.vehicleId },
  });
  if (!isExistVehicle) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Vehicle with ID ${orderData.vehicleId} does not exist`
    );
  }
  const isExistTechnician = await prisma.technician.findUnique({
    where: { id: orderData.technicianId },
  });
  if (!isExistTechnician) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Technician with ID ${orderData.technicianId} does not exist`
    );
  }

  // if (orderData.customerId){
  //   const isExistCustomer = await prisma.customer.findUnique({
  //     where: { id: orderData.customerId },
  //   });
  //   if (!isExistCustomer) {
  //     throw new ApiError(
  //       httpStatus.NOT_FOUND,
  //       `Customer with ID ${orderData.customerId} does not exist`
  //     );
  //   }
  // }

  const isExistCustomer = await prisma.customer.findUnique({
    where: { id: orderData.customerId },
  });
  if (!isExistCustomer) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Customer with ID ${orderData.customerId} does not exist`
    );
  }

  const isExistService = await prisma.service.findUnique({
    where: { id: orderData.serviceId },
  });
  if (!isExistService) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Service with ID ${orderData.serviceId} does not exist`
    );
  }
  if (!companyId) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Company with ID ${orderData.companyId} does not exist`
    );
  }
  const isExistCompany = await prisma.cOMPANY.findUnique({
    where: { id: companyId },
  });
  if (!isExistCompany) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Company with ID ${orderData.companyId} does not exist`
    );
  }

  const isExistArticle = await prisma.article.findUnique({
    where: { id: orderData.articleId },
  });
  if (!isExistArticle) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Article with ID ${orderData.articleId} does not exist`
    );
  }

  // const generatedId = await generateUniqueProductId("order");

  const newOrderData = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        ...orderData,
        // generatedOrderId: generatedId,
        companyId: companyId as string,
      },
    });

    await tx.notifications.create({
      data: {
        title: "New job assigned",
        message: `Order ID: ${order.generatedOrderId}`,
        technicianId: order.technicianId,
        notificationType: NotificationType.ORDER,
        objectId: order.id,
      },
    });

    const isRevenewExits = await tx.revenew.findUnique({
      where: { companyId },
    });

    if (isRevenewExits) {
      await tx.revenew.update({
        where: { companyId },
        data: {
          amount: {
            increment: order.price,
          },
        },
      });
    } else {
      await tx.revenew.create({
        data: {
          companyId,
          amount: order.price,
        },
      });
    }

    return order;
  });

  return newOrderData;
};

const updateOrder = async (
  id: string,
  payload: Partial<TOrder>,
  userId: string
) => {
  const isUserExits = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      company_admin: { select: { company: { select: { id: true } } } },
      manager: { select: { company: { select: { id: true } } } },
      technician: { select: { company: { select: { id: true } } } },
    },
  });

  if (!isUserExits) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const companyId =
    isUserExits.role === UserRole.COMPANY_ADMIN
      ? isUserExits?.company_admin?.company?.id
      : isUserExits.role === UserRole.MANAGER
      ? isUserExits?.manager?.company?.id
      : isUserExits.role === UserRole.TECHNICIAN
      ? isUserExits?.technician?.company?.id
      : null;

  const isExistVehicle = await prisma.vehicle.findUnique({
    where: { id: payload.vehicleId },
  });

  if (!isExistVehicle) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Vehicle with ID ${payload.vehicleId} does not exist`
    );
  }
  const isExistTechnician = await prisma.technician.findUnique({
    where: { id: payload.technicianId },
  });
  if (!isExistTechnician) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Technician with ID ${payload.technicianId} does not exist`
    );
  }
  const isExistCustomer = await prisma.customer.findUnique({
    where: { id: payload.customerId },
  });
  if (!isExistCustomer) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Customer with ID ${payload.customerId} does not exist`
    );
  }

  const isExistService = await prisma.service.findUnique({
    where: { id: payload.serviceId },
  });
  if (!isExistService) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Service with ID ${payload.serviceId} does not exist`
    );
  }
  if (!companyId) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Company with ID ${payload.companyId} does not exist`
    );
  }
  const isExistCompany = await prisma.cOMPANY.findUnique({
    where: { id: companyId },
  });
  if (!isExistCompany) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Company with ID ${payload.companyId} does not exist`
    );
  }

  const isExistArticle = await prisma.article.findUnique({
    where: { id: payload.articleId },
  });
  if (!isExistArticle) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Article with ID ${payload.articleId} does not exist`
    );
  }

  const order = await prisma.order.update({
    where: { id },
    data: {
      ...payload,
      companyId: companyId as string, // Ensure companyId is set
    },
  });
  if (!order) {
    throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  }
  return order;
};

const getOrderById = async (id: string) => {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: true,
      vehicle: true,
      service: true,
      technician: true,
      article: true,
    },
  });
  if (!order) {
    throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  }
  return order;
};

const getAllFromDB = async (
  userId: string,
  filters: TOrderFilterRequest,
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



  const andConditions: Prisma.OrderWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: [
        {
          customer: {
            customerName: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
        },
        {
          generatedOrderId: {
            contains: searchTerm,
            mode: "insensitive",
          },
        },
      ],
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

  const whereConditions: Prisma.OrderWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const result = await prisma.order.findMany({
    where: {
      ...whereConditions,
      companyId: companyId, // Ensure the order belongs to the user's company
    },
    skip,
    take: limit,
    orderBy:
      options.sortBy && options.sortOrder
        ? { [options.sortBy]: options.sortOrder }
        : { createdAt: "desc" },
    select: {
      id: true,
      generatedOrderId: true,
      orderStatus: true,
      source: true,
      isPaid: true,
      price: true,
      date: true,
      startTime: true,
      endTime: true,
      createdAt: true,
      updatedAt: true,
      vehicle: {
        select: {
          id: true,
          vehicleBrand: true,
          vehicleModel: true,
        },
      },
      technician: {
        select: {
          id: true,
          name: true,
        },
      },
      customer: {
        select: {
          id: true,
          customerName: true,
        },
      },
    },
  });

  const total = await prisma.order.count({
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

const getAllOrdersByCustomerId = async (
  customerId: string,
  options: IPaginationOptions
) => {
  const { limit, page, skip } = paginationHelpers.calculatePagination(options);
  const whereConditions: Prisma.OrderWhereInput = {
    customerId,
  };
  const result = await prisma.order.findMany({
    where: whereConditions,
    skip,
    take: limit,
    orderBy:
      options.sortBy && options.sortOrder
        ? { [options.sortBy]: options.sortOrder }
        : { createdAt: "desc" },
    select: {
      id: true,
      generatedOrderId: true,
      orderStatus: true,
      source: true,
      isPaid: true,
      price: true,
      date: true,
      startTime: true,
      endTime: true,
      createdAt: true,
      updatedAt: true,
      vehicle: {
        select: {
          id: true,
          vehicleBrand: true,
          vehicleModel: true,
        },
      },
      technician: {
        select: {
          id: true,
          name: true,
        },
      },
      customer: {
        select: {
          id: true,
          customerName: true,
        },
      },
    },
  });

  const total = await prisma.order.count({
    where: whereConditions,
  });
  if (!result || result.length === 0) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No orders found for this customer"
    );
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

// const getAllOrdersByVehicleId = async (
//   vehicleId: string,
//   options: IPaginationOptions
// ) => {
//   const { limit, page, skip } = paginationHelpers.calculatePagination(options);
//   const whereConditions: Prisma.OrderWhereInput = {
//     vehicleId,
//   };
//   const result = await prisma.order.findMany({
//     where: whereConditions,
//     skip,
//     take: limit,
//     orderBy:
//       options.sortBy && options.sortOrder
//         ? { [options.sortBy]: options.sortOrder }
//         : { createdAt: "desc" },
//     select: {
//       id: true,
//       orderStatus: true,
//       createdAt: true,
//       updatedAt: true,
//       service: {
//         select: {
//           serviceName: true,
//           serviceCategory: true,
//           serviceDescription: true,
//           estimatedTime: true,
//           servicePrice: true,
//     const total = await prisma.order.count({
//         where: whereConditions,
//     });
//     if (!result || result.length === 0) {
//         throw new ApiError(
//             httpStatus.NOT_FOUND,
//             "No orders found for this customer"
//         );
//     }
//     return {
//         meta: {
//             total,
//             page,
//             limit,
//             totalPages: Math.ceil(total / limit),
//         },
//       },
//     },
//   });

//   const total = await prisma.order.count({
//     where: whereConditions,
//   });
//   if (!result || result.length === 0) {
//     throw new ApiError(
//       httpStatus.NOT_FOUND,
//       "No orders found for this customer"
//     );
//   }
//   return {
//     meta: {
//       total,
//       page,
//       limit,
//       totalPages: Math.ceil(total / limit),
//     },
//     data: result,
//   };
//         data: result,
//     };
// };

const getAllOrdersByVehicleId = async (
  vehicleId: string,
  options: IPaginationOptions
) => {
  const { limit, page, skip } = paginationHelpers.calculatePagination(options);
  const whereConditions: Prisma.OrderWhereInput = {
    vehicleId,
  };
  const result = await prisma.order.findMany({
    where: whereConditions,
    skip,
    take: limit,
    orderBy:
      options.sortBy && options.sortOrder
        ? { [options.sortBy]: options.sortOrder }
        : { createdAt: "desc" },
    select: {
      id: true,

      createdAt: true,
      updatedAt: true,
      service: {
        select: {
          serviceName: true,
          serviceCategory: true,
          serviceDescription: true,
          estimatedTime: true,
          servicePrice: true,
          serviceStatus: true,
        }, 
      },
    },
  });

  const total = await prisma.order.count({
    where: whereConditions,
  });
  if (!result || result.length === 0) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No orders found for this vehicle"
    );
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

const deleteOrder = async (id: string) => {
  const order = await prisma.order.delete({
    where: { id },
  });
  if (!order) {
    throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  }
  return order;
};

const orderStatusUpdate = async (id: string, status: OrderStatus) => {
  const order = await prisma.order.update({
    where: { id },
    data: { orderStatus: status },
  });
  if (!order) {
    throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  }
  return order;
};

const getAllJobsForCalendar = async (
  userId: string,
  filters: {
    page: number;
    limit: number;
    dateFilter?: "week" | "month" | "year";
    month?: number; // 1 to 12
    year?: number; // full year like 2023
    technicianId?: string;
  }
) => {
  const { page, limit, skip } = paginationHelpers.calculatePagination(filters);

  const isUserExits = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      company_admin: { select: { id: true } },
      manager: { select: { id: true } },
    },
  });

  if (!isUserExits) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  let companyId;

  if (isUserExits.role === UserRole.COMPANY_ADMIN) {
    const company = await prisma.cOMPANY.findUnique({
      where: {
        companyAdminId: isUserExits.company_admin?.id,
      },
    });
    if (!company) {
      throw new ApiError(httpStatus.NOT_FOUND, "Company not found");
    }
    companyId = company.id;
  } else if (isUserExits.role === UserRole.MANAGER) {
    const manager = await prisma.manager.findUnique({
      where: { id: isUserExits.manager?.id },
      select: {
        companyId: true,
      },
    });

    if (!manager) {
      throw new ApiError(httpStatus.NOT_FOUND, "Client or company not found");
    }

    companyId = manager.companyId;
  }

  const whereCondition: any = {
    companyId,
  };

  // Add searchTerm filter

  if (filters.technicianId) {
    whereCondition.technicianId = filters.technicianId;
  }

  // Add date filter
  if (filters.dateFilter) {
    const now = new Date();
    let startDate: Date;
    let endDate: Date;

    switch (filters.dateFilter) {
      case "week":
        startDate = startOfWeek(now, { weekStartsOn: 1 });
        endDate = now;
        break;

      case "month":
        const targetYear = filters.year || now.getFullYear();
        const targetMonth = filters.month ? filters.month - 1 : now.getMonth(); // JavaScript month is 0-based

        startDate = new Date(targetYear, targetMonth, 1);
        endDate = endOfMonth(startDate);
        break;

      case "year":
        startDate = startOfYear(now);
        endDate = now;
        break;
    }

    whereCondition.date = {
      gte: startDate,
      lte: endDate,
    };
  }

  const total = await prisma.order.count({ where: whereCondition });

  const allServers = await prisma.order.findMany({
    where: whereCondition,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      date: true,
      orderStatus: true,
      startTime: true,
      endTime: true,
      createdAt: true,
      technician: {
        select: {
          name: true,
        },
      },
    },
    skip,
    take: limit,
  });

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    data: allServers,
  };
};

const warrantyClaim = async (orderId: string, note: string) => {
  const isOrderFound = await prisma.order.findUnique({
    where: { id: orderId },
  });
  if (!isOrderFound) {
    throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
  }

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: orderId },
      data: {
        orderStatus: OrderStatus.WARRANTY_CLAIM,
      },
    });
    await tx.warrantyClaim.create({
      data: {
        orderId: orderId,
        reason: note,
      },
    });

    await tx.notifications.create({
      data: {
        title: "Warranty Claim",
        message: `Order ID: ${isOrderFound.generatedOrderId}`,
        technicianId: isOrderFound.technicianId,
        notificationType: NotificationType.WARRANTY_CLAIM,
        objectId: orderId,
      },
    });
  });
};

export const OrderService = {
  createOrder,
  updateOrder,
  getOrderById,
  getAllFromDB,
  getAllOrdersByCustomerId,
  getAllOrdersByVehicleId,
  deleteOrder,
  orderStatusUpdate,
  getAllJobsForCalendar,
  warrantyClaim,
};

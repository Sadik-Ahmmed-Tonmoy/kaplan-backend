import { AuditActions, Prisma } from "@prisma/client";
import { paginationHelpers } from "../../../helpars/paginationHelper";
import prisma from "../../../shared/prisma";
import { IPaginationOptions } from "../../interfaces/pagination";
import { IAuditFilterRequest, TAudit } from "./audit.interface";

const createAudit = async (auditData: TAudit) => {
  const newAudit = await prisma.audit.create({
    data: {
      action: auditData.action,
      userId: auditData.userId,
    },
  });
  return newAudit;
};

const getAllFromDB = async (
  filters: IAuditFilterRequest,
  options: IPaginationOptions
) => {
  const { limit, page, skip } = paginationHelpers.calculatePagination(options);
  const { searchTerm, createdAt, ...filterData } = filters;

  const andConditions: Prisma.AuditWhereInput[] = [];

  // Handle search term
  if (searchTerm) {
    andConditions.push({
      OR: [
        // {
        //   action: {
        //     contains: searchTerm,
        //     mode: 'insensitive',
        //   },
        // },
        {
          user: {
            company_admin: {
              name: {
                contains: searchTerm,
                mode: "insensitive",
              },
            },
          },
        },
        {
          user: {
            company_admin: {
              company: {
                companyName: {
                  contains: searchTerm,
                  mode: "insensitive",
                },
              },
            },
          },
        },
      ],
    });
  }

  // Handle date filtering
  if (createdAt) {
    // If createdAt is a single date (string)
    if (typeof createdAt === "string") {
      const date = new Date(createdAt);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));

      andConditions.push({
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      });
    }
    // If createdAt is a date range (object with from/to)
    else if (
      typeof createdAt === "object" &&
      createdAt !== null &&
      !("getTime" in createdAt)
    ) {
      const dateRange = createdAt as { from?: string; to?: string };
      if ("from" in dateRange && dateRange.from) {
        const fromDate = new Date(dateRange.from);
        andConditions.push({
          createdAt: {
            gte: fromDate,
          },
        });
      }
      if ("to" in dateRange && dateRange.to) {
        const toDate = new Date(dateRange.to);
        toDate.setHours(23, 59, 59, 999); // Include entire end day
        andConditions.push({
          createdAt: {
            lte: toDate,
          },
        });
      }
    }
  }

  // Handle other filters
  if (Object.keys(filterData).length > 0) {
    Object.entries(filterData).forEach(([key, value]) => {
      if (value) {
        if (key === "action") {
          andConditions.push({
            action: {
              equals: value as AuditActions,
            },
          });
        }
        // Add other specific filters as needed
      }
    });
  }

  const whereConditions: Prisma.AuditWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  // Execute the query
  const result = await prisma.audit.findMany({
    where: whereConditions,
    skip,
    take: limit,
    orderBy:
      options.sortBy && options.sortOrder
        ? { [options.sortBy]: options.sortOrder }
        : { createdAt: "desc" },
    select: {
      id: true,
      action: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          company_admin: {
            select: {
              name: true,
              company: {
                select: {
                  companyName: true,
                },
              },
            },
          },
        },
      },
    },
  });

  // Get total count with same conditions
  const total = await prisma.audit.count({
    where: whereConditions,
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

const deleteAudit = async (id: string) => {
  const deletedAudit = await prisma.audit.delete({
    where: { id },
  });
  if (!deletedAudit) {
    throw new Error("Audit not found");
  }
  return deletedAudit;
};


export const AuditService = {
  createAudit,
  getAllFromDB,
  deleteAudit,
};

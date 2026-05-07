import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import prisma from "../../../shared/prisma";

import {
    AuditActions,
    OrderStatus,
    Prisma,
    UserRole,
    UserStatus,
} from "@prisma/client";
import {paginationHelpers} from "../../../helpars/paginationHelper";
import {generateUniqueProductId} from "../../../helpars/uniqueIdGenerator";
import {IPaginationOptions} from "../../interfaces/pagination";
import {AuditService} from "../Audit/audit.service";
import {
    ICompanyFilterRequest,
    TCreateCompanyInput,
} from "./company.interface";

import {eachDayOfInterval, endOfMonth, format, startOfMonth} from "date-fns";
import {CompanyValidation} from "./company.validation";

const createCompany = async (userId: string) => {
    const existingUser = await prisma.user.findUnique({
        where: {id: userId},
        include: {
            client: true,
            company_admin: true,
        },
    });

    if (!existingUser) {
        throw new ApiError(
            httpStatus.NOT_FOUND,
            "User with this email does not exist"
        );
    }

    if (!existingUser.client) {
        throw new ApiError(
            httpStatus.BAD_REQUEST,
            "User is not a client, cannot create company"
        );
    }

    if (
        existingUser.role === UserRole.COMPANY_ADMIN &&
        !existingUser.company_admin?.isDeleted
    ) {
        throw new ApiError(
            httpStatus.CONFLICT,
            "User is already an active company admin"
        );
    }

    // Step 3: Execute transaction
    const result = await prisma.$transaction(async (tx) => {
        try {
            let companyAdmin;
            let company;

            if (existingUser.isOldCompany) {
                // Reactivate existing company admin profile
                companyAdmin = await tx.cOMPANY_ADMIN.update({
                    where: {userId: existingUser.id},
                    data: {
                        name: existingUser.client?.name ?? "",
                        phone: existingUser.client?.phone ?? "",
                        profilePhoto: existingUser.client?.profilePhoto ?? "",

                        isDeleted: false,
                    },
                });
                console.log({companyAdmin});

                // Find existing company if it exists
                company = await tx.cOMPANY.findUnique({
                    where: {companyAdminId: companyAdmin.id},
                });
                console.log(company);
            } else {
                // Create new company admin profile
                companyAdmin = await tx.cOMPANY_ADMIN.create({
                    data: {
                        userId: existingUser.id,
                        name: existingUser.client?.name ?? "",
                        phone: existingUser.client?.phone ?? "",
                        profilePhoto: existingUser.client?.profilePhoto ?? "",
                    },
                });

                const generatedCompanyId = await generateUniqueProductId("company");
                // Create new company
                company = await tx.cOMPANY.create({
                    data: {
                        companyAdminId: companyAdmin.id,
                        generatedCompanyId: generatedCompanyId,
                    },
                });
            }

            // Update user role to COMPANY_ADMIN
            const updateUser = await tx.user.update({
                where: {id: userId},
                data: {
                    role: UserRole.COMPANY_ADMIN,
                    isOldCompany: true,
                },
            });

            // Delete customer profile
            await tx.client.delete({
                where: {userId: existingUser.id},
            });

            return {
                company,
                companyAdmin,
                user: updateUser,
            };
        } catch (error) {
            console.error("Transaction error in createCompany:", error);
            throw new ApiError(
                httpStatus.INTERNAL_SERVER_ERROR,
                "Failed to create company"
            );
        }
    });

    const auditData = {
        action: AuditActions.SUBSCRIBED,
        userId: userId,
    };

    await AuditService.createAudit(auditData);

    return {
        data: {
            company: result.company
                ? {
                    id: result.company.id,
                    generatedCompanyId: result.company.generatedCompanyId,
                }
                : null,
            companyAdmin: {
                id: result.companyAdmin.id,
                name: result.companyAdmin.name,
                phone: result.companyAdmin.phone,
                profilePhoto: result.companyAdmin.profilePhoto,
                userId: result.companyAdmin.userId,
            },
            user: {
                id: result.user.id,
                email: result.user.email,
                role: result.user.role,
                status: result.user.status,
                isVerified: result.user.isVerified,
            },
        },
    };
};

const reverseToClient = async (userId: string) => {
    // Step 1: Verify the user exists and is a company admin
    const existingUser = await prisma.user.findUnique({
        where: {id: userId},
        include: {
            company_admin: {
                include: {
                    company: true,
                },
            },
        },
    });

    if (!existingUser) {
        throw new ApiError(httpStatus.NOT_FOUND, "User not found");
    }

    if (
        existingUser.role !== UserRole.COMPANY_ADMIN ||
        !existingUser.company_admin
    ) {
        throw new ApiError(httpStatus.BAD_REQUEST, "User is not a company admin");
    }

    // Step 2: Execute transaction to revert to customer
    const result = await prisma.$transaction(async (tx) => {
        try {
            // Create customer profile (using data from company admin)
            const client = await tx.client.create({
                data: {
                    userId: existingUser.id,
                    name: existingUser.company_admin?.name ?? "",
                    phone: existingUser.company_admin?.phone ?? "",
                    profilePhoto: existingUser.company_admin?.profilePhoto ?? "",
                },
            });

            // Update user role back to CUSTOMER
            const updatedUser = await tx.user.update({
                where: {id: existingUser.id},
                data: {role: UserRole.CLIENT},
            });

            if (!updatedUser) {
                throw new ApiError(
                    httpStatus.NOT_FOUND,
                    "User not found or could not be updated"
                );
            }

            const updateCompanyAdmin = await tx.cOMPANY_ADMIN.update({
                where: {userId: existingUser.id},
                data: {
                    isDeleted: true,
                },
            });

            if (!updateCompanyAdmin) {
                throw new ApiError(
                    httpStatus.NOT_FOUND,
                    "Company admin not found or could not be updated"
                );
            }

            return {
                user: updatedUser,
                client,
            };
        } catch (error) {
            console.error("Transaction error in reverseToCustomer:", error);
            throw new ApiError(
                httpStatus.INTERNAL_SERVER_ERROR,
                "Failed to reverse to customer"
            );
        }
    });

    const auditData = {
        action: AuditActions.UNSUBSCRIBED,
        userId: userId,
    };

    await AuditService.createAudit(auditData);

    return {
        data: {
            user: {
                id: result.user.id,
                email: result.user.email,
                role: result.user.role,
                status: result.user.status,
                isVerified: result.user.isVerified,
            },
            client: {
                id: result.client.id,
                name: result.client.name,
                phone: result.client.phone,
                profilePhoto: result.client.profilePhoto,
            },
        },
    };
};

const updateCompany = async (payload: TCreateCompanyInput) => {
    const existingCompany = await prisma.cOMPANY.findUnique({
        where: {id: payload.companyId},
    });

    if (!existingCompany) {
        throw new ApiError(httpStatus.NOT_FOUND, "Company not found");
    }

    const updatedCompany = await prisma.cOMPANY.update({
        where: {id: payload.companyId},
        data: {
            companyName: payload.companyName,
            companyEmail: payload.companyEmail,
            industry: payload.industry,
            website: payload.website,
            companyDescription: payload.companyDescription,
            employeesCount: payload.employeesCount?.toString() || null, // Convert to string if not null
            businessAddress: payload.businessAddress,
            companyPhone: payload.companyPhone,
            taxOrTin: payload.taxOrTin,
            ...(payload.logo ? {logo: payload.logo} : {}),
        },
    });

    return {
        data: {
            company: updatedCompany, // You can return the whole object directly
        },
    };
};

// const getAllFromDB = async (
//   filters: ICompanyFilterRequest,
//   options: IPaginationOptions
// ) => {
//   const { limit, page, skip } = paginationHelpers.calculatePagination(options);
//   const { searchTerm, ...filterData } = filters;

//   const andConditions: Prisma.COMPANYWhereInput[] = [];

//   if (searchTerm) {
//     andConditions.push({
//       OR: companySearchableFields.map((field) => ({
//         [field]: {
//           contains: searchTerm,
//           mode: "insensitive",
//         },
//       })),
//     });
//   }

//   if (Object.keys(filterData).length > 0) {
//     const filterConditions = Object.keys(filterData).map((key) => ({
//       [key]: {
//         equals: (filterData as any)[key],
//       },
//     }));
//     andConditions.push(...filterConditions);
//   }

//   const whereConditions: Prisma.COMPANYWhereInput =
//     andConditions.length > 0 ? { AND: andConditions } : {};

//   const result = await prisma.cOMPANY.findMany({
//     where: whereConditions,
//     skip,
//     take: limit,
//     orderBy:
//       options.sortBy && options.sortOrder
//         ? { [options.sortBy]: options.sortOrder }
//         : { createdAt: "desc" },
//     select: {
//       id: true,
//       companyName: true,
//       companyEmail: true,
//       logo: true,
//       companyPhone: true,
//       company_admin: {
//         select: {
//           id: true,
//           name: true,
//           user: {
//             select: {
//               id: true,
//               status: true,
//             },
//           },
//         },
//       },
//     },
//   });

//   const total = await prisma.cOMPANY.count({
//     where: whereConditions,
//   });

//   return {
//     meta: {
//       total,
//       page,
//       limit,
//     },
//     data: result,
//   };
// };

const getAllFromDB = async (
    filters: ICompanyFilterRequest,
    options: IPaginationOptions
) => {
    const {limit, page, skip} = paginationHelpers.calculatePagination(options);
    const {searchTerm, ...filterData} = filters;

    const andConditions: Prisma.COMPANYWhereInput[] = [];

    // Handle search term across User, Manager, and Technician fields
    if (searchTerm) {
        andConditions.push({
            OR: [
                {
                    companyEmail: {
                        contains: searchTerm,
                        mode: "insensitive",
                    },
                },
                {
                    companyName: {
                        contains: searchTerm,
                        mode: "insensitive",
                    },
                },
                {
                    companyPhone: {
                        contains: searchTerm,
                        mode: "insensitive",
                    },
                },
                {
                    generatedCompanyId: {
                        contains: searchTerm,
                        mode: "insensitive",
                    },
                },
                // {
                //   manager: {
                //     name: {
                //       contains: searchTerm,
                //       mode: "insensitive",
                //     },
                //   },
                // },
            ],
        });
    }

    // Handle other filters
    if (Object.keys(filterData).length > 0) {
        const filterConditions = Object.keys(filterData).map((key) => {
            const value = (filterData as any)[key];

            // Handle specific filter cases
            if (key === "companyEmail") {
                return {
                    role: {
                        equals: value,
                    },
                };
            }

            if (key === "status") {
                return {
                    company_admin: {
                        user: {
                            status: {
                                equals: value,
                            },
                        },
                    },
                };
            }

            // Default case for other filters
            return {
                [key]: {
                    equals: value,
                },
            };
        });

        andConditions.push(...filterConditions);
    }

    const whereConditions: Prisma.COMPANYWhereInput =
        andConditions.length > 0 ? {AND: andConditions} : {};

    // Execute the query
    const result = await prisma.cOMPANY.findMany({
        where: whereConditions,
        skip,
        take: limit,
        orderBy:
            options.sortBy && options.sortOrder
                ? {[options.sortBy]: options.sortOrder}
                : {createdAt: "desc"},
        select: {
            id: true,
            companyName: true,
            //   companyEmail: true,
            logo: true,
            companyPhone: true,
            generatedCompanyId: true,
            company_admin: {
                select: {
                    id: true,
                    name: true,
                    user: {
                        select: {
                            id: true,
                            status: true,
                            email: true,
                        },
                    },
                },
            },
        },
    });

    // Get total count with same conditions
    const total = await prisma.cOMPANY.count({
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

// const companyStatusUpdate = async (id: string, status: UserStatus) => {
//   const updatedCompany = await prisma.cOMPANY.update({
//     where: { id },
//     data: {
//       company_admin: {
//         update: {
//           user: {
//             update: {
//               status,
//             },
//           },
//         },
//       },
//     },
//     include: {
//       company_admin: {
//         select: {
//           id: true,
//           name: true,
//           user: {
//             select: {
//               id: true,
//               status: true,
//             },
//           },
//         },
//       },
//     },
//   });
//   if (!updatedCompany) {
//     throw new ApiError(httpStatus.NOT_FOUND, `Company with id ${id} not found`);
//   }
//   const auditData = {
//     action:
//       status === UserStatus.ACTIVE
//         ? AuditActions.UNBLOCKED
//         : AuditActions.BLOCKED,
//     userId: updatedCompany.company_admin.user.id,
//   };

//   await AuditService.createAudit(auditData);
//   return {
//     data: {
//       id: updatedCompany.id,
//       companyName: updatedCompany.companyName,
//       companyEmail: updatedCompany.companyEmail,
//       logo: updatedCompany.logo,
//       companyPhone: updatedCompany.companyPhone,
//       status: updatedCompany.company_admin.user.status,
//       company_admin: {
//         id: updatedCompany.company_admin.id,
//         name: updatedCompany.company_admin.name,
//         userId: updatedCompany.company_admin.user.id,
//       },
//     },
//   };
// };

const companyStatusUpdate = async (id: string, status: UserStatus) => {
    // Use transaction to ensure all operations succeed or fail together
    const result = await prisma.$transaction(async (tx) => {
        // First, get the company with all related users to collect user IDs
        const company = await tx.cOMPANY.findUnique({
            where: {id},
            include: {
                company_admin: {
                    include: {user: true},
                },
                manager: {
                    include: {user: true},
                },
                technician: {
                    include: {user: true},
                },
            },
        });

        if (!company) {
            throw new ApiError(
                httpStatus.NOT_FOUND,
                `Company with id ${id} not found`
            );
        }

        // Collect all user IDs that need status update
        const userIdsToUpdate = [];

        // Add company admin user ID
        if (company.company_admin?.user?.id) {
            userIdsToUpdate.push(company.company_admin.user.id);
        }

        // Add manager user IDs
        company.manager.forEach((manager) => {
            if (manager.user?.id) {
                userIdsToUpdate.push(manager.user.id);
            }
        });

        // Add technician user IDs
        company.technician.forEach((technician) => {
            if (technician.user?.id) {
                userIdsToUpdate.push(technician.user.id);
            }
        });

        // Update all user statuses in one operation
        if (userIdsToUpdate.length > 0) {
            await tx.user.updateMany({
                where: {
                    id: {in: userIdsToUpdate},
                },
                data: {
                    status,
                },
            });
        }

        // Return the updated company with fresh data
        return await tx.cOMPANY.findUnique({
            where: {id},
            include: {
                company_admin: {
                    select: {
                        id: true,
                        name: true,
                        user: {
                            select: {
                                id: true,
                                status: true,
                            },
                        },
                    },
                },
                manager: {
                    select: {
                        id: true,
                        name: true,
                        user: {
                            select: {
                                id: true,
                                status: true,
                            },
                        },
                    },
                },
                technician: {
                    select: {
                        id: true,
                        name: true,
                        user: {
                            select: {
                                id: true,
                                status: true,
                            },
                        },
                    },
                },
            },
        });
    });

    // Create audit log
    if (!result || !result.company_admin || !result.company_admin.user) {
        throw new ApiError(
            httpStatus.INTERNAL_SERVER_ERROR,
            "Failed to update company status or fetch related user."
        );
    }
    const auditData = {
        action:
            status === UserStatus.ACTIVE
                ? AuditActions.UNBLOCKED
                : AuditActions.BLOCKED,
        userId: result.company_admin.user.id,
    };

    await AuditService.createAudit(auditData);

    // Return formatted response
    return {
        data: {
            id: result.id,
            companyName: result.companyName,
            companyEmail: result.companyEmail,
            logo: result.logo,
            companyPhone: result.companyPhone,
            status: result.company_admin.user.status,
            company_admin: {
                id: result.company_admin.id,
                name: result.company_admin.name,
                userId: result.company_admin.user.id,
            },
            managers: result.manager.map((manager) => ({
                id: manager.id,
                name: manager.name,
                userId: manager.user.id,
                status: manager.user.status,
            })),
            technicians: result.technician.map((technician) => ({
                id: technician.id,
                name: technician.name,
                userId: technician.user.id,
                status: technician.user.status,
            })),
        },
    };
};

const getAllPaymentHistoryBasedOnCompanyId = async (
    companyId: string,
    filters: {
        page: number;
        limit: number;
    }
) => {
    const {page, limit, skip} = paginationHelpers.calculatePagination(filters);

    const isCompanyExists = await prisma.cOMPANY.findUnique({
        where: {id: companyId},
    });

    if (!isCompanyExists) {
        throw new ApiError(httpStatus.NOT_FOUND, "Company not found");
    }

    const whereCondition: any = {
        companyId,
    };

    const total = await prisma.paymentHistory.count({where: whereCondition});

    let allServers = await prisma.paymentHistory.findMany({
        where: whereCondition,

        orderBy: {createdAt: "desc"},
        select: {
            paymentId: true,
            amount: true,
            createdAt: true,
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

const getCompanyDashboardCards = async (
    userId: string,
    date: string | null
) => {
    const isUserExits = await prisma.user.findUnique({
        where: {id: userId},
        select: {
            role: true,
            company_admin: {
                select: {
                    id: true,
                },
            },

            manager: {
                select: {
                    id: true,
                },
            },
        },
    });

    if (!isUserExits) {
        throw new ApiError(httpStatus.NOT_FOUND, "User not found");
    }

    let companyId: any;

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
            where: {id: isUserExits.manager?.id},
            select: {
                companyId: true,
            },
        });

        if (!manager) {
            throw new ApiError(httpStatus.NOT_FOUND, "Client or company not found");
        }

        companyId = manager.companyId;
    }

    const isCompanyExists = await prisma.cOMPANY.findUnique({
        where: {
            id: companyId,
        },
    });

    if (!isCompanyExists) {
        throw new ApiError(httpStatus.NOT_FOUND, "This company not found!");
    }

    const whereCondition: any = {
        companyId,
    };

    if (date) {
        const [month, year] = date.split("/").map((val) => parseInt(val, 10));

        // Set the start date to the 1st of the month and the end date to the last day of the month
        const startDate = new Date(year, month - 1, 1, 0, 0, 0); // Start of the month, 00:00:00
        const endDate = new Date(year, month, 0, 23, 59, 59); // End of the month, 23:59:59

        // Add the date range to the filter
        whereCondition.createdAt = {
            gte: startDate,
            lte: endDate,
        };
    }

    const totalOrder =
        (await prisma.order.count({
            where: whereCondition,
        })) || 0;

    const revenue = await prisma.revenew.findUnique({
        where: whereCondition,
        select: {
            amount: true,
        },
    });

    const totalRevenue = revenue?.amount || 0;

    const totalTechnician =
        (await prisma.technician.count({
            where: whereCondition,
        })) || 0;

    const totalCustomer =
        (await prisma.customer.count({
            where: whereCondition,
        })) || 0;

    const totalPendingOrder =
        (await prisma.order.count({
            where: {...whereCondition, orderStatus: OrderStatus.PENDING},
        })) || 0;

    return {
        totalOrder,
        totalRevenue,
        totalTechnician,
        totalCustomer,
        totalPendingOrder,
    };
};

const getOrderKpiByMonth = async (
    inputDate: string,
    userId: string,
    filters: { page: number; limit: number }
) => {
    const {page, limit, skip} = paginationHelpers.calculatePagination(filters);

    // Validate and parse input date
    const {startDate, endDate} =
        CompanyValidation.parseMonthYearDate(inputDate);

    // Check user & company
    const isUserExists = await prisma.user.findUnique({
        where: {id: userId},
        select: {
            role: true,
            company_admin: {select: {id: true}},
            manager: {select: {id: true}},
        },
    });

    if (!isUserExists) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

    let companyId: string | undefined;
    if (isUserExists.role === UserRole.COMPANY_ADMIN) {
        const company = await prisma.cOMPANY.findUnique({
            where: {companyAdminId: isUserExists.company_admin?.id},
        });
        if (!company) throw new ApiError(httpStatus.NOT_FOUND, "Company not found");
        companyId = company.id;
    } else if (isUserExists.role === UserRole.MANAGER) {
        const manager = await prisma.manager.findUnique({
            where: {id: isUserExists.manager?.id},
            select: {companyId: true},
        });
        if (!manager)
            throw new ApiError(httpStatus.NOT_FOUND, "Client or company not found");
        companyId = manager.companyId;
    }

    // Get all orders in the month for the company
    const orders = await prisma.order.findMany({
        where: {
            createdAt: {gte: startDate, lte: endDate},
            ...(companyId ? {companyId} : {}),
        },
        select: {
            createdAt: true,
            source: true,
        },
    });

    // Build all days of the month
    const allDays = eachDayOfInterval({start: startDate, end: endDate});

    // Paginate the days
    const paginatedDays = allDays.slice(skip, skip + limit);

    // Build KPI summary only for paginated days
    const result = paginatedDays.map((day) => {
        const formatted = format(day, "dd MMM yyyy");
        return {
            day: formatted,
            total: 0,
            GARAGE: 0,
            CAR_RENTALS: 0,
            FLEETS: 0,
            NETWORK: 0,
            ONLINE: 0,
            BROKER: 0,
            PASSER_BY: 0,
            WHATSAPP: 0,
            DIRECT: 0,
        };
    });

    // Fill in counts for paginated days
    for (const order of orders) {
        const dateKey = format(order.createdAt, "dd MMM yyyy");
        const row = result.find((r) => r.day === dateKey);
        if (row && order.source) {
            row.total += 1;
            row[order.source]++;
        }
    }

    return {
        meta: {
            page,
            limit,
            total: allDays.length,
            totalPages: Math.ceil(allDays.length / limit),
        },
        data: result,
    };
};

const getTop10CustomerOrderCounts = async (
    inputDate: string,
    userId: string
) => {
    const {startDate, endDate} =
        CompanyValidation.parseMonthYearDate(inputDate);

    const user = await prisma.user.findUnique({
        where: {id: userId},
        select: {
            role: true,
            company_admin: {select: {id: true}},
            manager: {select: {id: true}},
        },
    });

    if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

    let companyId: string;

    if (user.role === "COMPANY_ADMIN") {
        const company = await prisma.cOMPANY.findUnique({
            where: {companyAdminId: user.company_admin?.id},
        });
        if (!company) throw new ApiError(httpStatus.NOT_FOUND, "Company not found");
        companyId = company.id;
    } else if (user.role === "MANAGER") {
        const manager = await prisma.manager.findUnique({
            where: {id: user.manager?.id},
            select: {companyId: true},
        });
        if (!manager)
            throw new ApiError(httpStatus.NOT_FOUND, "Manager or company not found");
        companyId = manager.companyId;
    } else {
        throw new ApiError(httpStatus.FORBIDDEN, "Unauthorized role");
    }

    // Find all orders grouped by customerId
    const groupedOrders = await prisma.order.groupBy({
        by: ["customerId"],
        where: {
            createdAt: {gte: startDate, lte: endDate},
            companyId,
        },
        _count: {
            customerId: true,
        },
        orderBy: {
            _count: {
                customerId: "desc",
            },
        },
        take: 10,
    });

    // Fetch customer names
    const customerDetails = await prisma.customer.findMany({
        where: {
            id: {in: groupedOrders.map((o) => o.customerId)},
        },
        select: {
            id: true,
            customerName: true,
        },
    });

    // Merge name + count, order not sorted
    const result = groupedOrders.map((order) => {
        const customer = customerDetails.find((c) => c.id === order.customerId);
        return {
            customerName: customer?.customerName || "Unknown",
            totalOrders: order._count.customerId,
        };
    });

    return result;
};

const getTopTechniciansByCompletedJobs = async (
    inputDate: string,
    userId: string
) => {
    const {startDate, endDate} =
        CompanyValidation.parseMonthYearDate(inputDate);

    // Get user's company
    const user = await prisma.user.findUnique({
        where: {id: userId},
        include: {
            company_admin: true,
            manager: true,
        },
    });

    if (!user) throw new Error("User not found");

    let companyId;
    if (user.role === "COMPANY_ADMIN") {
        const company = await prisma.cOMPANY.findFirst({
            where: {companyAdminId: user.company_admin?.id},
        });
        companyId = company?.id;
    } else if (user.role === "MANAGER") {
        const manager = await prisma.manager.findFirst({
            where: {id: user.manager?.id},
        });
        companyId = manager?.companyId;
    }

    if (!companyId) throw new Error("Company not found");

    // Total completed orders
    const totalCompletedOrders = await prisma.order.count({
        where: {
            companyId,
            orderStatus: "COMPLETED",
            createdAt: {gte: startDate, lte: endDate},
        },
    });

    if (totalCompletedOrders === 0) {
        return {total: 0, topTechnicians: []};
    }

    // Group by technicianId
    const grouped = await prisma.order.groupBy({
        by: ["technicianId"],
        where: {
            companyId,
            orderStatus: "COMPLETED",
            createdAt: {gte: startDate, lte: endDate},
        },
        _count: {
            technicianId: true,
        },
        orderBy: {
            _count: {
                technicianId: "desc",
            },
        },
        take: 5,
    });

    // Fetch technician details
    const technicianIds = grouped.map((g) => g.technicianId);
    const technicianInfo = await prisma.technician.findMany({
        where: {
            id: {in: technicianIds},
        },
        select: {
            id: true,
            name: true,
            color: true,
        },
    });

    const topTechnicians = grouped.map((group) => {
        const tech = technicianInfo.find((t) => t.id === group.technicianId);
        const count = group._count.technicianId;
        return {
            name: tech?.name || "Unknown",
            color: tech?.color || "#000000",
            jobCount: count,
            percentage: ((count / totalCompletedOrders) * 100).toFixed(2),
        };
    });

    return {
        total: totalCompletedOrders,
        topTechnicians,
    };
};

const getCompanyById = async (id: string) => {
    const company = await prisma.cOMPANY.findUnique({
        where: {id},
        select: {
            id: true,
            companyName: true,
            companyEmail: true,
            logo: true,
            companyPhone: true,
            generatedCompanyId: true,
            businessAddress: true,
            companyDescription: true,
            industry: true,
            createdAt: true,

            company_admin: {
                select: {
                    id: true,
                    name: true,
                    profilePhoto: true,
                    user: {
                        select: {
                            id: true,
                            status: true,
                            createdAt: true,
                            email: true,
                        },
                    },
                },
            },
        },
    });

    if (!company) {
        throw new ApiError(httpStatus.NOT_FOUND, `Company with id ${id} not found`);
    }

    return {
        data: {
            id: company.id,
            companyName: company.companyName,
            companyEmail: company.companyEmail,
            logo: company.logo,
            companyPhone: company.companyPhone,
            generatedCompanyId: company.generatedCompanyId,
            status: company.company_admin.user.status,
            businessAddress: company.businessAddress,
            companyDescription: company.companyDescription,
            industry: company.industry,
            createdAt: company.createdAt,
            company_admin: {
                id: company.company_admin.id,
                name: company.company_admin.name,
                userId: company.company_admin.user.id,
            },
        },
    };
};

// getAllUsers By CompanyId with pagination
const getAllUsersByCompanyId = async (
    companyId: string,
    filters: ICompanyFilterRequest,
    options: IPaginationOptions
) => {
    const {limit, page, skip} = paginationHelpers.calculatePagination(options);
    const {searchTerm, ...filterData} = filters;

    // First, verify the company exists and get all related users
    const companyWithUsers = await prisma.cOMPANY.findUnique({
        where: {id: companyId},
        select: {
            company_admin: {
                select: {
                    user: {
                        select: {
                            id: true,
                        },
                    },
                },
            },
            manager: {
                select: {
                    user: {
                        select: {
                            id: true,
                        },
                    },
                },
            },
            technician: {
                select: {
                    user: {
                        select: {
                            id: true,
                        },
                    },
                },
            },
        },
    });

    if (!companyWithUsers) {
        throw new ApiError(httpStatus.NOT_FOUND, "Company not found");
    }

    // Extract user IDs from company relations
    const userIds: string[] = [];

    // Add company admin user ID
    if (companyWithUsers.company_admin?.user?.id) {
        userIds.push(companyWithUsers.company_admin.user.id);
    }

    // Add manager user IDs
    if (companyWithUsers.manager && Array.isArray(companyWithUsers.manager)) {
        const managerIds = companyWithUsers.manager
            .map((manager) => manager.user?.id)
            .filter((id): id is string => Boolean(id));
        userIds.push(...managerIds);
    }

    // Add technician user IDs
    if (
        companyWithUsers.technician &&
        Array.isArray(companyWithUsers.technician)
    ) {
        const technicianIds = companyWithUsers.technician
            .map((tech) => tech.user?.id)
            .filter((id): id is string => Boolean(id));
        userIds.push(...technicianIds);
    }

    if (userIds.length === 0) {
        return {
            meta: {
                page,
                limit,
                total: 0,
                totalPages: 0,
            },
            data: [],
        };
    }

    // Build where conditions for user query
    const andConditions: Prisma.UserWhereInput[] = [
        {
            id: {
                in: userIds,
            },
        },
    ];

    // Handle search term - search across user fields and related profile fields
    if (searchTerm) {
        andConditions.push({
            OR: [
                // Search in user email
                {
                    email: {
                        contains: searchTerm,
                        mode: "insensitive",
                    },
                },
                // Search in company admin name
                {
                    company_admin: {
                        name: {
                            contains: searchTerm,
                            mode: "insensitive",
                        },
                    },
                },
                // Search in manager name
                {
                    manager: {
                        name: {
                            contains: searchTerm,
                            mode: "insensitive",
                        },
                    },
                },
                // Search in technician name
                {
                    technician: {
                        name: {
                            contains: searchTerm,
                            mode: "insensitive",
                        },
                    },
                },
            ],
        });
    }

    // Handle other filters
    if (Object.keys(filterData).length > 0) {
        Object.keys(filterData).forEach((key) => {
            const value = (filterData as any)[key];

            if (value !== undefined && value !== null && value !== "") {
                switch (key) {
                    case "role":
                        andConditions.push({
                            role: {
                                equals: value,
                            },
                        });
                        break;

                    case "status":
                        andConditions.push({
                            status: {
                                equals: value,
                            },
                        });
                        break;

                    case "isVerified":
                        andConditions.push({
                            isVerified: {
                                equals: value,
                            },
                        });
                        break;

                    // Add more filter cases as needed
                    default:
                        // For other fields, apply direct equality filter
                        andConditions.push({
                            [key]: {
                                equals: value,
                            },
                        });
                        break;
                }
            }
        });
    }

    const whereConditions: Prisma.UserWhereInput = {
        AND: andConditions,
    };

    // Get total count for pagination
    const total = await prisma.user.count({
        where: whereConditions,
    });

    // Get paginated users
    const allUsers = await prisma.user.findMany({
        where: whereConditions,
        orderBy: {createdAt: "desc"},
        select: {
            id: true,
            email: true,
            role: true,
            status: true,
            isVerified: true,
            createdAt: true,
            company_admin: {
                select: {
                    id: true,
                    name: true,
                    profilePhoto: true,
                    phone: true,
                },
            },
            manager: {
                select: {
                    id: true,
                    name: true,
                    phone: true,
                },
            },
            technician: {
                select: {
                    id: true,
                    name: true,
                    phone: true,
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
        data: allUsers,
    };
};

const deleteEmployee = async (userId: string) => {
    const isUserExists = await prisma.user.findUnique({
        where: {id: userId},
    })

    if (!isUserExists) {
        throw new ApiError(httpStatus.NOT_FOUND, "User not found");
    }

    // Delete the user

    await prisma.user.delete({
        where: {id: userId},
    });
}
export const CompanyService = {
    createCompany,
    reverseToClient,
    updateCompany,
    getAllFromDB,
    companyStatusUpdate,
    getCompanyDashboardCards,
    getOrderKpiByMonth,
    getTop10CustomerOrderCounts,
    getTopTechniciansByCompletedJobs,
    getCompanyById,
    getAllUsersByCompanyId,
    getAllPaymentHistoryBasedOnCompanyId,
    deleteEmployee
};

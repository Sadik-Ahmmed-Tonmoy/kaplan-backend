import {Prisma, TechnicianStatus, UserRole, UserStatus} from "@prisma/client";
import * as bcrypt from "bcrypt";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import prisma from "../../../shared/prisma";
import {IUserFilterRequest, TCreateUserInput} from "./user.interface";
import {IPaginationOptions} from "../../interfaces/pagination";
import {paginationHelpers} from "../../../helpars/paginationHelper";
import {userSearchableFields} from "./user.constant";
import {generateUniqueProductId} from "../../../helpars/uniqueIdGenerator";

const createUser = async (payload: TCreateUserInput) => {
    const isCompanyExist = await prisma.cOMPANY.findUnique({
        where: {id: payload.companyId},
    });
    if (!isCompanyExist) {
        throw new ApiError(
            httpStatus.NOT_FOUND,
            `Company with ID ${payload.companyId} does not exist`
        );
    }

    const existingUser = await prisma.user.findUnique({
        where: {email: payload.email},
    });

    if (existingUser) {
        throw new ApiError(
            httpStatus.BAD_REQUEST,
            "User with this email already exists"
        );
    }

    const hashedPassword = await bcrypt.hash(payload.password, 12);

    const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
            data: {
                email: payload.email,
                role: payload.role,
                password: hashedPassword,
            },
        });

        const generatedTechnicianId = await generateUniqueProductId("technician");
        let profile = null;

        if (payload.role === UserRole.MANAGER) {
            profile = await tx.manager.create({
                data: {
                    companyId: payload.companyId,
                    userId: user.id,
                    name: payload.name!,
                    phone: payload.phone!,
                },
            });
        } else if (payload.role === UserRole.TECHNICIAN) {
            profile = await tx.technician.create({
                data: {
                    companyId: payload.companyId,
                    userId: user.id,
                    name: payload.name!,
                    phone: payload.phone!,
                    color: payload.color,
                    specialty: payload.specialty ?? "",
                    generatedTechnicianId: generatedTechnicianId,

                    address: payload.address,
                    SocialInsuranceNumber: payload.SocialInsuranceNumber,
                    joiningDate: payload.joiningDate,
                    workSchedule: payload.workSchedule,
                    notes: payload.notes,

                },
            });
        }

        return {user, profile};
    });

    return {
        user: result.user,
        profile: result.profile,
    };
};

const getSingleUser = async (id: string) => {
    const user = await prisma.user.findUnique({
        where: {id},
        include: {
            manager: true,
            technician: true,
        },
    });
    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, "User not found");
    }
    return user;
};

const getAllFromDB = async (
    filters: IUserFilterRequest,
    options: IPaginationOptions
) => {
    const {limit, page, skip} = paginationHelpers.calculatePagination(options);
    const {searchTerm, ...filterData} = filters;

    const andConditions: Prisma.UserWhereInput[] = [];

    // Handle search term across User, Manager, and Technician fields
    if (searchTerm) {
        andConditions.push({
            OR: [
                {
                    email: {
                        contains: searchTerm,
                        mode: "insensitive",
                    },
                },
                {
                    manager: {
                        name: {
                            contains: searchTerm,
                            mode: "insensitive",
                        },
                    },
                },
                {
                    manager: {
                        phone: {
                            contains: searchTerm,
                            mode: "insensitive",
                        },
                    },
                },
                // Search in Technician model fields
                {
                    technician: {
                        name: {
                            contains: searchTerm,
                            mode: "insensitive",
                        },
                    },
                },
                {
                    technician: {
                        phone: {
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
        const filterConditions = Object.keys(filterData).map((key) => {
            const value = (filterData as any)[key];

            // Handle specific filter cases
            if (key === "role") {
                return {
                    role: {
                        equals: value,
                    },
                };
            }

            if (key === "status") {
                return {
                    status: {
                        equals: value,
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

    const whereConditions: Prisma.UserWhereInput =
        andConditions.length > 0 ? {AND: andConditions} : {};

    // Execute the query
    const result = await prisma.user.findMany({
        where: whereConditions,
        skip,
        take: limit,
        orderBy:
            options.sortBy && options.sortOrder
                ? {[options.sortBy]: options.sortOrder}
                : {createdAt: "desc"},
        include: {
            manager: {
                select: {
                    id: true,
                    name: true,
                    phone: true,
                    profilePhoto: true,
                    createdAt: true,
                    updatedAt: true,
                },
            },
            technician: {
                select: {
                    id: true,
                    name: true,
                    phone: true,
                    profilePhoto: true,
                    color: true,
                    specialty: true,
                    createdAt: true,
                    updatedAt: true,
                },
            },
        },
    });

    // Get total count with same conditions
    const total = await prisma.user.count({
        where: whereConditions,
    });

    // Transform the data to include profile information at the top level
    const transformedData = result.map((user) => ({
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        provider: user.provider,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        // Profile information from either manager or technician
        profile: user.manager || user.technician || null,
        // Keep the original structure as well
        manager: user.manager,
        technician: user.technician,
    }));

    return {
        meta: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        },
        data: transformedData,
    };
};

const updateStatus = async (id: string, status: string) => {
    const user = await prisma.user.update({
        where: {id},
        data: {status: status as UserStatus},
        include: {
            manager: true,
            technician: true,
        },
    });
    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, "User not found");
    }
    return user;
};

const getAllTechnicians = async (
    companyId: string,
    filters: IUserFilterRequest,
    options: IPaginationOptions
) => {
    const {limit, page, skip} = paginationHelpers.calculatePagination(options);
    const {searchTerm, ...filterData} = filters;
    const isCompanyExits = await prisma.cOMPANY.findUnique({
        where: {id: companyId},
    });
    if (!isCompanyExits) {
        throw new ApiError(httpStatus.NOT_FOUND, "Company not found");
    }
    const andConditions: Prisma.TechnicianWhereInput[] = [
        {companyId: companyId},
    ];
    // Handle search term
    if (searchTerm) {
        andConditions.push({
            OR: [
                {
                    name: {
                        contains: searchTerm,
                        mode: "insensitive",
                    },
                },
                {
                    phone: {
                        contains: searchTerm,
                        mode: "insensitive",
                    },
                },
            ],
        });
    }
    // Handle other filters
    if (Object.keys(filterData).length > 0) {
        const filterConditions = Object.keys(filterData).map((key) => {
            const value = (filterData as any)[key];
            // Handle specific filter cases
            if (key === "status") {
                return {
                    status: {
                        equals: value as TechnicianStatus,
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
    const whereConditions: Prisma.TechnicianWhereInput =
        andConditions.length > 0 ? {AND: andConditions} : {};
    // Execute the query
    const result = await prisma.technician.findMany({
        where: whereConditions,
        skip,
        take: limit,
        orderBy:
            options.sortBy && options.sortOrder
                ? {[options.sortBy]: options.sortOrder}
                : {createdAt: "desc"},

        select: {
            id: true,
            generatedTechnicianId: true,
            name: true,
            specialty: true,
            phone: true,
            status: true,
            createdAt: true,
            user: {
                select: {
                    id: true,
                    email: true,
                },
            },
            color: true,
            order: {
                select: {
                    id: true,
                    orderStatus: true,
                },
            },

            address: true,
            SocialInsuranceNumber: true,
            joiningDate: true,
            workSchedule: true,
            notes: true
        },
    });

    // Get total count with same conditions
    const total = await prisma.technician.count({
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


// const getAllTechnicians = async (
//     companyId: string,
//     filter: {
//         page: number;
//         limit: number;
//         status?: TechnicianStatus;
//     }
// ) => {
//     const {page, limit, skip} = paginationHelpers.calculatePagination(filter);

//     const isCompanyExits = await prisma.cOMPANY.findUnique({
//         where: {id: companyId},
//     });

//     if (!isCompanyExits) {
//         throw new ApiError(httpStatus.NOT_FOUND, "Company not found");
//     }

//     const whereCondition: any = {
//         companyId,
//     };

//     if (filter.status) {
//         whereCondition.status = filter.status;
//     }

//     const total = await prisma.technician.count({where: whereCondition});

//     const technicians = await prisma.technician.findMany({
//         where: whereCondition,
//         select: {
//             id: true,
//             generatedTechnicianId: true,
//             name: true,
//             specialty: true,
//             phone: true,
//             user: {
//                 select: {
//                     email: true,
//                 },
//             }, 
//             color: true,
//             order: {
//                 select: {
//                     id: true,
//                 },
//             },
//             status: true,
//         },
//         skip,
//         take: limit,
//     });

//     return {
//         meta: {
//             page,
//             limit,
//             total,
//             totalPages: Math.ceil(total / limit),
//         },
//         data: technicians,
//     };

//     // return technicians;
// };

const getAllTechniciansDropDown = async (
    companyId: string,
    filter: {
        page: number;
        limit: number;
    }
) => {
    const {page, limit, skip} = paginationHelpers.calculatePagination(filter);

    const isCompanyExits = await prisma.cOMPANY.findUnique({
        where: {id: companyId},
    });

    if (!isCompanyExits) {
        throw new ApiError(httpStatus.NOT_FOUND, "Company not found");
    }

    const whereCondition: any = {
        companyId,
    };

    const total = await prisma.technician.count({where: whereCondition});

    const technicians = await prisma.technician.findMany({
        where: whereCondition,
        orderBy: {
            createdAt: "desc",
        },
        skip,
        take: limit,
        select: {
            id: true,
            name: true,
            color: true,
        },
    });

    return {
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
        data: technicians,
    };

    // return technicians;
};

export const UserService = {
    createUser,
    getSingleUser,
    getAllFromDB,
    updateStatus,
    getAllTechnicians,
    getAllTechniciansDropDown,
};

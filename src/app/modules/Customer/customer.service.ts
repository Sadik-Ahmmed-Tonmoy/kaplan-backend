import {customerStatus, Prisma} from "@prisma/client";
import {paginationHelpers} from "../../../helpars/paginationHelper";
import prisma from "../../../shared/prisma";
import {IPaginationOptions} from "../../interfaces/pagination";
import {ICustomerFilterRequest, TCustomer} from "./customer.interface";
import {customerSearchableFields} from "./customer.constant";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";

const createCustomer = async (payload: TCustomer) => {
    const isCompanyExist = await prisma.cOMPANY.findUnique({
        where: {id: payload.companyId},
    });
    if (!isCompanyExist) {
        throw new ApiError(
            httpStatus.NOT_FOUND,
            `Company with ID ${payload.companyId} does not exist`
        );
    }
    const isExisting = await prisma.customer.findFirst({
        where: {
            customerEmail: payload.customerEmail,
        },
    });
    if (isExisting) {
        throw new Error("Customer with this email already exists");
    }
    return await prisma.customer.create({
        data: payload,
    });
};

const updateCustomer = async (id: string, payload: Partial<TCustomer>) => {
    const customer = await prisma.customer.update({
        where: {
            id,
        },
        data: payload,
    });
    if (!customer) {
        throw new Error("Customer not found");
    }
    return customer;
};

const getCustomerById = async (id: string) => {
    const customer = await prisma.customer.findUnique({
        where: {
            id,
        },
        select: {
            id: true,
            customerName: true,
            customerEmail: true,
            customerPhone: true,
            customerAddress: true,
            status: true,
            customerNotes: true,
            customerType: true,
            isDeleted: true,

            createdAt: true,
            updatedAt: true,
            order: {
                select: {
                    id: true,
                    generatedOrderId: true,
                },
            },
        },
    });
    if (!customer) {
        throw new Error("Customer not found");
    }
    return customer;
};

const getAllFromDB = async (
    userId: string,
    filters: ICustomerFilterRequest,
    options: IPaginationOptions,
) => {

    const isUserExist = await prisma.user.findUnique({
        where: {id: userId},

        select: {
            company_admin: {
                select: {
                    company: {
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


    const {limit, page, skip} = paginationHelpers.calculatePagination(options);
    const {searchTerm, ...filterData} = filters;

    const andConditions: Prisma.CustomerWhereInput[] = [];

    andConditions.push({
        isDeleted: false,
    });

    if (searchTerm) {
        andConditions.push({
            OR: customerSearchableFields.map((field) => ({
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

    const whereConditions: Prisma.CustomerWhereInput =
        andConditions.length > 0 ? {AND: andConditions} : {};

    const result = await prisma.customer.findMany({
        where: {companyId: companyId, ...whereConditions},
        skip,
        take: limit,
        orderBy:
            options.sortBy && options.sortOrder
                ? {[options.sortBy]: options.sortOrder}
                : {createdAt: "desc"},
        include: {
            order: true,
        },
    });

    const total = await prisma.customer.count({
        where: {
            ...whereConditions,
            companyId: companyId, // Ensure the count is also filtered by the user's company
        }
    });

    // if (!result || result.length === 0) {
    //     throw new ApiError(httpStatus.NOT_FOUND, "No customers found");
    // }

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

const getAllFromDBForDropDown = async (userId: string, options: IPaginationOptions) => {
    const {limit, page, skip} = paginationHelpers.calculatePagination(options);


    const isUserExist = await prisma.user.findUnique({
        where: {id: userId},

        select: {
            company_admin: {
                select: {
                    company: {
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


    const andConditions: Prisma.CustomerWhereInput[] = [
        {
            status: customerStatus.ACTIVE,
        },
    ];
    const whereConditions: Prisma.CustomerWhereInput =
        andConditions.length > 0 ? {AND: andConditions} : {};

    const result = await prisma.customer.findMany({
        where: {
            ...whereConditions,
            companyId: companyId, // Ensure the customer belongs to the user's company
        },
        orderBy: {
            createdAt: "desc",
        },
        skip,
        take: limit,
        select: {
            id: true,
            customerName: true,
        },
    });

    const total = await prisma.customer.count({
        where: {
            ...whereConditions,
            companyId: companyId, // Ensure the customer belongs to the user's company
        }
    });

    if (!result || result.length === 0) {
        throw new ApiError(httpStatus.NOT_FOUND, "No customers found");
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
const statusUpdate = async (id: string, status: customerStatus) => {
    const customer = await prisma.customer.update({
        where: {
            id,
        },
        data: {
            status,
        },
    });
    if (!customer) {
        throw new Error("Customer not found");
    }
    return customer;
};

const softDeleteCustomer = async (id: string) => {
    const customer = await prisma.customer.update({
        where: {
            id,
        },
        data: {
            isDeleted: true,
        },
    });
    if (!customer) {
        throw new Error("Customer not found");
    }
    return customer;
};

const removeCustomerById = async (id: string) => {
    const customer = await prisma.customer.delete({
        where: {
            id,
        },
    });
    if (!customer) {
        throw new Error("Customer not found");
    }
    return customer;
};

const getAllCustomersByCompanyId = async (
    companyId: string,
    filters: ICustomerFilterRequest,
    options: IPaginationOptions
) => {
    const {limit, page, skip} = paginationHelpers.calculatePagination(options);
    const {searchTerm, ...filterData} = filters;
    const andConditions: Prisma.CustomerWhereInput[] = [];
    andConditions.push({
        companyId,
        isDeleted: false,
    });
    if (searchTerm) {
        andConditions.push({
            OR: customerSearchableFields.map((field) => ({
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
    const whereConditions: Prisma.CustomerWhereInput =
        andConditions.length > 0 ? {AND: andConditions} : {};
    const result = await prisma.customer.findMany({
        where: whereConditions,
        skip,
        take: limit,
        orderBy:
            options.sortBy && options.sortOrder
                ? {[options.sortBy]: options.sortOrder}
                : {createdAt: "desc"},
        include: {
            order: true,
        },
    });
    const total = await prisma.customer.count({
        where: whereConditions,
    });
    if (!result || result.length === 0) {
        throw new ApiError(httpStatus.NOT_FOUND, "No customers found");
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


export const CustomerService = {
    createCustomer,
    updateCustomer,
    getAllFromDB,
    getCustomerById,
    getAllFromDBForDropDown,
    statusUpdate,
    softDeleteCustomer,
    removeCustomerById,
    getAllCustomersByCompanyId,
};

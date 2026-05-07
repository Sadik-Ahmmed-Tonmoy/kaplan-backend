import {Prisma, VehicleStatus} from "@prisma/client";
import prisma from "../../../shared/prisma";
import {IVehicleFilterRequest, TVehicle} from "./vehicle.interface";
import {IPaginationOptions} from "../../interfaces/pagination";
import {paginationHelpers} from "../../../helpars/paginationHelper";
import {vehicleSearchableFields} from "./vehicle.constant";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";

const createVehicle = async (payload: TVehicle) => {
    const company = await prisma.cOMPANY.findUnique({
        where: {id: payload.companyId},
    });
    if (!company) {
        throw new ApiError(
            httpStatus.NOT_FOUND,
            `Company with ID ${payload.companyId} not found`
        );
    }

    const existingVehicle = await prisma.vehicle.findFirst({
        where: {
            vehiclePlate: payload.vehiclePlate,
            vehicleChassisNumber: payload.vehicleChassisNumber,
        },
    });

    if (existingVehicle) {
        throw new ApiError(
            httpStatus.NOT_FOUND,
            `Vehicle with plate ${payload.vehiclePlate} or chassis number ${payload.vehicleChassisNumber} already exists`
        );
    }

    const vehicle = await prisma.vehicle.create({
        data: payload,
    });
    return vehicle;
};

const updateVehicle = async (id: string, payload: Partial<TVehicle>) => {
    const vehicle = await prisma.vehicle.update({
        where: {id},
        data: payload,
    });
    if (!vehicle) {
        throw new Error("Vehicle not found");
    }
    return vehicle;
};

const getVehicleById = async (id: string) => {
    const vehicle = await prisma.vehicle.findUnique({
        where: {id},
    });
    return vehicle;
};

const getAllFromDB = async (
    userId: string,
    filters: IVehicleFilterRequest,
    options: IPaginationOptions
) => {
    const {limit, page, skip} = paginationHelpers.calculatePagination(options);
    const {searchTerm, ...filterData} = filters;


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


    const andConditions: Prisma.VehicleWhereInput[] = [];

    if (searchTerm) {
        andConditions.push({
            OR: vehicleSearchableFields.map((field) => ({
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

    const whereConditions: Prisma.VehicleWhereInput =
        andConditions.length > 0 ? {AND: andConditions} : {};

    const result = await prisma.vehicle.findMany({
        where: {
            ...whereConditions,
            companyId: companyId, // Ensure the vehicle belongs to the user's company
        },
        skip,
        take: limit,
        orderBy:
            options.sortBy && options.sortOrder
                ? {[options.sortBy]: options.sortOrder}
                : {createdAt: "desc"},
        select: {
            id: true,
            vehicleName: true,
            vehiclePlate: true,
            vehicleChassisNumber: true,
            vehicleModel: true,
            vehicleStatus: true,
            companyId: true,
            mileage: true,
            // serviceTime: true,
            vehicleBrand: true,
            // message: true,

            createdAt: true,
            updatedAt: true,

            order: {
                select: {
                    id: true,
                    createdAt: true,
                },
            },
        },
    });

    const total = await prisma.vehicle.count({
        where: {
            ...whereConditions,
            companyId: companyId, // Ensure the count is also filtered by the user's company
        }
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


    const andConditions: Prisma.VehicleWhereInput[] = [
        {
            vehicleStatus: VehicleStatus.ACTIVE,
        },
    ];

    const whereConditions: Prisma.VehicleWhereInput =
        andConditions.length > 0 ? {AND: andConditions} : {};

    const result = await prisma.vehicle.findMany({
        where: {
            ...whereConditions,
            companyId: companyId, // Ensure the vehicle belongs to the user's company
        },
        orderBy: {createdAt: "desc"},
        skip,
        take: limit,
        select: {
            id: true,
            vehicleName: true,
        },
    });

    const total = await prisma.vehicle.count({
        where: {
            ...whereConditions,
            companyId: companyId, // Ensure the count is also filtered by the user's company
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

const removeVehicleById = async (id: string) => {
    const vehicle = await prisma.vehicle.delete({
        where: {id},
    });
    if (!vehicle) {
        throw new Error("Vehicle not found");
    }
    return vehicle;
};

const statusUpdateForVehicle = async (id: string, status: VehicleStatus) => {
    const vehicle = await prisma.vehicle.update({
        where: {id},
        data: {vehicleStatus: status},
    });
    if (!vehicle) {
        throw new Error("Vehicle not found");
    }
    return vehicle;
};

export const vehicleService = {
    createVehicle,
    updateVehicle,
    getVehicleById,
    getAllFromDB,
    getAllFromDBForDropDown,
    removeVehicleById,
    statusUpdateForVehicle,
};

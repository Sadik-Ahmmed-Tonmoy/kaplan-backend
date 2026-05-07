import {Prisma} from "@prisma/client";
import {paginationHelpers} from "../../../helpars/paginationHelper";
import prisma from "../../../shared/prisma";
import {IPaginationOptions} from "../../interfaces/pagination";
import {TArticle, TArticleFilterRequest} from "./article.interface";
import {articleSearchableFields} from "./article.constant";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
 
const createArticle = async (article: TArticle) => {
    const isCompanyExist = await prisma.cOMPANY.findUnique({
        where: {id: article.companyId},
    });
    if (!isCompanyExist) {
        throw new Error(`Company with ID ${article.companyId} does not exist`);
    }

    const isSupplierExist = await prisma.supplier.findUnique({
        where: {id: article.supplierId},
    });
    if (!isSupplierExist) {
        throw new Error(`Supplier with ID ${article.supplierId} does not exist`);
    }

    const existingArticle = await prisma.article.findFirst({
        where: {
            articleName: article.articleName,
            modelNumber: article.modelNumber,
        },
        include: {
            company: true,
            supplier: true,
        },
    });
    if (existingArticle) {
        throw new Error(
            `Article with name ${article.articleName} and model number ${article.modelNumber} already exists`
        );
    }
    const newArticle = await prisma.article.create({
        data: article,
    });
    return newArticle;
};

const getArticleById = async (id: string) => {
    const article = await prisma.article.findUnique({
        where: {id},
        include: {
            company: true,
            supplier: true,
        },
    });
    if (!article) {
        throw new Error(`Article with id ${id} not found`);
    }
    return article;
};

const getAllArticleBySupplierId = async (
    supplierId: string,
    options: IPaginationOptions
) => {
    const {limit, page, skip} = paginationHelpers.calculatePagination(options);
    const whereConditions: Prisma.articleWhereInput = {
        supplierId,
    };
    const result = await prisma.article.findMany({
        where: whereConditions,
        skip,
        take: limit,
        orderBy:
            options.sortBy && options.sortOrder
                ? {[options.sortBy]: options.sortOrder}
                : {createdAt: "desc"},
        select: {
            id: true,
            articleName: true,
            modelNumber: true,
            inventoryAmount: true,
            grossAmount: true,
            installationTime: true,
            pricePerUnit: true,
            supplier: {
                select: {
                    id: true,
                    supplierCompanyName: true,
                },
            },
            note: true,
        },
    });

    const total = await prisma.article.count({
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

const getAllFromDB = async (
    userId: string,
    filters: TArticleFilterRequest,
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

    const andConditions: Prisma.articleWhereInput[] = [];

    if (searchTerm) {
        andConditions.push({
            OR: articleSearchableFields.map((field) => ({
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

    const whereConditions: Prisma.articleWhereInput =
        andConditions.length > 0 ? {AND: andConditions} : {};

    const result = await prisma.article.findMany({
        where: {
            ...whereConditions,
            companyId: companyId,
        },
        skip,
        take: limit,
        orderBy:
            options.sortBy && options.sortOrder
                ? {[options.sortBy]: options.sortOrder}
                : {createdAt: "desc"},
        include: {
            // company: true,
            supplier: true,
        },
    });

    const total = await prisma.article.count({
        where: {
            ...whereConditions,
            companyId: companyId,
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

const getAllFromDBForDropDown = async (
    userId: string,
    options: IPaginationOptions
) => {
    const {limit, page, skip} = paginationHelpers.calculatePagination(options);

    // No filters applied for dropdown, so whereConditions is an empty object
    const whereConditions = {};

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

    const result = await prisma.article.findMany({
        where: {
            ...whereConditions,
            companyId: companyId, // Filter by the user's company ID
        },
        orderBy: {
            createdAt: "desc",
        },
        skip,
        take: limit,
        select: {
            id: true,
            articleName: true,
        },
    });

    const total = await prisma.article.count({where: whereConditions});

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

const updateArticle = async (id: string, article: Partial<TArticle>) => {
    const updatedArticle = await prisma.article.update({
        where: {id},
        data: article,
    });
    if (!updatedArticle) {
        throw new Error(`Article with id ${id} not found`);
    }
    return updatedArticle;
};

const deleteArticle = async (id: string) => {
    const deletedArticle = await prisma.article.delete({
        where: {id},
    });
    if (!deletedArticle) {
        throw new Error(`Article with id ${id} not found`);
    }
    return deletedArticle;
};

export const articleService = {
    createArticle,
    getArticleById,
    getAllFromDB,
    getAllFromDBForDropDown,
    getAllArticleBySupplierId,
    updateArticle,
    deleteArticle,
};

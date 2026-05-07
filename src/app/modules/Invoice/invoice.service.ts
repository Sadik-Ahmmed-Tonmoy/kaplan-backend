import {IInvoiceData} from "./invoice.validation";
import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";
import {InvoiceStatus, UserRole} from "@prisma/client";
import {generateUniqueProductId} from "../../../helpars/uniqueIdGenerator";
import {paginationHelpers} from "../../../helpars/paginationHelper";
import {endOfMonth, startOfWeek, startOfYear} from "date-fns";

const createInvoice = async (userId: string, payload: IInvoiceData) => {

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

            technician: {
                select: {
                    id: true,
                },
            },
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
            where: {userId: isUserExits.manager?.id},
            select: {
                companyId: true,
            },
        });

        if (!manager) {
            throw new ApiError(httpStatus.NOT_FOUND, "Client or company not found");
        }

        companyId = manager.companyId;
    } else if (isUserExits.role === UserRole.TECHNICIAN) {

        const technician = await prisma.technician.findUnique({
            where: {userId: isUserExits.technician?.id},
            select: {
                companyId: true,
            },
        });

        if (!technician) {
            throw new ApiError(httpStatus.NOT_FOUND, "Client or company not found");
        }

        companyId = technician.companyId;
    }


    const isCompanyExits = await prisma.cOMPANY.findUnique({
        where: {
            id: companyId,
        },
    })

    if (!isCompanyExits) {
        throw new ApiError(httpStatus.NOT_FOUND, "Company not found");
    }

    const getOrder = await prisma.order.findFirst({
        where: {
            generatedOrderId: payload.generatedOrderId,
        },
    })

    if (!getOrder) {
        throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
    }

    const isInvoiceExists = await prisma.invoice.findUnique({
        where: {
            orderId: getOrder.id,
        },
    })

    if (isInvoiceExists) {
        throw new ApiError(httpStatus.BAD_REQUEST, "Invoice already exists for this order");
    }

    const generatedInvoiceId = await generateUniqueProductId("invoice");

    const status = getOrder.isPaid ? InvoiceStatus.PAID : InvoiceStatus.UNPAID;

    const subtotal = payload.items.reduce((acc: any, item: any) => acc + (item.quantity * item.unitPrice), 0);
    const totalDiscount = payload.items.reduce((acc: any, item: any) => acc + (item.discount || 0), 0);
    const totalTax = payload.items.reduce((acc: any, item: any) => acc + (item.tax || 0), 0);
    const totalAmount = subtotal - totalDiscount + totalTax;

    const invoice = await prisma.invoice.create({
        data: {
            items: payload.items,
            subtotal,
            totalDiscount,
            totalTax,
            totalAmount,
            customerName: payload.customerName,
            customerEmail: payload.customerEmail,
            customerPhone: payload.customerPhone,
            customerAddress: payload.customerAddress,
            dueDate: payload.dueDate,
            fileUrl: payload.fileUrl,
            orderId: getOrder.id,
            companyId: isCompanyExits.id,
            generatedInvoiceId,
            status
        },
    });

    return invoice;

}

const getInvoiceById = async (invoiceId: string) => {


    const isInvoiceExists = await prisma.invoice.findUnique({
        where: {
            id: invoiceId,
        },
        include: {
            order: {
                select: {
                    id: true,
                    generatedOrderId: true,
                    service: {
                        select: {
                            serviceName: true,
                        },
                    }
                },
            },
        },
    })

    if (!isInvoiceExists) {
        throw new ApiError(httpStatus.NOT_FOUND, "Invoice not found");
    }

    return isInvoiceExists;
}

const updateInvoice = async (userId: string, invoiceId: string, payload: IInvoiceData) => {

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

            technician: {
                select: {
                    id: true,
                },
            },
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
            where: {userId: isUserExits.manager?.id},
            select: {
                companyId: true,
            },
        });

        if (!manager) {
            throw new ApiError(httpStatus.NOT_FOUND, "Client or company not found");
        }

        companyId = manager.companyId;
    } else if (isUserExits.role === UserRole.TECHNICIAN) {

        const technician = await prisma.technician.findUnique({
            where: {userId: isUserExits.technician?.id},
            select: {
                companyId: true,
            },
        });

        if (!technician) {
            throw new ApiError(httpStatus.NOT_FOUND, "Client or company not found");
        }

        companyId = technician.companyId;
    }


    const isCompanyExits = await prisma.cOMPANY.findUnique({
        where: {
            id: companyId,
        },
    })

    if (!isCompanyExits) {
        throw new ApiError(httpStatus.NOT_FOUND, "Company not found");
    }

    const isInvoiceExists = await prisma.invoice.findUnique({
        where: {
            id: invoiceId,
        },
    })

    if (!isInvoiceExists) {
        throw new ApiError(httpStatus.NOT_FOUND, "Invoice not found");
    }

    let getOrder: any;

    if (payload.generatedOrderId) {

        getOrder = await prisma.order.findFirst({
            where: {
                generatedOrderId: payload.generatedOrderId,
            },
        })

        if (!getOrder) {
            throw new ApiError(httpStatus.NOT_FOUND, "Order not found");
        }

        const isInvoiceExists = await prisma.invoice.findFirst({
            where: {
                id: {
                    not: invoiceId
                },
                orderId: getOrder.id,

            },
        })

        if (isInvoiceExists) {
            throw new ApiError(httpStatus.BAD_REQUEST, "Invoice already exists for this order");
        }

    }

    const subtotal = payload.items.reduce((acc: any, item: any) => acc + (item.quantity * item.unitPrice), 0);
    const totalDiscount = payload.items.reduce((acc: any, item: any) => acc + (item.discount || 0), 0);
    const totalTax = payload.items.reduce((acc: any, item: any) => acc + (item.tax || 0), 0);
    const totalAmount = subtotal - totalDiscount + totalTax;


    const invoice = await prisma.invoice.update({
        where: {
            id: invoiceId,
        },
        data: {
            items: payload.items || isInvoiceExists.items,
            subtotal: subtotal || isInvoiceExists.subtotal,
            totalDiscount: totalDiscount || isInvoiceExists.totalDiscount,
            totalTax: totalTax || isInvoiceExists.totalTax,
            totalAmount: totalAmount || isInvoiceExists.totalAmount,
            customerName: payload.customerName || isInvoiceExists.customerName,
            customerEmail: payload.customerEmail || isInvoiceExists.customerEmail,
            customerPhone: payload.customerPhone || isInvoiceExists.customerPhone,
            customerAddress: payload.customerAddress || isInvoiceExists.customerAddress,
            dueDate: payload.dueDate || isInvoiceExists.dueDate,
            fileUrl: payload.fileUrl || isInvoiceExists.fileUrl,
            orderId: getOrder?.id || isInvoiceExists.orderId,
            status: getOrder?.status || isInvoiceExists.status,
        },
    });

    return invoice;

}


const getAllInvoice = async (
    userId: string,
    filters: {
        searchTerm?: string;
        page: number;
        limit: number;
        orderBy?: "asc" | "desc";
    }
) => {
    const {page, limit, skip} = paginationHelpers.calculatePagination(filters);

    const isUserExits = await prisma.user.findUnique({
        where: {id: userId},
        select: {
            role: true,
            company_admin: {select: {id: true}},
            manager: {select: {id: true}},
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
            where: {userId: isUserExits.manager?.id},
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
    if (filters.searchTerm) {
        whereCondition.OR = [
            {generatedInvoiceId: {equals: filters.searchTerm}},
        ];
    }


    // Add date filter

    const total = await prisma.invoice.count({where: whereCondition});

    const allServers = await prisma.invoice.findMany({
        where: whereCondition,
        orderBy: {createdAt: filters.orderBy || "desc"},
        select: {
            id: true,
            order: {
                select: {
                    id: true,
                    generatedOrderId: true,
                    service: {
                        select: {
                            serviceName: true,
                        },
                    }
                },
            },
            fileUrl: true,
            customerName: true,
            status: true,
            generatedInvoiceId: true,
            totalAmount: true,
            dueDate: true,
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

const deleteInvoice = async (invoiceId: string) => {
    const isInvoiceExists = await prisma.invoice.findUnique({
        where: {
            id: invoiceId,
        },
    })

    if (!isInvoiceExists) {
        throw new ApiError(httpStatus.NOT_FOUND, "Invoice not found");
    }

    const invoice = await prisma.invoice.delete({
        where: {
            id: invoiceId,
        },
    });

    return invoice;
}


export const invoiceService = {
    createInvoice,
    getAllInvoice,
    updateInvoice,
    deleteInvoice,
    getInvoiceById
}
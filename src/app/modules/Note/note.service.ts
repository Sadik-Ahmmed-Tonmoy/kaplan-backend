import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";
import {NoteStatus, NotificationType, UserRole} from "@prisma/client";
import {paginationHelpers} from "../../../helpars/paginationHelper";
import {startOfWeek, startOfMonth, endOfMonth, startOfYear} from "date-fns";

const createNote = async (
    userId: string,
    payload: {
        title: string;
        notes: string;
        date: Date;
        timeFrame: string;
        technicianId: string;
    }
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

    const existingTechnician = await prisma.technician.findUnique({
        where: {id: payload.technicianId},
    });

    if (!existingTechnician) {
        throw new ApiError(httpStatus.NOT_FOUND, "Technician not found");
    }

    const newNote = await prisma.$transaction(async (tx) => {
        const note = await tx.notes.create({
            data: {
                companyId: companyId as string,
                ...payload,
            },
        });
        await tx.notifications.create({
            data: {
                title: "New Note For You",
                technicianId: note.technicianId,
                notificationType: NotificationType.NOTE,
                objectId: note.id,
            }
        })

        return note

    })


    return newNote;
};

const getAllNotes = async (
    userId: string,
    filters: {
        searchTerm?: string;
        page: number;
        limit: number;
        dateFilter?: "week" | "month" | "year";
        month?: number; // 1 to 12
        year?: number; // full year like 2023
        technicianId?: string;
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
            where: {id: isUserExits.manager?.id},
            select: {
                companyId: true,
            },
        });

        if (!manager) {
            throw new ApiError(httpStatus.NOT_FOUND, "Manager not found");
        }

        companyId = manager.companyId;
    }

    const whereCondition: any = {
        companyId,
    };

    // Add searchTerm filter
    if (filters.searchTerm) {
        whereCondition.OR = [
            {title: {contains: filters.searchTerm, mode: "insensitive"}},
            {notes: {contains: filters.searchTerm, mode: "insensitive"}},
        ];
    }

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
                startDate = startOfWeek(now, {weekStartsOn: 1});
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

    const total = await prisma.notes.count({where: whereCondition});
 
    const allServers = await prisma.notes.findMany({
        where: whereCondition,
        orderBy: {createdAt: "desc"},
        select: {
            id: true,
            title: true,
            notes: true,
            date: true,
            status: true,
            timeFrame: true,
            createdAt: true,
            technician: {
                select: {
                    id: true,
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

const updateNote = async (
    noteId: string,
    payload: {
        title?: string;
        notes?: string;
        date?: Date;
        timeFrame?: string;
        status?: NoteStatus;
    }
) => {
    const isNoteExits = await prisma.notes.findUnique({
        where: {id: noteId},
    });
    if (!isNoteExits) {
        throw new ApiError(httpStatus.NOT_FOUND, "Note not found");
    }
    const updatedNote = await prisma.notes.update({
        where: {id: noteId},
        data: {
            ...payload,
        },
    });
    return updatedNote;
};

const deleteNote = async (noteId: string) => {
    const isNoteExits = await prisma.notes.findUnique({
        where: {id: noteId},
    });
    if (!isNoteExits) {
        throw new ApiError(httpStatus.NOT_FOUND, "Note not found");
    }
    await prisma.notes.delete({
        where: {id: noteId},
    });
};

const getSingleNote = async (noteId: string) => {
    const isNoteExits = await prisma.notes.findUnique({
        where: {id: noteId},
        select: {
            id: true,
            title: true,
            notes: true,
            date: true,
            timeFrame: true,
            status: true,
        }
    });
    if (!isNoteExits) {
        throw new ApiError(httpStatus.NOT_FOUND, "Note not found");
    }

    return isNoteExits;
};

export const noteService = {
    createNote,
    getAllNotes,
    updateNote,
    deleteNote,
    getSingleNote,
};

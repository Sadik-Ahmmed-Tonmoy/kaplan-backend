import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";
import {MeetingStatus, NoteStatus, NotificationType, UserRole} from "@prisma/client";
import {paginationHelpers} from "../../../helpars/paginationHelper";
import {endOfMonth, startOfWeek, startOfYear} from "date-fns";

const createMeeting = async (
    userId: string,
    payload: {
        title: string;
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


    const newMeeting = await prisma.$transaction(async (tx) => {

        const meeting = await prisma.meeting.create({
            data: {
                companyId: companyId as string,
                ...payload,
            },
        });

        await tx.notifications.create({
            data: {
                title: "New Meeting Scheduled",
                technicianId: meeting.technicianId,
                notificationType: NotificationType.MEETING,
                objectId: meeting.id,
            }
        })

        return meeting

    })

    return newMeeting;
};

const getMeetings = async (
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
            throw new ApiError(httpStatus.NOT_FOUND, "Client or company not found");
        }

        companyId = manager.companyId;
    }

    const whereCondition: any = {
        companyId,
    };

    if (filters.searchTerm) {
        whereCondition.OR = [
            {title: {contains: filters.searchTerm, mode: "insensitive"}},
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

    const total = await prisma.meeting.count({where: whereCondition});

    let allServers = await prisma.meeting.findMany({
        where: whereCondition,

        orderBy: {createdAt: "desc"},
        select: {
            id: true,
            title: true,
            timeFrame: true,
            status: true,
            date: true,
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

const updateMeetings = async (
    meetingId: string,
    payload: {
        title?: string;
        date?: Date;
        timeFrame?: string;
        status?: MeetingStatus;
    }
) => {
    const isNoteExits = await prisma.meeting.findUnique({
        where: {id: meetingId},
    });
    if (!isNoteExits) {
        throw new ApiError(httpStatus.NOT_FOUND, "Meeting not found");
    }
    const updatedNote = await prisma.meeting.update({
        where: {id: meetingId},
        data: {
            ...payload,
        },
    });
    return updatedNote;
};

const deleteMeeting = async (meetingId: string) => {
    const isMeetingExits = await prisma.meeting.findUnique({
        where: {id: meetingId},
    });
    if (!isMeetingExits) {
        throw new ApiError(httpStatus.NOT_FOUND, "Meeting not found");
    }
    await prisma.meeting.delete({
        where: {id: meetingId},
    });
};

const getSingleMeeting = async (meetingId: string) => {
    const isMeetingExits = await prisma.meeting.findUnique({
        where: {id: meetingId},
        select: {
            id: true,
            title: true,
            date: true,
            timeFrame: true,
            status: true,
            
        }
    });
    if (!isMeetingExits) {
        throw new ApiError(httpStatus.NOT_FOUND, "Meeting not found");
    }

    return isMeetingExits;
};

export const meetingService = {
    createMeeting,
    getMeetings,
    updateMeetings,
    deleteMeeting,
    getSingleMeeting
};

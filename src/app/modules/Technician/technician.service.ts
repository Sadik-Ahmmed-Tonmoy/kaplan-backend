import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import httpStatus from "http-status";
import {OrderStatus, TechnicianStatus} from "@prisma/client";
import {paginationHelpers} from "../../../helpars/paginationHelper";
import {endOfMonth} from "date-fns";

const getTechnician = async (userId: string) => {
    const technician = await prisma.user.findUnique({
        where: {id: userId},
        select: {
            technician: {
                select: {
                    id: true,
                    name: true
                }
            }
        }
    });

    if (!technician) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Technician not found');
    }

    return technician;
}


const getTechnicianJobStatus = async (userId: string) => {

    const getTechnicianId = await prisma.technician.findUnique({
        where: {userId: userId},
        select: {id: true}
    })

    if (!getTechnicianId) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Technician not found');
    }

    const getCompletedJobsCount = await prisma.order.count({
        where: {
            technicianId: getTechnicianId.id,
            orderStatus: OrderStatus.COMPLETED
        }
    })

    const getPendingJobsCount = await prisma.order.count({
        where: {
            technicianId: getTechnicianId.id,
            orderStatus: OrderStatus.PENDING
        }
    })

    const totalOrders = await prisma.order.count();

    const nonWarrantyClaimOrders = await prisma.order.count({
        where: {
            orderStatus: {
                not: OrderStatus.WARRANTY_CLAIM,
            },
        },
    });

    // const getPercentageOfTheNonWarrantyClaimJobs = totalOrders === 0 ? 0 : (nonWarrantyClaimOrders / getCompletedJobsCount) * 100;
    const getPercentageOfTheNonWarrantyClaimJobs = getCompletedJobsCount === 0 ? 0 : (nonWarrantyClaimOrders / totalOrders) * 100;

    return {
        completedJobs: getCompletedJobsCount.toFixed(2),
        pendingJobs: getPendingJobsCount.toFixed(2),
        percentageOfNonWarrantyClaimJobs: getPercentageOfTheNonWarrantyClaimJobs.toFixed(2)
    }
}

const changeTechnicianStatus = async (technicianId: string, status: TechnicianStatus) => {
    const isTechnicianExists = await prisma.technician.findUnique({
        where: {id: technicianId},
    })

    if (!isTechnicianExists) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Technician not found');
    }

    if (status === TechnicianStatus.SICK_LEAVE) {

        await prisma.$transaction(async (tx) => {

            await tx.technician.update({
                where: {id: technicianId},
                data: {status}
            })

            const isSickLeaveExists = await tx.countSickAndCasualLeave.findUnique({
                where: {technicianId: technicianId}
            })

            if (isSickLeaveExists) {
                await tx.countSickAndCasualLeave.update({
                    where: {technicianId: technicianId},
                    data: {
                        sickLeaveCount: {
                            increment: 1
                        }
                    }
                })
            } else {
                await tx.countSickAndCasualLeave.create({
                    data: {
                        technicianId: technicianId,
                        sickLeaveCount: 1
                    }
                })
            }

            await prisma.sickLeave.create({
                data: {
                    technicianId: technicianId,
                }
            })


        })

        return
    }

    if (status === TechnicianStatus.CASUAL_LEAVE) {

        await prisma.$transaction(async (tx) => {

            await tx.technician.update({
                where: {id: technicianId},
                data: {status}
            })

            const isSickLeaveExists = await tx.countSickAndCasualLeave.findUnique({
                where: {technicianId: technicianId}
            })

            if (isSickLeaveExists) {
                await tx.countSickAndCasualLeave.update({
                    where: {technicianId: technicianId},
                    data: {
                        casualLeaveCount: {
                            increment: 1
                        }
                    }
                })
            } else {
                await tx.countSickAndCasualLeave.create({
                    data: {
                        technicianId: technicianId,
                        casualLeaveCount: 1
                    }
                })
            }

            await prisma.casualLeave.create({
                data: {
                    technicianId: technicianId,
                }
            })


        })

        return
    }

    if (status === TechnicianStatus.VACATION) {

        await prisma.$transaction(async (tx) => {

            await tx.technician.update({
                where: {id: technicianId},
                data: {status}
            })

            await prisma.vacation.create({
                data: {
                    technicianId: technicianId,
                }
            })


        })

        return
    }


    await prisma.technician.update({
        where: {id: technicianId},
        data: {status}
    })
}

const getTechnicianSickAndCasualLeaveCount = async (technicianId: string) => {

    const isTechnicianExists = await prisma.technician.findUnique({
        where: {userId: technicianId},
    })

    if (!isTechnicianExists) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Technician not found');
    }

    const getTechnicianSickLeaveCount = await prisma.countSickAndCasualLeave.findUnique({
        where: {technicianId: isTechnicianExists.id},
        select: {
            sickLeaveCount: true,
            casualLeaveCount: true
        }
    })

    const getWarrantyClaimJobsCount = await prisma.order.count({
        where: {
            technicianId: isTechnicianExists.id,
            orderStatus: OrderStatus.WARRANTY_CLAIM
        }
    })

    return {
        sickLeaveCount: getTechnicianSickLeaveCount?.sickLeaveCount || 0,
        casualLeaveCount: getTechnicianSickLeaveCount?.casualLeaveCount || 0,
        warrantyClaimJobs: getWarrantyClaimJobsCount
    }
}

const getTodayJobs = async (userId: string, filter: {
    page: number,
    limit: number,
}) => {

    const getTechnicianId = await prisma.technician.findUnique({
        where: {userId: userId},
        select: {id: true}
    })

    if (!getTechnicianId) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Technician not found');
    }

    const {page, limit, skip} = paginationHelpers.calculatePagination(filter);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const whereCondition: any = {
        technicianId: getTechnicianId.id,
        createdAt: {
            gte: today
        }
    };

    const total = await prisma.order.count({where: whereCondition});


    const jobs = await prisma.order.findMany({
        where: whereCondition,
        orderBy: {createdAt: 'desc'},
        select: {
            id: true,
            customer: {
                select: {
                    customerName: true
                }
            },
            service: {
                select: {
                    serviceName: true
                }
            },
            generatedOrderId: true,
            date: true,
            orderStatus: true,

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
        data: jobs,
    };

}

const getJobDetailsById = async (jobId: string) => {

    const isJobExists = await prisma.order.findUnique({
        where: {id: jobId},
        select: {
            id: true,
            generatedOrderId: true,
            orderStatus: true,
            date: true,
            updatedAt: true,
            source: true,
            price: true,
            customer: {
                select: {
                    id: true,
                    customerName: true,
                    customerType: true,
                    customerPhone: true,
                    customerEmail: true,
                    customerAddress: true,
                    customerNotes: true,
                }
            },
            vehicle: {
                select: {
                    id: true,
                    vehicleBrand: true,
                    vehicleModel: true,
                    vehiclePlate: true,
                    mileage: true,
                    vehicleChassisNumber: true,
                }
            },
            warrantyClaim: {
                select: {
                    orderId: true,
                    reason: true,
                    createdAt: true
                }
            },
            service: {
                select: {
                    id: true,
                    serviceName: true,
                    _count: {
                        select: {
                            order: true
                        }
                    },
                    servicePrice: true,
                    serviceDescription: true,
                    estimatedTime: true,
                }
            },
            technician: {
                select: {
                    id: true,
                    name: true
                }
            },
            startTime: true,
            endTime: true,
            damageImages: true,
            article: {
                select: {
                    id: true,
                    articleName: true,
                }
            }
        }
    })

    if (!isJobExists) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Job not found');
    }

    const totalWarrantyClaim = isJobExists.warrantyClaim.length

    const {warrantyClaim, ...jobDetails} = isJobExists;

    const bgw = {jobDetails, totalWarrantyClaim}

    return bgw;
}

const getWarrantyClaimNotes = async (orderId: string, filter: {
    page: number,
    limit: number,
}) => {
    const isOrderExists = await prisma.order.findUnique({
        where: {id: orderId},
    })

    if (!isOrderExists) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Order not found');
    }

    const {page, limit, skip} = paginationHelpers.calculatePagination(filter);

    const whereCondition: any = {
        orderId,
    };

    const total = await prisma.warrantyClaim.count({where: whereCondition});


    const jobs = await prisma.warrantyClaim.findMany({
        where: whereCondition,
        orderBy: {createdAt: 'desc'},
        select: {
            // orderId: true,
            reason: true,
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
        data: jobs,
    };

}

const getCalendarSummary = async (
    month: string,
    userId: string,
    search?: string,
    type?: string // 'jobs' | 'notes-meetings' | undefined
) => {
    const getTechnicianId = await prisma.technician.findUnique({
        where: {userId: userId},
        select: {id: true}
    });

    if (!getTechnicianId) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Technician not found');
    }

    const start = new Date(`${month}-01`);
    const end = endOfMonth(start);

    let jobs: any[] = [],
        notes: any[] = [],
        meetings: any[] = [];

    const technicianId = getTechnicianId.id;

    if (type === 'jobs' || !type) {
        jobs = await prisma.order.findMany({
            where: {
                date: {gte: start, lte: end},
                technicianId,
                ...(search ? {generatedOrderId: {contains: search, mode: 'insensitive'}} : {})
            },
            select: {
                id: true,
                customer: {
                    select: {
                        customerName: true
                    }
                },
                service: {
                    select: {
                        serviceName: true
                    }
                },
                generatedOrderId: true,
                date: true,
                orderStatus: true,

            }
        });
    }

    if (type === 'notes-meetings' || !type) {
        [notes, meetings] = await Promise.all([
            prisma.notes.findMany({
                where: {
                    date: {gte: start, lte: end},
                    technicianId,
                    ...(search ? {title: {contains: search, mode: 'insensitive'}} : {})
                },
                select: {
                    id: true,
                    title: true,
                    notes: true,
                    date: true,
                    timeFrame: true,
                    status: true,
                }
            }),
            prisma.meeting.findMany({
                where: {
                    date: {gte: start, lte: end},
                    technicianId,
                    ...(search ? {title: {contains: search, mode: 'insensitive'}} : {})
                },
                select: {
                    id: true,
                    title: true,
                    date: true,
                    timeFrame: true,
                    status: true,
                }
            })
        ]);
    }

    return {
        ...(type === 'jobs' || !type
            ? {
                totalJobs: jobs.length,
                jobs: jobs.map(job => ({
                    id: job.id,
                    customerName: job.customer.customerName,
                    serviceName: job.service.serviceName,
                    generatedOrderId: job.generatedOrderId,
                    date: job.date,
                    orderStatus: job.orderStatus,
                }))
            }
            : {}),
        ...(type === 'notes-meetings' || !type
            ? {
                totalNotes: notes.length,
                notes: notes.map(note => ({
                    id: note.id,
                    title: note.title,
                    timeFrame: note.timeFrame,
                    notes: note.notes,
                    date: note.date,
                    status: note.status
                })),
                totalMeetings: meetings.length,
                meetings: meetings.map(meeting => ({
                    id: meeting.id,
                    title: meeting.title,
                    timeFrame: meeting.timeFrame,
                    date: meeting.date,
                    status: meeting.status
                }))
            }
            : {})
    };
};


const getFlatCalendarDaySummary = async (
    dateStr: string,
    userId: string,
    search?: string
) => {

    const getTechnicianId = await prisma.technician.findUnique({
        where: {userId: userId},
        select: {id: true}
    })

    if (!getTechnicianId) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Technician not found');
    }

    const date = new Date(dateStr);
    const nextDay = new Date(date);
    nextDay.setDate(date.getDate() + 1);

    const [jobs, notes, meetings] = await Promise.all([
        prisma.order.findMany({
            where: {
                date: {gte: date, lt: nextDay},
                technicianId: getTechnicianId.id,
                ...(search ? {generatedOrderId: {contains: search, mode: 'insensitive'}} : {})
            },
            select: {
                id: true,
                generatedOrderId: true,
                date: true
            }
        }),

        prisma.notes.findMany({
            where: {
                date: {gte: date, lt: nextDay},
                technicianId: getTechnicianId.id,
                ...(search ? {title: {contains: search, mode: 'insensitive'}} : {})
            },
            select: {
                id: true,
                title: true,
                timeFrame: true,
                date: true
            }
        }),

        prisma.meeting.findMany({
            where: {
                date: {gte: date, lt: nextDay},
                technicianId: getTechnicianId.id,
                ...(search ? {title: {contains: search, mode: 'insensitive'}} : {})
            },
            select: {
                id: true,
                title: true,
                timeFrame: true,
                date: true
            }
        })
    ]);

    return {
        totalJobs: jobs.length,
        jobs: jobs.map(job => ({
            id: job.id,
            generatedOrderId: job.generatedOrderId,
            date: job.date
        })),
        totalNotes: notes.length,
        notes: notes.map(note => ({
            id: note.id,
            title: note.title,
            timeFrame: note.timeFrame,
            date: note.date
        })),
        totalMeetings: meetings.length,
        meetings: meetings.map(meeting => ({
            id: meeting.id,
            title: meeting.title,
            timeFrame: meeting.timeFrame,
            date: meeting.date
        }))
    };
};

const getPerDayJobNotesAndMeetings = async (
    userId: string,
    notes?: string[],
    meetings?: string[],
    jobs?: string[]
) => {
    const getTechnicianId = await prisma.technician.findUnique({
        where: {userId},
        select: {id: true}
    });

    if (!getTechnicianId) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Technician not found');
    }

    const technicianId = getTechnicianId.id;

    let jobsDetails: any = [];
    let notesDetails: any = [];
    let meetingsDetails: any = [];

    if (jobs && jobs.length > 0) {
        jobsDetails = await Promise.all(
            jobs.map(async (jobId: any) => {
                return await prisma.order.findUnique({
                    where: {id: jobId.id},
                    select: {
                        customer: {
                            select: {
                                customerName: true
                            }
                        },
                        service: {
                            select: {
                                serviceName: true
                            }
                        },
                        generatedOrderId: true,
                        date: true,
                        orderStatus: true,

                    }
                });
            })
        );
    }

    if (notes && notes.length > 0) {
        notesDetails = await Promise.all(
            notes.map(async (noteId: any) => {
                return await prisma.notes.findUnique({
                    where: {id: noteId.id},
                    select: {
                        id: true,
                        title: true,
                        notes: true,
                        date: true,
                        timeFrame: true,
                        status: true,
                    }
                });
            })
        );
    }

    if (meetings && meetings.length > 0) {
        meetingsDetails = await Promise.all(
            meetings.map(async (meetingId: any) => {
                return await prisma.meeting.findUnique({
                    where: {id: meetingId.id},
                    select: {
                        id: true,
                        title: true,
                        date: true,
                        timeFrame: true,
                        status: true,
                    }
                });
            })
        );
    }

    return {
        jobs: jobsDetails,
        notes: notesDetails,
        meetings: meetingsDetails
    };
};


const getNotification = async (userId: string, filter: {
    page: number,
    limit: number,
}) => {

    const getTechnicianId = await prisma.technician.findUnique({
        where: {userId: userId},
        select: {id: true}
    })

    if (!getTechnicianId) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Technician not found');
    }

    const {page, limit, skip} = paginationHelpers.calculatePagination(filter);


    const whereCondition: any = {
        technicianId: getTechnicianId.id,
    };

    const total = await prisma.notifications.count({where: whereCondition});


    const jobs = await prisma.notifications.findMany({
        where: whereCondition,
        orderBy: {createdAt: 'desc'},
        select: {
            id: true,
            title: true,
            message: true,
            notificationType: true,
            objectId: true,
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
        data: jobs,
    };

}

const GetTechnicianProfile = async (technicianId: string) => {
    const isTechnicianExists = await prisma.technician.findUnique({
        where: {id: technicianId},
        select: {
            id: true,
            name: true,
            phone: true,
            status: true,
            createdAt: true,
            user: {
                select: {
                    email: true,
                }
            },
            address: true,
            SocialInsuranceNumber: true,
            joiningDate: true,
            workSchedule: true,
            notes: true
        }
    })

    if (!isTechnicianExists) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Technician not found');
    }

    return isTechnicianExists
}


const getTechnicianProfileCalendarSummary = async (
    month: string,
    technicianId: string,
) => {
    const getTechnicianId = await prisma.technician.findUnique({
        where: {id: technicianId},
        select: {id: true}
    });

    if (!getTechnicianId) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Technician not found');
    }

    const start = new Date(`${month}-01`);
    const end = endOfMonth(start);

    // let jobs: any[] = [],
    //     notes: any[] = [],
    //     meetings: any[] = [];


    const jobs = await prisma.order.findMany({
        where: {
            date: {gte: start, lte: end},
            technicianId,
        },
        select: {
            id: true,
            customer: {
                select: {
                    customerName: true
                }
            },
            service: {
                select: {
                    serviceName: true
                }
            },
            generatedOrderId: true,
            date: true,
            orderStatus: true,

        }
    });

    const sickLeave = await prisma.sickLeave.findMany({
        where: {
            createdAt: {gte: start, lte: end},
            technicianId,
        },
        select: {
            id: true,
            createdAt: true
        }
    })

    const vacation = await prisma.vacation.findMany({
        where: {
            createdAt: {gte: start, lte: end},
            technicianId,
        },
        select: {
            id: true,
            createdAt: true
        }
    })


    return {
        ...(jobs
            ? {
                totalJobs: jobs.length,
                jobs: jobs.map(job => ({
                    id: job.id,
                    customerName: job.customer.customerName,
                    serviceName: job.service.serviceName,
                    generatedOrderId: job.generatedOrderId,
                    date: job.date.toISOString().split('T')[0],
                    orderStatus: job.orderStatus,
                }))
            }
            : {}),

        ...(sickLeave
            ? {
                sickLeave: sickLeave.map(sick => ({
                    id: sick.id,
                    date: sick.createdAt.toISOString().split('T')[0] // Format date to YYYY-MM-DD
                }))
            }
            : {}),

        ...(vacation
            ? {
                vacation: vacation.map(vacation => ({
                    id: vacation.id,
                    date: vacation.createdAt.toISOString().split('T')[0] // Format date to YYYY-MM-DD
                }))
            }
            : {}),
    };
};


export const technicianService = {
    getTechnician,
    getTechnicianJobStatus,
    changeTechnicianStatus,
    getTechnicianSickAndCasualLeaveCount,
    getTodayJobs,
    getJobDetailsById,
    getWarrantyClaimNotes,
    getCalendarSummary,
    getFlatCalendarDaySummary,
    getPerDayJobNotesAndMeetings,
    getNotification,
    GetTechnicianProfile,
    getTechnicianProfileCalendarSummary
}
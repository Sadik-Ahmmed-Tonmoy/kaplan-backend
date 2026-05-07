import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors";
import prisma from "../../../shared/prisma";
import { IMessageFilterRequest, TMessage } from "./message.interface";
import { IPaginationOptions } from "../../interfaces/pagination";
import { paginationHelpers } from "../../../helpars/paginationHelper";
import { MessageStatus, Prisma } from "@prisma/client";
import { messageSearchableFields } from "./message.constant";
import emailSender from "../../../helpars/emailSender/emailSender";

const sendMessage = async (payload: TMessage) => {
  const message = await prisma.message.create({
    data: payload,
  });
  return message;
};

const getMessageById = async (id: string) => {
  const message = await prisma.message.findUnique({
    where: { id },
  });
  if (!message) {
    throw new ApiError(httpStatus.NOT_FOUND, `Message with id ${id} not found`);
  }
  return message;
};

const getAllFromDB = async (
  filters: IMessageFilterRequest,
  options: IPaginationOptions
) => {
  const { limit, page, skip } = paginationHelpers.calculatePagination(options);
  const { searchTerm, ...filterData } = filters;

  const andConditions: Prisma.MessageWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: messageSearchableFields.map((field) => ({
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

  const whereConditions: Prisma.MessageWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const result = await prisma.message.findMany({
    where: whereConditions,
    skip,
    take: limit,
    orderBy:
      options.sortBy && options.sortOrder
        ? { [options.sortBy]: options.sortOrder }
        : { createdAt: "desc" },
  });

  const total = await prisma.message.count({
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

const removeMessageById = async (id: string) => {
  const message = await prisma.message.delete({
    where: { id },
  });
  if (!message) {
    throw new ApiError(httpStatus.NOT_FOUND, `Message with id ${id} not found`);
  }
  return message;
};

const statusUpdateForMessage = async (id: string, status: MessageStatus) => {
  const updatedMessage = await prisma.message.update({
    where: { id },
    data: { status },
  });

  if (!updatedMessage) {
    throw new ApiError(httpStatus.NOT_FOUND, `Message with id ${id} not found`);
  }

  return updatedMessage;
};

const replyToMessage = async (id: string, reply: string) => {
  const updatedMessage = await prisma.message.update({
    where: { id },
    data: {
      status: MessageStatus.RESOLVED,
    },
  });

  if (!updatedMessage) {
    throw new ApiError(httpStatus.NOT_FOUND, `Message with id ${id} not found`);
  }

  // Send email to the user with the reply
  await emailSender(
    "Reply to your message",
    updatedMessage.email,
    `<p>Dear ${updatedMessage.fullName},</p>
     <p>Your message has been replied to. Here is the reply:</p>
     <p>${reply}</p>
     <p>Thank you!</p>`
  );

  return updatedMessage;
};

export const MessageService = {
  sendMessage,
  getMessageById,
  getAllFromDB,
  removeMessageById,
  statusUpdateForMessage,
  replyToMessage,
};

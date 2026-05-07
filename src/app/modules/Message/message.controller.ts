import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import { MessageService } from "./message.service";
import pick from "../../../shared/pick";
import { messageFilterableFields } from "./message.constant";

const sendMessage = catchAsync(async (req, res) => {
  const message = await MessageService.sendMessage(req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Message sent successfully",
    data: message,
  });
});

const getMessageById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const message = await MessageService.getMessageById(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Message retrieved successfully",
    data: message,
  });
});

const getAllMessages = catchAsync(async (req, res) => {
  const filters = pick(req.query, messageFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await MessageService.getAllFromDB(filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Messages retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const removeMessageById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const message = await MessageService.removeMessageById(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Message deleted successfully",
    data: message,
  });
});

const statusUpdateForMessage = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const updatedMessage = await MessageService.statusUpdateForMessage(
    id,
    status
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Message status updated successfully",
    data: updatedMessage,
  });
});

const replyToMessage = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { reply } = req.body;
  const updatedMessage = await MessageService.replyToMessage(id, reply);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Message replied successfully",
    data: updatedMessage,
  });
});

export const MessageController = {
  sendMessage,
  getMessageById,
  getAllMessages,
  removeMessageById,
  statusUpdateForMessage,
  replyToMessage,
};

// const sendMessage = catchAsync(async (req, res) => {
//   const message = await MessageService.sendMessage(req.body);
//   sendResponse(res, {
//     statusCode: httpStatus.OK,
//     success: true,
//     message: "Message sent successfully",
//     data: message,
//   });
// });

import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import { OrderService } from "./order.service";
import pick from "../../../shared/pick";
import { orderFilterableFields } from "./order.constant";
import ApiError from "../../../errors/ApiErrors";
import { OrderValidation } from "./order.validation";
import { Request, Response } from "express";
import { noteService } from "../Note/note.service";

const createOrder = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const files = req.files as Express.Multer.File[];
  if (!files || files.length === 0) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "At least one image is required"
    );
  }
  const imageUrls = await Promise.all(
    files.map(async (file) => {
      const imageUrl = `${process.env.BACKEND_IMAGE_URL}/order/${file.filename}`;
      return imageUrl;
    })
  );

  const parseData = req.body.data && JSON.parse(req.body.data);

  const data = {
    damageImages: imageUrls,
    ...parseData,
  };

  const validationResult =
    OrderValidation.createOrderValidationSchema.safeParse(data);
  if (!validationResult.success) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: "Validation Error",
      errors: validationResult.error.errors,
    });
  }

  const order = await OrderService.createOrder(data, userId);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Order created successfully",
    data: order,
  });
});

const updateOrder = catchAsync(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const parseData = req.body.data && JSON.parse(req.body.data);

  const { damageImages, ...rest } = parseData;

  const files = req.files as Express.Multer.File[];

  if (
    (!files || files.length === 0) &&
    (!damageImages || damageImages.length === 0)
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "At least one image is required"
    );
  }

  const imageUrls = await Promise.all(
    files.map(async (file) => {
      const imageUrl = `${process.env.BACKEND_IMAGE_URL}/order/${file.filename}`;
      return imageUrl;
    })
  );

  const data = {
    damageImages: [
      ...imageUrls,
      ...(Array.isArray(parseData?.damageImages) &&
      parseData.damageImages.length > 0
        ? parseData.damageImages
        : []),
    ],
    ...rest,
  };

  // const data = {
  //   damageImages: [...imageUrls, ...parseData?.damageImages],
  //   ...rest,
  // };

  const validationResult =
    OrderValidation.updateOrderValidationSchema.safeParse(data);
  if (!validationResult.success) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: "Validation Error",
      errors: validationResult.error.errors,
    });
  }

  const updatedOrder = await OrderService.updateOrder(id, data, userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order updated successfully",
    data: updatedOrder,
  });
});

const getOrderById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const order = await OrderService.getOrderById(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order retrieved successfully",
    data: order,
  });
});

const getAllOrdersByCustomerId = catchAsync(async (req, res) => {
  const { customerId } = req.params;
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await OrderService.getAllOrdersByCustomerId(
    customerId,
    options
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Orders retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});
const getAllOrdersByVehicleId = catchAsync(async (req, res) => {
  const { customerId } = req.params;
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await OrderService.getAllOrdersByVehicleId(
    customerId,
    options
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Orders retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getAllOrder = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const filters = pick(req.query, orderFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await OrderService.getAllFromDB( userId, filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Orders retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const removeOrderById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const order = await OrderService.deleteOrder(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order deleted successfully",
    data: order,
  });
});

const orderStatusUpdate = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const updatedOrder = await OrderService.orderStatusUpdate(id, status);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order status updated successfully",
    data: updatedOrder,
  });
});

const getAllJobsForCalendar = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user.id;

    const filters = {
      technicianId: (req.query.technicianId as string) || undefined,
      page: Number(req.query.page),
      limit: Number(req.query.limit),
      dateFilter:
        (req.query.dateFilter as "week" | "month" | "year") || undefined,
      month: (Number(req.query.month) as number) || undefined,
      year: (Number(req.query.year) as number) || undefined,
    };

    const result = await OrderService.getAllJobsForCalendar(userId, filters);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Order fetched successfully",
      data: result,
    });
  }
);

const warrantyClaim = catchAsync(async (req: Request, res: Response) => {
  const orderId = req.params.orderId;
  const note = req.body.note;

  const result = await OrderService.warrantyClaim(orderId, note);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Successfully claimed warranty",
    data: result,
  });
});

export const OrderController = {
  createOrder,
  updateOrder,
  getOrderById,
  getAllOrder,
  getAllOrdersByCustomerId,
  getAllOrdersByVehicleId,
  removeOrderById,
  orderStatusUpdate,
  getAllJobsForCalendar,
  warrantyClaim,
};

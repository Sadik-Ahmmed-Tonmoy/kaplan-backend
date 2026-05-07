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
import { articleService } from "./article.service";
import pick from "../../../shared/pick";
import { articleFilterableFields } from "./article.constant";
import { IPaginationOptions } from "../../interfaces/pagination";

const createArticle = catchAsync(async (req, res) => {
  const article = await articleService.createArticle(req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Article created successfully",
    data: article,
  });
});

const getArticleById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const article = await articleService.getArticleById(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Article retrieved successfully",
    data: article,
  });
});

const getAllArticles = catchAsync(async (req, res) => {
    const userId = req.user.id;
  const filters = pick(req.query, articleFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await articleService.getAllFromDB(userId, filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Articles retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});


const getAllFromDBForDropDown = catchAsync(async (req, res) => {
  const userId = req.user.id;
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await articleService.getAllFromDBForDropDown(userId,  options as IPaginationOptions);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Articles retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getAllArticleBySupplierId = catchAsync(async (req, res) => {
  const { customerId } = req.params;
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await articleService.getAllArticleBySupplierId(
    customerId,
    options
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Articles retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});


const updateArticle = catchAsync(async (req, res) => {
  const { id } = req.params;
  const updatedArticle = await articleService.updateArticle(id, req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Article updated successfully",
    data: updatedArticle,
  });
});
const deleteArticle = catchAsync(async (req, res) => {
  const { id } = req.params;
  const deletedArticle = await articleService.deleteArticle(id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Article deleted successfully",
    data: deletedArticle,
  });
});

export const articleController = {
  createArticle,
  getArticleById,
  getAllArticles,
  getAllFromDBForDropDown,
  getAllArticleBySupplierId,
  updateArticle,
  deleteArticle,
};

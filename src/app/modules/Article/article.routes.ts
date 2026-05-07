import express from "express";
import validateRequest from "../../middlewares/validateRequest";
import { ArticleValidation } from "./article.validation";
import { articleController } from "./article.controller";
import auth from "../../middlewares/auth";
import { UserRole } from "@prisma/client";
const router = express.Router();

router.post(
  "/create",
  validateRequest(ArticleValidation.createArticleValidationSchema),
  articleController.createArticle
);

router.patch(
  "/update/:id",
  validateRequest(ArticleValidation.updateArticleValidationSchema),
  articleController.updateArticle
);
router.get(
  "/",
  auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER),
  articleController.getAllArticles
);
router.get(
  "/supplier/:supplierId",
  articleController.getAllArticleBySupplierId
);
router.get(
  "/dropdown",
  auth(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.MANAGER, UserRole.TECHNICIAN),
  articleController.getAllFromDBForDropDown
);
router.get("/:id", articleController.getArticleById);
router.delete("/:id", articleController.deleteArticle);

export const articleRoutes = router;

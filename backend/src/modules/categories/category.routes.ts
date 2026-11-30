
import { Router } from "express";

import {
  createCategoryController,
  getActiveCategoriesController,
  getAllCategoriesController,
  getCategoryBySlugController,
  updateCategoryController,
  deleteCategoryController,
} from "./category.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

// Public category endpoints
router.get("/", getActiveCategoriesController);
router.get("/slug/:slug", getCategoryBySlugController);

// Admin-only category management
router.get(
  "/admin/all",
  authenticate,
  authorize("ADMIN"),
  getAllCategoriesController
);

router.post(
  "/",
  authenticate,
  authorize("ADMIN"),
  createCategoryController
);

router.patch(
  "/:categoryId",
  authenticate,
  authorize("ADMIN"),
  updateCategoryController
);

router.delete(
  "/:categoryId",
  authenticate,
  authorize("ADMIN"),
  deleteCategoryController
);

export default router;

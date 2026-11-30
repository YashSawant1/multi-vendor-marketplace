import { Router } from "express";

import {
  popularProductsController,
  searchProductsController,
  searchSuggestionsController,
} from "./search.controller.js";

const router = Router();

// Public product discovery
router.get("/", searchProductsController);
router.get("/suggestions", searchSuggestionsController);
router.get("/popular", popularProductsController);

export default router;
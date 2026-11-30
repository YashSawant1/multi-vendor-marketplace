
import { Router } from "express";

import {
  authenticate,
  optionalAuthenticate,
} from "../auth/auth.middleware.js";

import {
  completeMediaUploadController,
  createMediaUploadController,
  deleteMediaController,
  getMediaAccessController,
} from "./media.controller.js";

const router = Router();

// Public media can be accessed without login.
// Private media requires a valid authenticated user.
router.get(
  "/:mediaId/access",
  optionalAuthenticate,
  getMediaAccessController
);

// Upload and management require authentication.
router.use(authenticate);

router.post("/presign", createMediaUploadController);

router.post(
  "/:mediaId/complete",
  completeMediaUploadController
);

router.delete("/:mediaId", deleteMediaController);

export default router;

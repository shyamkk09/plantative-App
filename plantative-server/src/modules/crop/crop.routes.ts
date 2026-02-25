import { Router } from "express";
import { cropController } from "./crop.controller";
import { upload } from "../../middlewares/upload.middleware";
import { authenticate } from "../../middlewares/auth.middleware";

const router = Router();

// Analyze crop
router.post(
  "/analyze",
  authenticate,
  upload.single("image"),
  cropController.analyzeCrop
);

// Get history
router.get(
  "/history",
  authenticate,
  cropController.getHistory
);

// Get trends
router.get(
  "/trends",
  authenticate,
  cropController.getTrends
);

// Get single analysis
router.get(
  "/:id",
  authenticate,
  cropController.getAnalysis
);

export default router;
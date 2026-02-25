import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware";
import { UserRole } from "../auth/auth.types";
import { officerController } from "./officer.controller";

const router = Router();

// Get all reports from all farmers
router.get(
    "/reports",
    authenticate,
    authorize(UserRole.ADMIN, UserRole.VERIFIER),
    officerController.getAllReports
);

export default router;

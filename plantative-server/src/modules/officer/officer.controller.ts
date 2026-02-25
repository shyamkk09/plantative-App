import { Request, Response } from "express";
import { asyncHandler } from "../../middlewares/error.middleware";
import { successResponse } from "../../utils/responseFormatter";
import { CropAnalysis } from "../crop/crop.model";

export class OfficerController {
    getAllReports = asyncHandler(async (req: Request, res: Response): Promise<void> => {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;

        const [reports, total] = await Promise.all([
            CropAnalysis.find()
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .populate('farmer', 'firstName lastName phone email')
                .lean(),
            CropAnalysis.countDocuments(),
        ]);

        res.json(
            successResponse(reports, undefined, {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            })
        );
    });
}

export const officerController = new OfficerController();

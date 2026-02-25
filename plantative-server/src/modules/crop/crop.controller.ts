import { Request, Response } from "express";
import { cropService } from "./crop.service";
import { uploadToCloudinary } from "../../config/cloudinary.config";
import { successResponse } from "../../utils/responseFormatter";
import { asyncHandler, AppError } from "../../middlewares/error.middleware";
import fs from "fs";

export class CropController {
  analyzeCrop = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      throw new AppError(400, "NO_IMAGE", "Please upload an image");
    }

    const farmerId = req.user!.userId;
    const input = req.body;

    const uploadResult = await uploadToCloudinary(req.file.path, "crops");

    const analysis = await cropService.analyzeCrop(
      farmerId,
      {
        ...input,
        imageUrl: uploadResult.url,
      },
      req.file.path,
      uploadResult.publicId
    );

    await fs.promises.unlink(req.file.path).catch(() => {});

    res.status(201).json(
      successResponse(
        analysis.mlResults,
        "Crop analysis completed successfully"
      )
    );
  });

  getHistory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const { analyses, total } = await cropService.getFarmerHistory(
      req.user!.userId,
      page,
      limit
    );

    res.json(successResponse(analyses, undefined, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    }));
  });

  getAnalysis = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const analysis = await cropService.getAnalysisById(
      req.params.id,
      req.user!.userId
    );

    if (!analysis) {
      throw new AppError(404, "NOT_FOUND", "Analysis not found");
    }

    res.json(successResponse(analysis));
  });

  getTrends = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const days = parseInt(req.query.days as string) || 30;

    const trends = await cropService.getFieldHealthTrends(
      req.user!.userId,
      days
    );

    res.json(successResponse(trends));
  });
}

export const cropController = new CropController();
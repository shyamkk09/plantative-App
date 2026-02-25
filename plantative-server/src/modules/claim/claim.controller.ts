import { Request, Response } from 'express';
import { claimService } from './claim.service';
import { successResponse } from '../../utils/responseFormatter';
import { asyncHandler } from '../../middlewares/error.middleware';
import { ClaimSubmissionInput } from './claim.types';
import { uploadToCloudinary } from '../../config/cloudinary.config';
import fs from 'fs/promises';

export class ClaimController {
  submitClaim = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      throw new Error('No images provided');
    }

    // Upload images to Cloudinary
    const uploadedImages = await Promise.all(
      files.map(file => uploadToCloudinary(file.path, 'claims'))
    );

    // Clean up temp files
    await Promise.all(files.map(file => fs.unlink(file.path).catch(() => {})));

    const claim = await claimService.submitClaim(
      req.user!.userId,
      req.body as ClaimSubmissionInput,
      files,
      uploadedImages
    );

    res.status(201).json(successResponse(claim, 'Claim submitted successfully'));
  });

  getMyClaims = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const claims = await claimService.getFarmerClaims(req.user!.userId);
    res.json(successResponse(claims));
  });

  getClaimDetails = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const claim = await claimService.getClaimStatus(req.params.id, req.user!.userId);
    if (!claim) {
      throw new Error('Claim not found');
    }
    res.json(successResponse(claim));
  });
}

export const claimController = new ClaimController();
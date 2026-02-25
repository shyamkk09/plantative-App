import { Claim, IClaim } from './claim.model';
import { ClaimSubmissionInput, ClaimStatus } from './claim.types';
import { Insurance } from '../insurance/insurance.model';
import { AppError } from '../../middlewares/error.middleware';
import { logger } from '../../utils/logger';

export class ClaimService {
  async submitClaim(
    farmerId: string,
    input: ClaimSubmissionInput,
    files: Express.Multer.File[],
    uploadedImages: { url: string; publicId: string }[]
  ): Promise<IClaim> {
    const policy = await Insurance.findOne({
      _id: input.insurancePolicyId,
      farmer: farmerId,
      status: 'active',
    });

    if (!policy) {
      throw new AppError(404, 'POLICY_NOT_FOUND', 'Active insurance policy not found');
    }

    const claim = new Claim({
      farmer: farmerId,
      insurancePolicy: policy._id,
      damageType: input.damageType,
      damageDate: new Date(input.damageDate),
      estimatedAreaAffected: input.estimatedAreaAffected,
      estimatedLossPercentage: input.estimatedLossPercentage,
      description: input.description,
      location: {
        type: 'Point',
        coordinates: [input.location.longitude, input.location.latitude],
      },
      images: uploadedImages.map((img) => ({ url: img.url, uploadedAt: new Date() })),
      status: ClaimStatus.SUBMITTED,
    });

    await claim.save();

    // Link claim to policy
    policy.claims.push(claim._id as any);
    await policy.save();

    logger.info(`Claim submitted: ${claim.claimNumber} by farmer ${farmerId} for policy ${policy.policyNumber}`);
    return claim;
  }

  async getFarmerClaims(farmerId: string): Promise<IClaim[]> {
    return Claim.find({ farmer: farmerId })
      .sort({ createdAt: -1 })
      .populate('insurancePolicy', 'policyNumber coverageType')
      .lean<IClaim[]>();
  }

  async getClaimStatus(claimId: string, farmerId: string): Promise<IClaim | null> {
    return Claim.findOne({ _id: claimId, farmer: farmerId })
      .populate('insurancePolicy')
      .lean<IClaim>();
  }
}

export const claimService = new ClaimService();
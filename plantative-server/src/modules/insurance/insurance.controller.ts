import { Request, Response } from 'express';
import { insuranceService } from './insurance.service';
import { successResponse } from '../../utils/responseFormatter';
import { asyncHandler } from '../../middlewares/error.middleware';
import { PremiumCalculationInput, InsurancePolicyInput } from './insurance.types';
import { authorize } from '../../middlewares/auth.middleware';
import { UserRole } from '../auth/auth.types';

export class InsuranceController {
  calculatePremium = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await insuranceService.calculatePremium(req.body as PremiumCalculationInput);
    res.json(successResponse(result, 'Premium calculated successfully'));
  });

  createPolicy = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const policy = await insuranceService.createPolicy(req.user!.userId, req.body as InsurancePolicyInput);
    res.status(201).json(successResponse(policy, 'Policy created successfully'));
  });

  getMyPolicies = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const policies = await insuranceService.getFarmerPolicies(req.user!.userId);
    res.json(successResponse(policies));
  });

  getPolicyDetails = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const policy = await insuranceService.getPolicyById(req.params.id, req.user!.userId);
    if (!policy) {
      throw new Error('Policy not found');
    }
    res.json(successResponse(policy));
  });

  // Admin only
  updatePolicyStatus = [
    authorize(UserRole.ADMIN, UserRole.INSURANCE_AGENT),
    asyncHandler(async (req: Request, res: Response): Promise<void> => {
      const { status, payment } = req.body;
      const policy = await insuranceService.updatePolicyStatus(req.params.id, status, payment);
      res.json(successResponse(policy, 'Policy updated successfully'));
    }),
  ];
}

export const insuranceController = new InsuranceController();
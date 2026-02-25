import { Insurance, IInsurance } from './insurance.model';
import { InsurancePolicyInput, PremiumCalculationInput, CoverageType } from './insurance.types';
import { weatherService } from '../../integrations/weather.service';
import { calculateRiskScore, getRiskTier, calculatePremium } from '../../utils/riskScoreCalculator';
import { AppError } from '../../middlewares/error.middleware';
import { logger } from '../../utils/logger';

export enum InsuranceStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  CLAIMED = 'claimed',
  EXPIRED = 'expired',
}

interface RiskFactors {
  weatherIndex: number;
  historicalYield: number;
  locationRisk: number;
  seasonFactor: number;
}

export class InsuranceService {
  async calculatePremium(input: PremiumCalculationInput): Promise<{
    basePremium: number;
    riskScore: number;
    riskTier: string;
    finalPremium: number;
    sumInsured: number;
    details: RiskFactors;
  }> {
    const weather = await weatherService.getCurrentWeather(
      input.location.latitude,
      input.location.longitude
    );

    const riskFactors: RiskFactors = {
      weatherIndex: this.calculateWeatherRisk(weather),
      historicalYield: 75,
      locationRisk: await this.calculateLocationRisk(input.location),
      seasonFactor: this.getSeasonFactor(),
    };

    const riskScore = calculateRiskScore({
      weatherIndex: riskFactors.weatherIndex,
      cropHealthScore: riskFactors.historicalYield,
      historicalClaims: 0,
      locationRisk: riskFactors.locationRisk,
      seasonFactor: riskFactors.seasonFactor,
    });

    const riskTier = getRiskTier(riskScore);
    const sumInsured = input.coverageArea * 50000; // Example rate
    const basePremium = sumInsured * 0.02; // 2% rate
    const finalPremium = calculatePremium(basePremium, riskScore);

    return {
      basePremium: Math.round(basePremium * 100) / 100,
      riskScore,
      riskTier,
      finalPremium: Math.round(finalPremium * 100) / 100,
      sumInsured,
      details: riskFactors,
    };
  }

  async createPolicy(farmerId: string, input: InsurancePolicyInput): Promise<IInsurance> {
    const existingPolicy = await Insurance.findOne({
      farmer: farmerId,
      cropTypes: { $in: input.cropTypes },
      status: { $in: ['active', 'pending'] },
      $or: [
        {
          startDate: { $lte: new Date(input.endDate) },
          endDate: { $gte: new Date(input.startDate) },
        },
      ],
    });

    if (existingPolicy) {
      throw new AppError(409, 'POLICY_EXISTS', 'Active policy exists for this crop and period');
    }

    const riskTier = getRiskTier(input.riskScore);

    const policy = new Insurance({
      farmer: farmerId,
      coverageType: input.coverageType,
      cropTypes: input.cropTypes,
      coverageArea: input.coverageArea,
      sumInsured: input.sumInsured,
      premium: input.premium,
      startDate: new Date(input.startDate),
      endDate: new Date(input.endDate),
      location: {
        type: 'Point',
        coordinates: [input.location.longitude, input.location.latitude],
        village: input.location.village,
        district: input.location.district,
        state: input.location.state,
      },
      riskAssessment: {
        score: input.riskScore,
        tier: riskTier,
        factors: {
          weatherIndex: 0,
          historicalYield: 0,
          locationRisk: 0,
          seasonFactor: 0,
        },
      },
      status: InsuranceStatus.PENDING,
    });

    await policy.save();
    logger.info(`Insurance policy created: ${policy.policyNumber}`);
    return policy;
  }

  async getFarmerPolicies(farmerId: string): Promise<IInsurance[]> {
    return Insurance.find({ farmer: farmerId })
      .sort({ createdAt: -1 })
      .populate('claims', 'claimNumber status damageDetails.type')
      .lean<any[]>();
  }

  async getPolicyById(policyId: string, farmerId: string): Promise<IInsurance | null> {
    return Insurance.findOne({ _id: policyId, farmer: farmerId }).populate('claims').lean<any>();
  }

  async updatePolicyStatus(
    policyId: string,
    status: string,
    paymentDetails?: { amount: number; method: string; transactionId: string }
  ): Promise<IInsurance | null> {
    const update: any = { status };
    if (paymentDetails) {
      update.$push = {
        payments: {
          ...paymentDetails,
          status: 'completed',
          date: new Date(),
        },
      };
    }
    return Insurance.findByIdAndUpdate(policyId, update, { new: true });
  }

  private calculateWeatherRisk(weather: any): number {
    const tempRisk = Math.abs(weather.temperature - 25) * 2;
    const humidityRisk = (100 - weather.humidity) * 0.5;
    const rainRisk = weather.rainfall > 50 ? 30 : weather.rainfall < 10 ? 40 : 10;
    return Math.min(Math.round((tempRisk + humidityRisk + rainRisk) / 3), 100);
  }

  private async calculateLocationRisk(location: any): Promise<number> {
    return Math.floor(Math.random() * 40) + 20;
  }

  private getSeasonFactor(): number {
    const month = new Date().getMonth();
    if (month >= 6 && month <= 8) return 70;
    if (month >= 3 && month <= 5) return 50;
    return 30;
  }
}

export const insuranceService = new InsuranceService();
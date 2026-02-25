import { CropAnalysis, ICropAnalysis } from './crop.model';
import { CropAnalysisInput } from './crop.types';
import { aiService } from '../../integrations/ai.service';
import { weatherService } from '../../integrations/weather.service';
import { AppError } from '../../middlewares/error.middleware';
import { logger } from '../../utils/logger';
import mongoose from 'mongoose';

export class CropService {
  async analyzeCrop(
    farmerId: string,
    input: CropAnalysisInput,
    imagePath: string,
    cloudinaryPublicId: string
  ): Promise<ICropAnalysis> {
    try {
      // Parallel processing: ML prediction + Weather data
      const [predictionPayload, weatherContext] = await Promise.all([
        aiService.predictCrop(imagePath, {
          latitude: input.location.latitude,
          longitude: input.location.longitude,
        }),
        weatherService.getCurrentWeather(input.location.latitude, input.location.longitude),
      ]);

      const analysis = new CropAnalysis({
        farmer: farmerId,
        imageUrl: input.imageUrl,
        cloudinaryPublicId,
        location: {
          type: 'Point',
          coordinates: [input.location.longitude, input.location.latitude],
          accuracy: input.location.accuracy,
        },
        capturedAt: input.capturedAt ? new Date(input.capturedAt) : new Date(),
        mlResults: predictionPayload.mlResults,
        recommendations: predictionPayload.recommendations,
        weatherContext,
      });

      await analysis.save();
      logger.info(`Crop analysis created: ${analysis._id} for farmer ${farmerId}`);

      return analysis;
    } catch (error) {
      logger.error('Crop analysis failed:', error);
      throw new AppError(500, 'ANALYSIS_FAILED', 'Failed to analyze crop image');
    }
  }

  async getFarmerHistory(
    farmerId: string,
    page: number = 1,
    limit: number = 20,
    filters?: { cropType?: string; healthStatus?: string }
  ): Promise<{ analyses: ICropAnalysis[]; total: number }> {
    const query: any = { farmer: farmerId };

    if (filters?.cropType) {
      query['mlResults.cropType'] = filters.cropType;
    }
    if (filters?.healthStatus) {
      query['mlResults.healthStatus'] = filters.healthStatus;
    }

    const [analyses, total] = await Promise.all([
      CropAnalysis.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<ICropAnalysis[]>(),
      CropAnalysis.countDocuments(query),
    ]);

    return { analyses, total };
  }

  async getAnalysisById(analysisId: string, farmerId: string): Promise<ICropAnalysis | null> {
    return CropAnalysis.findOne({
      _id: analysisId,
      farmer: farmerId,
    }).lean<ICropAnalysis>();
  }

  async getFieldHealthTrends(farmerId: string, days: number = 30): Promise<any[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return CropAnalysis.aggregate([
      {
        $match: {
          farmer: new mongoose.Types.ObjectId(farmerId),
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            cropType: '$mlResults.cropType',
          },
          avgHealth: { $avg: '$mlResults.confidence' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.date': 1 } },
    ]);
  }
}
export const cropService = new CropService();
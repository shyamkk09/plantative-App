import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import { env } from '../config/env.config';
import { logger } from '../utils/logger';
import { AppError } from '../middlewares/error.middleware';

interface GPSCoordinates {
  latitude: number;
  longitude: number;
}

interface MLAnalysisResult {
  cropType: string;
  confidence: number;
  stage: string;
  healthStatus: string;
  diseases: Array<{
    name: string;
    confidence: number;
    severity: 'low' | 'medium' | 'high';
  }>;
  pestDetection: {
    detected: boolean;
    pests?: string[];
  };
}

interface DamageDetectionResult {
  damageDetected: boolean;
  confidence: number;
  severity: string;
  damageType?: string;
  affectedAreaPercentage?: number;
}

const mapStage = (pythonStage: string): string => {
  const map: Record<string, string> = {
    'early': 'germination',
    'mid': 'vegetative',
    'flowering': 'flowering',
    'maturity': 'harvest'
  };
  return map[pythonStage?.toLowerCase()] || 'vegetative';
};

const mapHealth = (pythonDisease: string): string => {
  return pythonDisease?.toLowerCase() === 'healthy' ? 'healthy' : 'diseased';
};

export class AIService {
  private client = axios.create({
    baseURL: env.ML_SERVICE_URL,
    timeout: 30000,
    headers: { 'Content-Type': 'application/json' },
  });

  async predictCrop(imagePath: string, gps: GPSCoordinates) {
    try {
      const formData = new FormData();
      formData.append('file', fs.createReadStream(imagePath));
      formData.append('area_acres', '1.0');
      formData.append('include_tts', 'true');
      if (gps && gps.latitude && gps.longitude) {
        formData.append('latitude', gps.latitude.toString());
        formData.append('longitude', gps.longitude.toString());
      }

      const response = await this.client.post('/predict', formData, {
        headers: formData.getHeaders(),
      });
      const data = response.data;

      const mlResults = {
        cropType: data.crop || 'unknown',
        confidence: data.confidences?.crop || 0,
        stage: mapStage(data.stage),
        healthStatus: mapHealth(data.disease),
        diseases: data.disease && data.disease.toLowerCase() !== 'healthy' ? [{
          name: data.disease,
          confidence: data.confidences?.disease || 0,
          severity: data.insurance_risk?.label === 'High' || data.insurance_risk?.label === 'Critical' ? 'high' : 'medium'
        }] : [],
        pestDetection: { detected: false, pests: [] },
        audio_base64: data.audio_base64
      };

      const recommendations = {
        fertilizers: data.fertilizer_schedule ? [data.fertilizer_schedule] : [],
        irrigation: data.irrigation_schedule || 'Standard irrigation',
        pesticides: data.pesticide_recommendation ? [data.pesticide_recommendation.product] : [],
        actions: data.disease_advice ? [data.disease_advice] : []
      };

      return { mlResults, recommendations };
    } catch (error) {
      logger.error('ML prediction failed:', error);
      throw new AppError(503, 'ML_SERVICE_ERROR', 'AI analysis service unavailable');
    }
  }

  async detectDamage(imagePath: string, gps: GPSCoordinates): Promise<DamageDetectionResult> {
    try {
      const pred = await this.predictCrop(imagePath, gps);
      const isDiseased = pred.mlResults.healthStatus === 'diseased';
      return {
        damageDetected: isDiseased,
        confidence: isDiseased ? ((pred.mlResults.diseases && pred.mlResults.diseases.length > 0) ? pred.mlResults.diseases[0].confidence : 0.9) : 0.9,
        severity: isDiseased ? ((pred.mlResults.diseases && pred.mlResults.diseases.length > 0) ? pred.mlResults.diseases[0].severity : 'high') : 'none',
        damageType: isDiseased ? ((pred.mlResults.diseases && pred.mlResults.diseases.length > 0) ? pred.mlResults.diseases[0].name : 'unknown') : undefined,
      };
    } catch (error) {
      logger.error('Damage detection failed:', error);
      throw new AppError(503, 'ML_SERVICE_ERROR', 'Damage detection service unavailable');
    }
  }

  async getRecommendations(context: any): Promise<{
    fertilizers: string[];
    irrigation: string;
    pesticides?: string[];
    actions: string[];
  }> {
    // Redundant as predictCrop now returns recommendations, kept for backwards compatibility
    return {
      fertilizers: ['NPK 20-20-20', 'Organic compost'],
      irrigation: 'Water twice daily, early morning and evening',
      actions: ['Monitor crop health daily', 'Check for pest infestation'],
    };
  }

  async extractGPSFromImage(imagePath: string): Promise<GPSCoordinates | null> {
    try {
      const formData = new FormData();
      formData.append('image', fs.createReadStream(imagePath));

      const response = await this.client.post('/extract-gps', formData, {
        headers: formData.getHeaders(),
      });

      return response.data.gps || null;
    } catch (error) {
      logger.error('GPS extraction failed:', error);
      return null;
    }
  }
}

export const aiService = new AIService();
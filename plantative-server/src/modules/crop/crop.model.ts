import mongoose, { Schema, Document } from 'mongoose';
import { CropStage, CropHealthStatus } from './crop.types';

export interface ICropAnalysis extends Document {
  farmer: mongoose.Types.ObjectId;
  imageUrl: string;
  cloudinaryPublicId: string;
  location: {
    type: 'Point';
    coordinates: [number, number];
    accuracy?: number;
  };
  capturedAt: Date;
  mlResults: {
    cropType: string;
    confidence: number;
    stage: CropStage;
    healthStatus: CropHealthStatus;
    diseases: Array<{
      name: string;
      confidence: number;
      severity: 'low' | 'medium' | 'high';
    }>;
    pestDetection: {
      detected: boolean;
      pests?: string[];
    };
    audio_base64?: string;
  };
  recommendations: {
    fertilizers: string[];
    irrigation: string;
    pesticides?: string[];
    actions: string[];
  };
  weatherContext: {
    temperature: number;
    humidity: number;
    rainfall: number;
    forecast: string;
  };
  createdAt: Date;
}

const cropAnalysisSchema = new Schema<ICropAnalysis>(
  {
    farmer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    imageUrl: { type: String, required: true },
    cloudinaryPublicId: { type: String, required: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true, index: '2dsphere' },
      accuracy: Number,
    },
    capturedAt: { type: Date, required: true },
    mlResults: {
      cropType: { type: String, required: true },
      confidence: { type: Number, required: true },
      stage: { type: String, enum: Object.values(CropStage), required: true },
      healthStatus: {
        type: String,
        enum: Object.values(CropHealthStatus),
        required: true,
      },
      diseases: [{
        name: String,
        confidence: Number,
        severity: { type: String, enum: ['low', 'medium', 'high'] },
      }],
      pestDetection: {
        detected: { type: Boolean, default: false },
        pests: [String],
      },
      audio_base64: { type: String, required: false },
    },
    recommendations: {
      fertilizers: [String],
      irrigation: String,
      pesticides: [String],
      actions: [String],
    },
    weatherContext: {
      temperature: Number,
      humidity: Number,
      rainfall: Number,
      forecast: String,
    },
  },
  { timestamps: true }
);

cropAnalysisSchema.index({ farmer: 1, createdAt: -1 });
cropAnalysisSchema.index({ 'mlResults.cropType': 1, 'mlResults.healthStatus': 1 });

export const CropAnalysis = mongoose.model<ICropAnalysis>('CropAnalysis', cropAnalysisSchema);
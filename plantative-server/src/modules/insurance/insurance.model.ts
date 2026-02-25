import mongoose, { Schema, Document } from 'mongoose';
import { InsuranceStatus, CoverageType } from './insurance.types';

export interface IInsurance extends Document {
  policyNumber: string;
  farmer: mongoose.Types.ObjectId;
  status: InsuranceStatus;
  coverageType: CoverageType;
  cropTypes: string[];
  coverageArea: number; // in hectares
  sumInsured: number;
  premium: number;
  startDate: Date;
  endDate: Date;
  location: {
    type: 'Point';
    coordinates: [number, number];
    village: string;
    district: string;
    state: string;
  };
  riskAssessment: {
    score: number;
    tier: 'low' | 'medium' | 'high' | 'critical';
    factors: {
      weatherIndex: number;
      historicalYield: number;
      locationRisk: number;
      seasonFactor: number;
    };
  };
  weatherIndex?: {
    trigger: number;
    exit: number;
    unit: string;
  };
  claims: mongoose.Types.ObjectId[];
  documents: Array<{
    type: string;
    url: string;
    uploadedAt: Date;
  }>;
  payments: Array<{
    amount: number;
    date: Date;
    method: string;
    transactionId: string;
    status: 'pending' | 'completed' | 'failed';
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const insuranceSchema = new Schema<IInsurance>(
  {
    policyNumber: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    farmer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(InsuranceStatus),
      default: InsuranceStatus.PENDING,
      index: true,
    },
    coverageType: {
      type: String,
      enum: Object.values(CoverageType),
      required: true,
    },
    cropTypes: [{ type: String, required: true }],
    coverageArea: { type: Number, required: true },
    sumInsured: { type: Number, required: true },
    premium: { type: Number, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
      village: { type: String, required: true },
      district: { type: String, required: true },
      state: { type: String, required: true },
    },
    riskAssessment: {
      score: { type: Number, required: true },
      tier: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
      factors: {
        weatherIndex: { type: Number, required: true },
        historicalYield: { type: Number, required: true },
        locationRisk: { type: Number, required: true },
        seasonFactor: { type: Number, required: true },
      },
    },
    weatherIndex: {
      trigger: Number,
      exit: Number,
      unit: String,
    },
    claims: [{ type: Schema.Types.ObjectId, ref: 'Claim' }],
    documents: [{
      type: { type: String, required: true },
      url: { type: String, required: true },
      uploadedAt: { type: Date, default: Date.now },
    }],
    payments: [{
      amount: { type: Number, required: true },
      date: { type: Date, default: Date.now },
      method: { type: String, required: true },
      transactionId: { type: String, required: true },
      status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
    }],
  },
  { timestamps: true }
);

insuranceSchema.index({ location: '2dsphere' });
insuranceSchema.index({ farmer: 1, status: 1 });
insuranceSchema.index({ startDate: 1, endDate: 1 });

// Auto-generate policy number
insuranceSchema.pre('save', async function (next) {
  if (this.isNew && !this.policyNumber) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Insurance').countDocuments({ createdAt: { $gte: new Date(year, 0, 1) } });
    this.policyNumber = `PLT-${year}-${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

export const Insurance = mongoose.model<IInsurance>('Insurance', insuranceSchema);
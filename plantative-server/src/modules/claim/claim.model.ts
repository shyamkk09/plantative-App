import mongoose, { Schema, Document } from 'mongoose';
import { ClaimStatus, DamageType } from './claim.types';

export interface IClaim extends Document {
  claimNumber: string;
  farmer: mongoose.Types.ObjectId;
  insurancePolicy: mongoose.Types.ObjectId;
  status: ClaimStatus;

  // Status Tracker for timeline UI
  statusTracker: Array<{
    status: ClaimStatus;
    updatedAt: Date;
    updatedBy?: mongoose.Types.ObjectId;
    note?: string;
  }>;

  // ML Prediction added
  mlPrediction?: {
    diseaseName: string;
    confidenceScore: number;
    processedAt: Date;
  };

  damageType: DamageType;
  damageDate: Date;
  estimatedAreaAffected: number;
  estimatedLossPercentage: number;
  description: string;
  location: {
    type: 'Point';
    coordinates: [number, number];
  };
  images: Array<{
    url: string;
    uploadedAt: Date;
  }>;
  verificationDetails?: {
    verifiedBy: mongoose.Types.ObjectId;
    verifiedAt: Date;
    verifiedLossPercentage: number;
    notes: string;
  };
  payoutDetails?: {
    amount: number;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    processedAt?: Date;
    transactionId?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const claimSchema = new Schema<IClaim>(
  {
    claimNumber: {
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
    insurancePolicy: {
      type: Schema.Types.ObjectId,
      ref: 'Insurance',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(ClaimStatus),
      default: ClaimStatus.SUBMITTED,
      index: true,
    },
    statusTracker: [{
      status: { type: String, enum: Object.values(ClaimStatus) },
      updatedAt: { type: Date, default: Date.now },
      updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      note: String
    }],
    mlPrediction: {
      diseaseName: String,
      confidenceScore: Number,
      processedAt: Date,
    },
    damageType: {
      type: String,
      enum: Object.values(DamageType),
      required: true,
    },
    damageDate: {
      type: Date,
      required: true,
    },
    estimatedAreaAffected: {
      type: Number,
      required: true,
    },
    estimatedLossPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    description: {
      type: String,
      required: true,
    },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    images: [{
      url: { type: String, required: true },
      uploadedAt: { type: Date, default: Date.now },
    }],
    verificationDetails: {
      verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      verifiedAt: Date,
      verifiedLossPercentage: { type: Number, min: 0, max: 100 },
      notes: String,
    },
    payoutDetails: {
      amount: Number,
      status: { type: String, enum: ['pending', 'processing', 'completed', 'failed'] },
      processedAt: Date,
      transactionId: String,
    },
  },
  { timestamps: true }
);

claimSchema.index({ location: '2dsphere' });

// Auto-generate claim number
claimSchema.pre('save', async function (next) {
  if (this.isNew && !this.claimNumber) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Claim').countDocuments({ createdAt: { $gte: new Date(year, 0, 1) } });
    this.claimNumber = `CLM-${year}-${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

export const Claim = mongoose.model<IClaim>('Claim', claimSchema);
import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { UserRole, UserInput } from './auth.types';

export interface IUser extends Document, Omit<UserInput, 'location'> {
  _id: mongoose.Types.ObjectId;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  refreshTokens: Array<{
    token: string;
    deviceId?: string;
    createdAt: Date;
  }>;
  location?: { type: 'Point'; coordinates: number[] };
  otpCode?: string;
  otpExpiry?: Date;
  lastLogin: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
  hashPassword(): Promise<void>;
}

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      minlength: 8,
      select: false,
    },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.FARMER,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
      },
    },
    farmDetails: {
      farmSize: Number,
      soilType: String,
      primaryCrops: [String],
      irrigationType: String,
    },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    refreshTokens: [{
      token: { type: String, required: true },
      deviceId: String,
      createdAt: { type: Date, default: Date.now },
    }],
    lastLogin: Date,
    otpCode: { type: String, select: false },
    otpExpiry: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

userSchema.index({ location: '2dsphere' });

// Partial unique index: only enforce uniqueness when email actually exists
userSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: { email: { $type: 'string' } },
  }
);

// Drop the old broken email_1 index on startup (if it exists)
async function dropOldEmailIndex() {
  try {
    const User = mongoose.model('User');
    await User.collection.dropIndex('email_1');
    console.log('[DB] Dropped old email_1 index successfully');
  } catch (err: any) {
    // Index doesn't exist, that's fine
    if (err.codeName !== 'IndexNotFound') {
      console.warn('[DB] Could not drop old email_1 index:', err.message);
    }
  }
}

// Run after connection is established
mongoose.connection.once('open', () => {
  dropOldEmailIndex();
});

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  await this.hashPassword();
  next();
});

userSchema.methods.hashPassword = async function (): Promise<void> {
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
};

userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

export const User = mongoose.model<IUser>('User', userSchema);
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    age: {
      type: Number,
      min: 0,
      max: 120,
      default: null,
    },
    sex: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
      default: 'prefer_not_to_say',
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'hi'],
      default: 'en',
    },
    role: {
      type: String,
      enum: ['USER', 'HOSPITAL', 'SUPER_ADMIN'],
      default: 'USER',
      index: true,
    },
    accountStatus: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED'],
      default: 'ACTIVE',
      index: true,
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      default: null,
    },
    isGuest: {
      type: Boolean,
      default: false,
      index: true,
    },
    guestRole: {
      type: String,
      enum: ['USER', 'HOSPITAL', 'SUPER_ADMIN', null],
      default: null,
    },
    guestSessionId: {
      type: String,
      default: null,
      index: true,
      sparse: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    privacyConsentAccepted: {
      type: Boolean,
      default: false,
    },
    privacyConsentAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    age: this.age,
    sex: this.sex,
    preferredLanguage: this.preferredLanguage,
    role: this.role || 'USER',
    accountStatus: this.accountStatus || 'ACTIVE',
    hospitalId: this.hospitalId || null,
    isGuest: Boolean(this.isGuest),
    guestRole: this.guestRole || null,
    privacyConsentAccepted: Boolean(this.privacyConsentAccepted),
    privacyConsentAt: this.privacyConsentAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model('User', userSchema);

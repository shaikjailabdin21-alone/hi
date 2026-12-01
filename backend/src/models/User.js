import mongoose from 'mongoose';

const userProfileSchema = new mongoose.Schema(
  {
    avatarUrl: { type: String, default: '', maxlength: 500 },
    headline: { type: String, default: '', maxlength: 140 },
    defaultCareerCategory: { type: String, default: 'software-developer', maxlength: 60 },
    phone: { type: String, default: '', maxlength: 40 },
    location: { type: String, default: '', maxlength: 120 },
    linkedin: { type: String, default: '', maxlength: 240 },
    github: { type: String, default: '', maxlength: 240 },
    website: { type: String, default: '', maxlength: 240 },
  },
  { _id: false }
);

const userPreferencesSchema = new mongoose.Schema(
  {
    emailNotifications: { type: Boolean, default: true },
    productUpdates: { type: Boolean, default: true },
    atsReminders: { type: Boolean, default: true },
    defaultTemplateId: { type: String, default: 'modern-professional' },
    compactPreview: { type: Boolean, default: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name must not exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [160, 'Email must not exceed 160 characters'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    emailVerified: {
      type: Boolean,
      default: true,
    },
    profile: {
      type: userProfileSchema,
      default: () => ({}),
    },
    preferences: {
      type: userPreferencesSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toSafeDTO = function toSafeDTO() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    emailVerified: this.emailVerified,
    profile: this.profile || {},
    preferences: this.preferences || {},
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model('User', userSchema);

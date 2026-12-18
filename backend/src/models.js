import mongoose from 'mongoose';

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    profile: {
      avatarUrl: String,
      preferences: { type: Schema.Types.Mixed, default: {} },
      notifications: { type: Schema.Types.Mixed, default: {} },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const resumeSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, trim: true, maxlength: 120, default: 'Untitled resume' },
    category: { type: String, required: true, maxlength: 80, default: 'Custom' },
    resumePurpose: { type: String, trim: true, maxlength: 80, default: 'custom' },
    templateId: { type: String, default: 'modern', maxlength: 40 },
    selectedTemplate: { type: String, default: 'modern', maxlength: 40 },
    status: { type: String, enum: ['draft', 'completed'], default: 'draft' },
    personalInformation: { type: Schema.Types.Mixed, default: {} },
    profileImage: { type: String, default: '', maxlength: 2048 },
    summary: { type: String, maxlength: 5000, default: '' },
    education: { type: [Schema.Types.Mixed], default: [] },
    experience: { type: [Schema.Types.Mixed], default: [] },
    projects: { type: [Schema.Types.Mixed], default: [] },
    skills: { type: [Schema.Types.Mixed], default: [] },
    certifications: { type: [Schema.Types.Mixed], default: [] },
    additionalInformation: {
      type: Schema.Types.Mixed,
      default: {
        languages: [],
        achievements: [],
        awards: [],
        volunteerExperience: [],
        interests: [],
      },
    },
    achievements: { type: [Schema.Types.Mixed], default: [] },
    languages: { type: [Schema.Types.Mixed], default: [] },
    additionalSections: { type: [Schema.Types.Mixed], default: [] },
  },
  { timestamps: true, strict: true }
);
resumeSchema.index({ userId: 1, updatedAt: -1 });

const mediaAssetSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    token: { type: String, required: true, unique: true },
    mimeType: { type: String, required: true, enum: ['image/jpeg', 'image/png', 'image/webp'] },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);
mediaAssetSchema.index({ token: 1, userId: 1 });

const sessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  refreshTokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
});
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ refreshTokenHash: 1, expiresAt: 1 });

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Resume = mongoose.models.Resume || mongoose.model('Resume', resumeSchema);
export const MediaAsset = mongoose.models.MediaAsset || mongoose.model('MediaAsset', mediaAssetSchema);
export const Session = mongoose.models.Session || mongoose.model('Session', sessionSchema);

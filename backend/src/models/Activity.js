import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  action: {
    type: String,
    enum: [
      'resume_created',
      'resume_updated',
      'resume_duplicated',
      'resume_deleted',
      'ats_checked',
      'profile_updated',
      'password_changed',
    ],
    required: true,
  },
  resumeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume',
    default: null,
  },
  resumeTitle: {
    type: String,
    default: '',
    maxlength: 140,
  },
  details: {
    type: String,
    default: '',
    maxlength: 240,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

activitySchema.index({ userId: 1, createdAt: -1 });

export const Activity = mongoose.model('Activity', activitySchema);

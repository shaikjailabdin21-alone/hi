import { Resume } from '../models/Resume.js';
import { Activity } from '../models/Activity.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/sanitize.js';

export async function listUserResumes(userId, { search, category, status } = {}) {
  const filter = { userId };

  if (category) {
    filter.category = category;
  }
  if (status) {
    filter.status = status;
  }
  if (search && search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { title: pattern },
      { 'personalInformation.fullName': pattern },
      { 'personalInformation.professionalTitle': pattern },
    ];
  }

  const [resumes, allUserResumes, recentActivity] = await Promise.all([
    Resume.find(filter).sort({ updatedAt: -1 }),
    Resume.find({ userId }).select('status updatedAt'),
    Activity.find({ userId }).sort({ createdAt: -1 }).limit(10),
  ]);

  const totalResumes = allUserResumes.length;
  const draftResumes = allUserResumes.filter((r) => r.status === 'draft').length;
  const completedResumes = allUserResumes.filter((r) => r.status === 'completed').length;

  return {
    resumes,
    stats: {
      totalResumes,
      draftResumes,
      completedResumes,
      recentlyEditedCount: resumes.slice(0, 5).length,
    },
    recentActivity,
  };
}

export async function createResume(userId, payload) {
  const resume = await Resume.create({
    ...payload,
    userId,
  });

  await Activity.create({
    userId,
    action: 'resume_created',
    resumeId: resume._id,
    resumeTitle: resume.title,
    details: `Created ${resume.category.replace(/-/g, ' ')} resume`,
  });

  return resume;
}

export async function getOwnedResumeById(userId, resumeId) {
  const resume = await Resume.findById(resumeId);
  if (!resume) {
    throw new AppError('Resume not found', 404, 'RESUME_NOT_FOUND');
  }

  if (!resume.userId.equals(userId)) {
    throw new AppError(
      'You do not have permission to access this resume',
      403,
      'FORBIDDEN_RESUME_ACCESS'
    );
  }

  return resume;
}

export async function updateOwnedResume(userId, resumeId, payload) {
  const resume = await getOwnedResumeById(userId, resumeId);

  const updatableFields = [
    'title',
    'category',
    'templateId',
    'status',
    'lastEditedStep',
    'atsScore',
    'personalInformation',
    'summary',
    'education',
    'experience',
    'projects',
    'skills',
    'certifications',
    'achievements',
    'languages',
    'additionalSections',
  ];

  for (const field of updatableFields) {
    if (payload[field] !== undefined) {
      resume[field] = payload[field];
    }
  }

  await resume.save();

  await Activity.create({
    userId,
    action: 'resume_updated',
    resumeId: resume._id,
    resumeTitle: resume.title,
    details: `Updated resume (${resume.status})`,
  });

  return resume;
}

export async function duplicateOwnedResume(userId, resumeId) {
  const source = await getOwnedResumeById(userId, resumeId);
  const plain = source.toObject();

  delete plain._id;
  delete plain.createdAt;
  delete plain.updatedAt;
  delete plain.__v;

  const duplicate = await Resume.create({
    ...plain,
    userId,
    title: `${source.title} (Copy)`.slice(0, 140),
    status: 'draft',
  });

  await Activity.create({
    userId,
    action: 'resume_duplicated',
    resumeId: duplicate._id,
    resumeTitle: duplicate.title,
    details: `Duplicated from "${source.title}"`,
  });

  return duplicate;
}

export async function deleteOwnedResume(userId, resumeId) {
  const resume = await getOwnedResumeById(userId, resumeId);
  const titleSnapshot = resume.title;

  await Resume.deleteOne({ _id: resume._id, userId });

  await Activity.create({
    userId,
    action: 'resume_deleted',
    resumeTitle: titleSnapshot,
    details: `Deleted resume "${titleSnapshot}"`,
  });

  return { deletedId: resumeId };
}

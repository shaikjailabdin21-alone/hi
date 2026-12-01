import { getCategoryById } from '../constants/careerCategories.js';

export function createItemId(prefix = 'item') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyResume({
  category = 'software-developer',
  templateId,
  user = null,
} = {}) {
  const categoryMeta = getCategoryById(category);
  const chosenTemplate = templateId || categoryMeta.defaultTemplate || 'modern-professional';

  return {
    title: `${categoryMeta.title} — Draft`,
    category: categoryMeta.id,
    templateId: chosenTemplate,
    status: 'draft',
    lastEditedStep: 1,
    personalInformation: {
      fullName: user?.name || '',
      professionalTitle: '',
      email: user?.email || '',
      phone: user?.profile?.phone || '',
      location: user?.profile?.location || '',
      linkedin: user?.profile?.linkedin || '',
      github: user?.profile?.github || '',
      website: user?.profile?.website || '',
      profileSummary: '',
    },
    summary: {
      headline: '',
      careerObjective: '',
      description: '',
    },
    education: [],
    experience: [],
    projects: [],
    skills: [],
    certifications: [],
    achievements: [],
    languages: [],
    additionalSections: [],
  };
}

export function hasResumeUserContent(resume) {
  if (!resume) return false;
  const p = resume.personalInformation || {};
  const s = resume.summary || {};

  return Boolean(
    p.fullName?.trim() ||
      p.professionalTitle?.trim() ||
      p.email?.trim() ||
      p.phone?.trim() ||
      p.location?.trim() ||
      p.profileSummary?.trim() ||
      s.headline?.trim() ||
      s.careerObjective?.trim() ||
      s.description?.trim() ||
      (resume.education && resume.education.length > 0) ||
      (resume.experience && resume.experience.length > 0) ||
      (resume.projects && resume.projects.length > 0) ||
      (resume.skills && resume.skills.length > 0) ||
      (resume.certifications && resume.certifications.length > 0) ||
      (resume.achievements && resume.achievements.length > 0) ||
      (resume.languages && resume.languages.length > 0) ||
      (resume.additionalSections && resume.additionalSections.length > 0)
  );
}

export function computeResumeCompletion(resume) {
  const p = resume?.personalInformation || {};
  const s = resume?.summary || {};
  const category = resume?.category || 'custom';

  const checks = [
    {
      label: 'Full Name',
      passed: Boolean(p.fullName?.trim()),
      required: true,
      step: 1,
    },
    {
      label: 'Email Address',
      passed: Boolean(p.email?.trim() && p.email.includes('@')),
      required: true,
      step: 1,
    },
    {
      label: 'Professional Title',
      passed: Boolean(p.professionalTitle?.trim()),
      required: true,
      step: 1,
    },
    {
      label: 'Phone & Location',
      passed: Boolean(p.phone?.trim() && p.location?.trim()),
      required: false,
      step: 1,
    },
    {
      label: 'Summary or Career Objective',
      passed: Boolean(
        s.description?.trim() || s.careerObjective?.trim() || p.profileSummary?.trim()
      ),
      required: true,
      step: 2,
    },
    {
      label: 'Education Entry',
      passed: Boolean(resume?.education?.length > 0),
      required: true,
      step: 3,
    },
    {
      label:
        category === 'student' || category === 'fresher'
          ? 'Projects or Internships'
          : 'Work Experience',
      passed:
        category === 'student' || category === 'fresher'
          ? Boolean(resume?.projects?.length > 0 || resume?.experience?.length > 0)
          : Boolean(resume?.experience?.length > 0),
      required: true,
      step: category === 'student' || category === 'fresher' ? 5 : 4,
    },
    {
      label: 'Skills (at least 3)',
      passed: Boolean((resume?.skills?.length || 0) >= 3),
      required: true,
      step: 6,
    },
    {
      label: 'Certifications or Achievements',
      passed: Boolean(
        (resume?.certifications?.length || 0) > 0 ||
          (resume?.achievements?.length || 0) > 0
      ),
      required: false,
      step: 7,
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const percentage = Math.round((passedCount / checks.length) * 100);
  const missingRequiredFields = checks.filter((c) => c.required && !c.passed);

  return {
    percentage,
    checks,
    missingRequiredFields,
  };
}

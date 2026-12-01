import { Resume } from '../models/Resume.js';
import { Activity } from '../models/Activity.js';
import { AppError } from '../utils/AppError.js';

const CATEGORY_CORE_KEYWORDS = {
  student: ['education', 'project', 'coursework', 'internship', 'research', 'teamwork'],
  fresher: ['objective', 'project', 'internship', 'skills', 'git', 'collaboration'],
  'experienced-professional': ['led', 'delivered', 'stakeholder', 'strategy', 'metrics', 'impact'],
  'software-developer': ['api', 'database', 'git', 'testing', 'architecture', 'backend', 'frontend'],
  'frontend-developer': ['react', 'javascript', 'typescript', 'css', 'responsive', 'accessibility', 'ui'],
  'backend-developer': ['node', 'api', 'database', 'authentication', 'security', 'docker', 'sql'],
  'full-stack-developer': ['react', 'node', 'api', 'database', 'typescript', 'deployment', 'testing'],
  'data-analyst': ['sql', 'python', 'excel', 'power bi', 'tableau', 'dashboard', 'analysis'],
  'data-scientist': ['python', 'machine learning', 'statistics', 'pandas', 'model', 'sql'],
  'ai-ml-engineer': ['python', 'pytorch', 'tensorflow', 'llm', 'model', 'training', 'deployment'],
  teacher: ['curriculum', 'lesson', 'classroom', 'assessment', 'students', 'instruction'],
  professor: ['research', 'publications', 'teaching', 'curriculum', 'grants', 'mentoring'],
  'mechanical-engineer': ['cad', 'solidworks', 'autocad', 'fea', 'design', 'manufacturing', 'testing'],
  'civil-engineer': ['autocad', 'structural', 'site', 'inspection', 'codes', 'scheduling'],
  'electrical-engineer': ['circuit', 'pcb', 'matlab', 'embedded', 'power', 'testing'],
  'business-analyst': ['requirements', 'stakeholder', 'sql', 'process', 'kpi', 'analysis'],
  marketing: ['campaign', 'seo', 'analytics', 'conversion', 'content', 'growth'],
  hr: ['recruiting', 'onboarding', 'talent', 'compliance', 'employee', 'performance'],
  finance: ['financial', 'forecasting', 'budget', 'excel', 'variance', 'gaap'],
  manager: ['leadership', 'roadmap', 'team', 'delivery', 'kpi', 'budget'],
  custom: ['experience', 'skills', 'achievements', 'education', 'delivery'],
};

const STOP_WORDS = new Set([
  'with', 'that', 'this', 'from', 'your', 'will', 'have', 'been', 'were', 'they',
  'their', 'about', 'into', 'over', 'such', 'more', 'other', 'than', 'then',
  'them', 'these', 'some', 'would', 'could', 'should', 'must', 'using', 'work',
  'role', 'team', 'years', 'experience', 'ability', 'strong', 'skills', 'including',
  'for', 'and', 'the', 'are', 'you', 'our', 'who', 'looking', 'seeking', 'hiring',
  'skilled', 'experienced', 'candidate', 'join', 'required', 'preferred', 'good',
  'excellent', 'knowledge', 'proficient', 'responsibilities', 'qualifications',
  'requirements', 'working', 'across', 'build', 'building', 'support', 'help',
]);

function extractResumePlainText(resume = {}) {
  const parts = [];
  const p = resume.personalInformation || {};
  parts.push(p.fullName, p.professionalTitle, p.profileSummary);
  const s = resume.summary || {};
  parts.push(s.headline, s.careerObjective, s.description);

  for (const edu of resume.education || []) {
    parts.push(edu.institution, edu.degree, edu.fieldOfStudy, edu.description);
  }
  for (const exp of resume.experience || []) {
    parts.push(
      exp.company,
      exp.jobTitle,
      exp.responsibilities,
      exp.achievements,
      exp.teachingSubjects,
      exp.teachingMethods,
      exp.businessImpact
    );
  }
  for (const proj of resume.projects || []) {
    parts.push(
      proj.name,
      proj.role,
      proj.description,
      proj.contributions,
      proj.metrics,
      ...(proj.technologies || [])
    );
  }
  for (const skill of resume.skills || []) {
    parts.push(skill.name, skill.category);
  }
  for (const cert of resume.certifications || []) {
    parts.push(cert.name, cert.issuer);
  }
  for (const ach of resume.achievements || []) {
    parts.push(ach.title, ach.description);
  }
  for (const add of resume.additionalSections || []) {
    parts.push(add.title, add.subtitle, add.organization, add.description, ...(add.items || []));
  }

  return parts.filter(Boolean).join(' ').toLowerCase();
}

function extractKeywordsFromJobDescription(jobDescription = '') {
  const cleaned = String(jobDescription)
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ');

  const tokens = cleaned
    .split(/\s+/)
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  const counts = new Map();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) || 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([word]) => word);
}

export async function analyzeResumeAts({ userId, resumeId, resume, jobDescription = '' }) {
  const category = resume.category || 'custom';
  const personal = resume.personalInformation || {};
  const summary = resume.summary || {};
  const education = resume.education || [];
  const experience = resume.experience || [];
  const projects = resume.projects || [];
  const skills = resume.skills || [];
  const certifications = resume.certifications || [];
  const achievements = resume.achievements || [];

  const fullText = extractResumePlainText(resume);
  const missingInformation = [];
  const improvementSuggestions = [];
  const sectionFeedback = [];

  // 1. Contact Information (max 15)
  let contactScore = 0;
  if (personal.fullName?.trim()) contactScore += 4;
  else missingInformation.push('Full name in Personal Information');
  if (personal.email?.includes('@')) contactScore += 4;
  else missingInformation.push('Valid email address');
  if (personal.phone?.trim()) contactScore += 3;
  else missingInformation.push('Phone number');
  if (personal.location?.trim()) contactScore += 2;
  if (personal.linkedin?.trim() || personal.github?.trim()) contactScore += 2;
  else improvementSuggestions.push('Add a LinkedIn or GitHub profile URL for verification.');

  sectionFeedback.push({
    section: 'Contact Information',
    score: Math.round((contactScore / 15) * 100),
    status: contactScore >= 13 ? 'strong' : contactScore >= 9 ? 'good' : 'needs_work',
    feedback:
      contactScore >= 13
        ? 'Contact details are complete and parser-friendly.'
        : 'Add missing contact fields (email, phone, location, LinkedIn/GitHub).',
  });

  // 2. Section Completeness (max 25)
  let completenessScore = 0;
  const hasSummary = Boolean(
    summary.description?.trim() || summary.careerObjective?.trim() || personal.profileSummary?.trim()
  );
  if (hasSummary) completenessScore += 6;
  else missingInformation.push('Professional Summary or Career Objective');

  if (education.length > 0) completenessScore += 6;
  else missingInformation.push('Education record');

  if (experience.length > 0 || (['student', 'fresher'].includes(category) && projects.length > 0)) {
    completenessScore += 7;
  } else {
    missingInformation.push('Work Experience or substantial Projects');
  }

  if (skills.length >= 4) completenessScore += 4;
  else missingInformation.push('Skills section with at least 4 skills');

  if (certifications.length > 0 || achievements.length > 0) completenessScore += 2;

  sectionFeedback.push({
    section: 'Section Completeness',
    score: Math.round((completenessScore / 25) * 100),
    status: completenessScore >= 20 ? 'strong' : completenessScore >= 14 ? 'good' : 'needs_work',
    feedback: hasSummary
      ? 'Core resume sections are structured properly.'
      : 'Include a targeted summary or objective tailored to your target role.',
  });

  // 3. Skill Coverage (max 20)
  let skillScore = 0;
  if (skills.length >= 10) skillScore = 20;
  else if (skills.length >= 6) skillScore = 15;
  else if (skills.length >= 3) skillScore = 10;
  else skillScore = skills.length * 3;

  if (skills.length < 6) {
    improvementSuggestions.push(
      `Expand your Skills section (currently ${skills.length}) with verified technical and domain competencies.`
    );
  }

  sectionFeedback.push({
    section: 'Skill Coverage',
    score: Math.round((skillScore / 20) * 100),
    status: skillScore >= 15 ? 'strong' : skillScore >= 10 ? 'good' : 'needs_work',
    feedback:
      skillScore >= 15
        ? `${skills.length} skills listed across clear competencies.`
        : 'Add more role-specific tools, languages, and core competencies.',
  });

  // 4. Formatting Consistency & Readability (max 20)
  let readabilityScore = 20;
  const hasFirstPerson = /\b(i|my|me)\b/i.test(
    `${summary.description || ''} ${experience.map((e) => e.responsibilities).join(' ')}`
  );
  if (hasFirstPerson) {
    readabilityScore -= 4;
    improvementSuggestions.push(
      'Replace first-person pronouns ("I", "my") with direct action verbs.'
    );
  }
  const hasQuantifiedImpact = /\d+%|\$\d+|\b\d+\+?\s*(users|clients|projects|students|hours|days|ms|x)\b/i.test(
    fullText
  );
  if (!hasQuantifiedImpact && experience.length + projects.length > 0) {
    readabilityScore -= 4;
    improvementSuggestions.push(
      'Quantify verified impact where possible (e.g., percentage improvements, scale, or delivery milestones).'
    );
  }
  const missingDates = [...experience, ...education].some(
    (entry) => !entry.startDate?.trim()
  );
  if (missingDates) {
    readabilityScore -= 4;
    improvementSuggestions.push('Ensure all education and experience entries include start/end dates.');
  }
  readabilityScore = Math.max(4, readabilityScore);

  sectionFeedback.push({
    section: 'Formatting & Readability',
    score: Math.round((readabilityScore / 20) * 100),
    status: readabilityScore >= 16 ? 'strong' : readabilityScore >= 12 ? 'good' : 'needs_work',
    feedback:
      readabilityScore >= 16
        ? 'Consistent dates, concise bullets, and active resume voice.'
        : 'Tighten date consistency, remove first-person pronouns, and quantify verified outcomes.',
  });

  // 5. Keyword & Job Description Relevance (max 20)
  const targetKeywords = jobDescription.trim()
    ? extractKeywordsFromJobDescription(jobDescription)
    : CATEGORY_CORE_KEYWORDS[category] || CATEGORY_CORE_KEYWORDS.custom;

  const matchedKeywords = [];
  const missingKeywords = [];
  for (const kw of targetKeywords) {
    if (fullText.includes(kw.toLowerCase())) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const matchRate = targetKeywords.length
    ? Math.round((matchedKeywords.length / targetKeywords.length) * 100)
    : 75;
  const keywordScore = Math.round((matchRate / 100) * 20);

  if (missingKeywords.length > 0) {
    improvementSuggestions.push(
      `Consider incorporating relevant verified keywords if applicable: ${missingKeywords
        .slice(0, 6)
        .join(', ')}.`
    );
  }

  sectionFeedback.push({
    section: jobDescription.trim() ? 'Job Description Match' : 'Role Keyword Relevance',
    score: matchRate,
    status: matchRate >= 70 ? 'strong' : matchRate >= 45 ? 'good' : 'needs_work',
    feedback: `Matched ${matchedKeywords.length} of ${targetKeywords.length} priority keywords.`,
  });

  const overallScore = Math.min(
    100,
    Math.max(0, contactScore + completenessScore + skillScore + readabilityScore + keywordScore)
  );

  // Persist latest ATS score if attached to an owned saved resume
  if (resumeId && userId) {
    const existingResume = await Resume.findById(resumeId);
    if (!existingResume) {
      throw new AppError('Resume not found', 404, 'RESUME_NOT_FOUND');
    }
    if (!existingResume.userId.equals(userId)) {
      throw new AppError('Forbidden resume access', 403, 'FORBIDDEN_RESUME_ACCESS');
    }
    existingResume.atsScore = overallScore;
    await existingResume.save();
    await Activity.create({
      userId,
      action: 'ats_checked',
      resumeId: existingResume._id,
      resumeTitle: existingResume.title,
      details: `Ran ATS analysis (Score: ${overallScore}/100)`,
    });
  }

  return {
    overallScore,
    breakdown: {
      contactInformation: Math.round((contactScore / 15) * 100),
      sectionCompleteness: Math.round((completenessScore / 25) * 100),
      skillCoverage: Math.round((skillScore / 20) * 100),
      formattingAndReadability: Math.round((readabilityScore / 20) * 100),
      keywordRelevance: matchRate,
    },
    sectionFeedback,
    missingInformation,
    improvementSuggestions,
    keywordAnalysis: {
      matchedKeywords,
      missingKeywords: missingKeywords.slice(0, 12),
      matchRate,
      analyzedAgainstJobDescription: Boolean(jobDescription.trim()),
    },
    disclaimer:
      'ATS analysis evaluates structural clarity, completeness, and keyword alignment. It does not guarantee automated ATS acceptance or job selection.',
  };
}

export const WIZARD_STEPS = [
  { id: 1, key: 'personal', title: 'Personal Information', subtitle: 'Your contact details, links, and professional summary.' },
  { id: 2, key: 'photo', title: 'Profile Picture', subtitle: 'Optional portrait with crop and reposition controls.' },
  { id: 3, key: 'education', title: 'Education', subtitle: 'Academic background, degrees, and coursework.' },
  { id: 4, key: 'experience', title: 'Work Experience', subtitle: 'Roles, responsibilities, and measurable achievements.' },
  { id: 5, key: 'skills', title: 'Technical Skills', subtitle: 'Languages, frameworks, databases, and tools.' },
  { id: 6, key: 'projects', title: 'Projects', subtitle: 'Notable applications, technologies, and repositories.' },
  { id: 7, key: 'certifications', title: 'Certifications', subtitle: 'Verified credentials and issuing organizations.' },
  { id: 8, key: 'additional', title: 'Additional Information', subtitle: 'Optional languages, awards, volunteering, and interests.' },
  { id: 9, key: 'preview', title: 'Resume Preview', subtitle: 'Choose a template, review your A4 layout, save, and export.' },
];

export const SKILL_CATEGORIES = [
  { id: 'Programming Languages', placeholder: 'e.g. TypeScript, Python, Java', suggestions: ['JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'Go'] },
  { id: 'Frontend Technologies', placeholder: 'e.g. React, HTML5, CSS3', suggestions: ['React', 'Next.js', 'HTML5', 'CSS3', 'Tailwind CSS'] },
  { id: 'Backend Technologies', placeholder: 'e.g. Node.js, REST APIs, GraphQL', suggestions: ['Node.js', 'Express.js', 'REST APIs', 'GraphQL', 'Microservices'] },
  { id: 'Databases', placeholder: 'e.g. MongoDB, PostgreSQL, Redis', suggestions: ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis'] },
  { id: 'Frameworks', placeholder: 'e.g. Express, Django, Spring Boot', suggestions: ['Express.js', 'Redux', 'Vite', 'FastAPI'] },
  { id: 'Tools and Technologies', placeholder: 'e.g. Git, Docker, AWS', suggestions: ['Git', 'Docker', 'AWS', 'CI/CD', 'Linux'] },
];

export const ADDITIONAL_GROUPS = [
  { key: 'languages', label: 'Languages', placeholder: 'e.g. English (Fluent), Hindi (Native)' },
  { key: 'achievements', label: 'Achievements', placeholder: 'e.g. Led migration reducing API latency by 35%' },
  { key: 'awards', label: 'Awards', placeholder: 'e.g. Best Capstone Project 2025' },
  { key: 'volunteerExperience', label: 'Volunteer Experience', placeholder: 'e.g. Coding Mentor at Local Tech Meetup' },
  { key: 'interests', label: 'Interests', placeholder: 'e.g. Open-source systems, UI accessibility' },
];

export const TEMPLATES = [
  { id: 'modern', name: 'Modern Professional', tag: 'MOST POPULAR', desc: 'A confident layout with a crisp, contemporary feel.', color: '#7658f7' },
  { id: 'minimal', name: 'The Minimalist', tag: 'CLEAN & CLEAR', desc: 'Thoughtful typography and generous breathing room.', color: '#2f6570' },
  { id: 'corporate', name: 'Corporate Classic', tag: 'TIMELESS', desc: 'A polished, structured format for every industry.', color: '#27466d' },
  { id: 'creative', name: 'Creative Edge', tag: 'STAND OUT', desc: 'Expressive color and a distinct editorial rhythm.', color: '#d68157' },
  { id: 'executive', name: 'Executive', tag: 'LEADERSHIP', desc: 'An elevated profile for senior professionals.', color: '#8b7247' },
  { id: 'student', name: 'Early Career', tag: 'STUDENT', desc: 'Put education, projects, and potential up front.', color: '#467b67' },
  { id: 'fresher', name: 'First Impressions', tag: 'FRESHER', desc: 'Make your skills and momentum count.', color: '#725c90' },
  { id: 'technical', name: 'Technical', tag: 'ENGINEERING', desc: 'Give technical skills and projects room to shine.', color: '#355b92' },
  { id: 'academic', name: 'Academic', tag: 'ACADEMIC', desc: 'A considered layout for scholarship and teaching.', color: '#795854' },
  { id: 'ats', name: 'ATS Friendly', tag: 'ATS READY', desc: 'Simple, readable structure for applicant systems.', color: '#435d69' },
];

export function createBlankResume(category = 'Custom') {
  return {
    title: 'Untitled resume',
    category,
    templateId: 'modern',
    selectedTemplate: 'modern',
    status: 'draft',
    profileImage: '',
    personalInformation: {
      fullName: '',
      professionalTitle: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      github: '',
      website: '',
      summary: '',
    },
    summary: '',
    education: [],
    experience: [],
    skills: [],
    projects: [],
    certifications: [],
    additionalInformation: {
      languages: [],
      achievements: [],
      awards: [],
      volunteerExperience: [],
      interests: [],
    },
  };
}

export function normalizeResumeData(raw = {}) {
  const base = createBlankResume(raw.category || 'Custom');
  const p = raw.personalInformation || {};
  const summary = raw.summary ?? p.summary ?? '';
  const selectedTemplate = raw.selectedTemplate || raw.templateId || 'modern';

  const rawAdd = raw.additionalInformation || {};
  const legacyAchievements = Array.isArray(raw.achievements)
    ? raw.achievements
        .map((item) => (typeof item === 'string' ? item : [item?.title, item?.description].filter(Boolean).join(' — ')))
        .filter(Boolean)
    : [];
  const legacyLanguages = Array.isArray(raw.languages)
    ? raw.languages.map((item) => (typeof item === 'string' ? item : item?.name || '')).filter(Boolean)
    : [];

  return {
    ...base,
    ...raw,
    templateId: selectedTemplate,
    selectedTemplate,
    profileImage: raw.profileImage || '',
    summary,
    personalInformation: {
      ...base.personalInformation,
      ...p,
      summary,
    },
    education: Array.isArray(raw.education) ? raw.education : [],
    experience: Array.isArray(raw.experience) ? raw.experience : [],
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    projects: Array.isArray(raw.projects) ? raw.projects : [],
    certifications: Array.isArray(raw.certifications) ? raw.certifications : [],
    additionalInformation: {
      languages: Array.isArray(rawAdd.languages) ? rawAdd.languages : legacyLanguages,
      achievements: Array.isArray(rawAdd.achievements) ? rawAdd.achievements : legacyAchievements,
      awards: Array.isArray(rawAdd.awards) ? rawAdd.awards : [],
      volunteerExperience: Array.isArray(rawAdd.volunteerExperience) ? rawAdd.volunteerExperience : [],
      interests: Array.isArray(rawAdd.interests) ? rawAdd.interests : [],
    },
  };
}

/**
 * Group skills[] (both categorized {category, name} entries and plain strings)
 * so every template and exporter can display clean categorized groups.
 */
export function groupSkillsByCategory(skills = []) {
  const knownCategories = new Set(SKILL_CATEGORIES.map((c) => c.id));
  const grouped = new Map();
  for (const cat of SKILL_CATEGORIES) {
    grouped.set(cat.id, []);
  }
  const general = [];

  for (const entry of skills) {
    if (typeof entry === 'string') {
      const trimmed = entry.trim();
      if (trimmed && !general.includes(trimmed)) general.push(trimmed);
      continue;
    }
    if (entry && typeof entry === 'object') {
      const name = String(entry.name || entry.label || '').trim();
      if (!name) continue;
      const cat = String(entry.category || '').trim();
      if (knownCategories.has(cat)) {
        const list = grouped.get(cat);
        if (!list.includes(name)) list.push(name);
      } else if (!general.includes(name)) {
        general.push(name);
      }
    }
  }

  const result = [];
  for (const [category, items] of grouped.entries()) {
    if (items.length > 0) result.push({ category, items });
  }
  if (general.length > 0) {
    result.push({ category: 'General Skills', items: general });
  }
  return result;
}

export function validateStepData(stepId, resume) {
  const data = normalizeResumeData(resume);
  const info = data.personalInformation;

  if (stepId === 1) {
    if (!info.fullName || info.fullName.trim().length < 2) {
      return { valid: false, message: 'Please enter your full name (at least 2 characters).' };
    }
    if (!info.professionalTitle || info.professionalTitle.trim().length < 2) {
      return { valid: false, message: 'Please enter your professional title.' };
    }
    const email = (info.email || '').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { valid: false, message: 'Please enter a valid email address.' };
    }
    return { valid: true, message: '' };
  }

  if (stepId === 3) {
    for (let i = 0; i < data.education.length; i += 1) {
      const item = data.education[i] || {};
      if (!String(item.institution || '').trim()) {
        return { valid: false, message: `Education ${i + 1}: Institution name is required.` };
      }
      if (!String(item.degree || '').trim()) {
        return { valid: false, message: `Education ${i + 1}: Degree is required.` };
      }
    }
  }

  if (stepId === 4) {
    for (let i = 0; i < data.experience.length; i += 1) {
      const item = data.experience[i] || {};
      if (!String(item.company || '').trim()) {
        return { valid: false, message: `Experience ${i + 1}: Company name is required.` };
      }
      if (!String(item.jobTitle || item.title || '').trim()) {
        return { valid: false, message: `Experience ${i + 1}: Job title is required.` };
      }
    }
  }

  if (stepId === 6) {
    for (let i = 0; i < data.projects.length; i += 1) {
      const item = data.projects[i] || {};
      if (!String(item.name || '').trim()) {
        return { valid: false, message: `Project ${i + 1}: Project name is required.` };
      }
    }
  }

  if (stepId === 7) {
    for (let i = 0; i < data.certifications.length; i += 1) {
      const item = data.certifications[i] || {};
      if (!String(item.name || '').trim()) {
        return { valid: false, message: `Certification ${i + 1}: Certification name is required.` };
      }
      if (!String(item.organization || '').trim()) {
        return { valid: false, message: `Certification ${i + 1}: Issuing organization is required.` };
      }
    }
  }

  return { valid: true, message: '' };
}

export function getCompletedStepIds(resume) {
  const data = normalizeResumeData(resume);
  const info = data.personalInformation;
  const completed = new Set();

  if (info.fullName?.trim() && info.professionalTitle?.trim() && info.email?.trim()) {
    completed.add(1);
  }
  if (data.profileImage) completed.add(2);
  if (data.education.length > 0 && validateStepData(3, data).valid) completed.add(3);
  if (data.experience.length > 0 && validateStepData(4, data).valid) completed.add(4);
  if (data.skills.length > 0) completed.add(5);
  if (data.projects.length > 0 && validateStepData(6, data).valid) completed.add(6);
  if (data.certifications.length > 0 && validateStepData(7, data).valid) completed.add(7);
  if (ADDITIONAL_GROUPS.some((g) => (data.additionalInformation[g.key] || []).length > 0)) {
    completed.add(8);
  }
  return completed;
}

export function computeWizardProgress(currentStep, completedSet) {
  // Combine visited/current progression and section completion out of 9 steps cleanly
  const furthest = Math.max(1, Math.min(9, currentStep));
  const byStep = Math.round((furthest / 9) * 100);
  const byCompleted = Math.round(((completedSet.size + (currentStep === 9 ? 1 : 0)) / 9) * 100);
  return Math.max(byStep, byCompleted);
}

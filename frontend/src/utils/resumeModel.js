export const RESUME_PURPOSES = [
  {
    id: 'student',
    title: 'Student Resume',
    description: 'Emphasizes Career Objective, Education, Technical Skills, Academic Projects, Achievements, and Languages.',
    icon: 'GraduationCap',
    recommendedTemplate: 'student',
    summaryLabel: 'Career Objective',
    summaryPlaceholder: 'Motivated university student seeking opportunities to apply coursework and academic projects in real-world engineering teams.',
    stepSequence: ['personal', 'photo', 'education', 'skills', 'projects', 'certifications', 'additional', 'preview'],
    stepOverrides: {
      projects: { title: 'Academic Projects', subtitle: 'Highlight capstone, coursework, and research projects.' },
      additional: { title: 'Achievements & Languages', subtitle: 'Optional honors, awards, and spoken languages.' },
    },
    additionalKeys: ['achievements', 'languages', 'awards', 'volunteerExperience', 'interests'],
  },
  {
    id: 'internship',
    title: 'Internship Resume',
    description: 'Tailored for internships with Career Objective, Education, Projects, Relevant Coursework, and Extracurriculars.',
    icon: 'Sparkles',
    recommendedTemplate: 'student',
    summaryLabel: 'Career Objective',
    summaryPlaceholder: 'Enthusiastic candidate seeking a summer/semester internship to contribute technical skills and learn from experienced mentors.',
    stepSequence: ['personal', 'photo', 'education', 'skills', 'projects', 'additional', 'certifications', 'preview'],
    stepOverrides: {
      skills: { title: 'Skills', subtitle: 'Technical and transferable skills relevant to the internship.' },
      additional: { title: 'Coursework & Extracurriculars', subtitle: 'Relevant coursework, clubs, leadership, and languages.' },
    },
    additionalKeys: ['relevantCoursework', 'extracurricularActivities', 'languages', 'achievements', 'awards'],
  },
  {
    id: 'engineering',
    title: 'Engineering Resume',
    description: 'Balances Education, Engineering Skills, Technical Projects, Internship Experience, and Tools & Technologies.',
    icon: 'Settings',
    recommendedTemplate: 'technical',
    summaryLabel: 'Professional Summary',
    summaryPlaceholder: 'Detail-oriented engineer experienced in systems design, technical projects, prototyping, and cross-functional delivery.',
    stepSequence: ['personal', 'photo', 'education', 'skills', 'projects', 'experience', 'certifications', 'additional', 'preview'],
    stepOverrides: {
      skills: { title: 'Engineering Skills & Tools', subtitle: 'Core engineering domains, languages, and Tools & Technologies.' },
      projects: { title: 'Technical Projects', subtitle: 'Design, simulation, hardware, or software engineering projects.' },
      experience: { title: 'Internship & Work Experience', subtitle: 'Engineering internships, co-ops, and full-time roles.' },
    },
    additionalKeys: ['awards', 'achievements', 'languages', 'volunteerExperience', 'interests'],
  },
  {
    id: 'software',
    title: 'IT & Software Developer Resume',
    description: 'Puts Programming Languages, Frameworks, Work Experience, Projects, GitHub, and Portfolio front and center.',
    icon: 'Zap',
    recommendedTemplate: 'technical',
    summaryLabel: 'Professional Summary',
    summaryPlaceholder: 'Software developer skilled in full-stack architecture, clean code, scalable APIs, and modern web frameworks.',
    stepSequence: ['personal', 'photo', 'skills', 'experience', 'projects', 'education', 'certifications', 'additional', 'preview'],
    stepOverrides: {
      personal: { title: 'Personal Information & Developer Links', subtitle: 'Include GitHub and Portfolio links along with your summary.' },
      skills: { title: 'Programming Languages & Technical Stack', subtitle: 'Add Programming Languages, Frontend, Backend, Databases, Frameworks & Tools.' },
    },
    additionalKeys: ['achievements', 'awards', 'languages', 'volunteerExperience', 'interests'],
  },
  {
    id: 'fresher',
    title: 'Fresher Resume',
    description: 'Clean graduate layout highlighting potential, core skills, starter projects, and certifications.',
    icon: 'FileText',
    recommendedTemplate: 'fresher',
    summaryLabel: 'Career Objective',
    summaryPlaceholder: 'Recent graduate eager to launch a career delivering reliable work and growing within a collaborative team.',
    stepSequence: ['personal', 'photo', 'education', 'skills', 'projects', 'certifications', 'experience', 'additional', 'preview'],
    stepOverrides: {
      experience: { title: 'Internships / Training (Optional)', subtitle: 'Optional internships, apprenticeships, or industrial training.' },
    },
    additionalKeys: ['achievements', 'languages', 'extracurricularActivities', 'awards', 'interests'],
  },
  {
    id: 'professional',
    title: 'Professional Job Resume',
    description: 'Classic impact-focused layout leading with Professional Summary, Work Experience, Achievements, and Certifications.',
    icon: 'BriefcaseBusiness',
    recommendedTemplate: 'corporate',
    summaryLabel: 'Professional Summary',
    summaryPlaceholder: 'Results-driven professional with proven track record leading deliverables, stakeholders, and measurable outcomes.',
    stepSequence: ['personal', 'photo', 'experience', 'education', 'skills', 'certifications', 'additional', 'preview'],
    stepOverrides: {
      additional: { title: 'Achievements & Additional Details', subtitle: 'Highlight notable achievements, awards, and languages.' },
    },
    additionalKeys: ['achievements', 'awards', 'languages', 'volunteerExperience', 'interests'],
  },
  {
    id: 'academic',
    title: 'Academic Resume',
    description: 'Scholarly CV structure emphasizing Education, Research/Academic Projects, Teaching/Experience, and Awards.',
    icon: 'Award',
    recommendedTemplate: 'academic',
    summaryLabel: 'Academic Statement',
    summaryPlaceholder: 'Dedicated researcher and educator focusing on curriculum development, peer-reviewed scholarship, and mentorship.',
    stepSequence: ['personal', 'photo', 'education', 'experience', 'projects', 'certifications', 'skills', 'additional', 'preview'],
    stepOverrides: {
      experience: { title: 'Teaching & Research Experience', subtitle: 'Faculty appointments, research assistantships, and fellowships.' },
      projects: { title: 'Publications & Research Projects', subtitle: 'Key research grants, publications, and scholarly initiatives.' },
    },
    additionalKeys: ['awards', 'achievements', 'languages', 'volunteerExperience', 'interests'],
  },
  {
    id: 'government',
    title: 'Government Job Resume',
    description: 'Structured ATS-ready formal resume highlighting verified qualifications, service history, and certifications.',
    icon: 'ShieldCheck',
    recommendedTemplate: 'ats',
    summaryLabel: 'Career Summary',
    summaryPlaceholder: 'Conscientious public-sector candidate committed to regulatory compliance, administrative precision, and civic service.',
    stepSequence: ['personal', 'photo', 'education', 'experience', 'certifications', 'skills', 'additional', 'preview'],
    stepOverrides: {
      additional: { title: 'Languages & Service Record', subtitle: 'Official languages proficiency, honors, and civic volunteer service.' },
    },
    additionalKeys: ['languages', 'achievements', 'awards', 'volunteerExperience', 'interests'],
  },
  {
    id: 'experienced',
    title: 'Experienced Candidate Resume',
    description: 'Executive format emphasizing leadership scope, senior work experience, measurable KPIs, and strategic skills.',
    icon: 'BarChart3',
    recommendedTemplate: 'executive',
    summaryLabel: 'Executive Summary',
    summaryPlaceholder: 'Senior leader with extensive experience scaling organizations, mentoring teams, and driving revenue & operational impact.',
    stepSequence: ['personal', 'photo', 'experience', 'skills', 'education', 'projects', 'certifications', 'additional', 'preview'],
    stepOverrides: {
      experience: { title: 'Leadership & Work Experience', subtitle: 'Focus on measurable outcomes, team scale, and business impact.' },
    },
    additionalKeys: ['awards', 'achievements', 'languages', 'volunteerExperience', 'interests'],
  },
  {
    id: 'custom',
    title: 'Custom Resume',
    description: 'Flexible all-section resume builder so you can tailor every step to any unique role or career pivot.',
    icon: 'LayoutTemplate',
    recommendedTemplate: 'modern',
    summaryLabel: 'Professional Summary',
    summaryPlaceholder: 'Concise summary of your experience, core strengths, and the role you are targeting.',
    stepSequence: ['personal', 'photo', 'education', 'experience', 'skills', 'projects', 'certifications', 'additional', 'preview'],
    stepOverrides: {},
    additionalKeys: ['languages', 'achievements', 'awards', 'volunteerExperience', 'interests', 'relevantCoursework', 'extracurricularActivities'],
  },
];

const BASE_STEP_META = {
  personal: { key: 'personal', title: 'Personal Information', subtitle: 'Your contact details, links, and summary.' },
  photo: { key: 'photo', title: 'Profile Picture', subtitle: 'Optional portrait with crop and reposition controls.' },
  education: { key: 'education', title: 'Education', subtitle: 'Academic background, degrees, and coursework.' },
  experience: { key: 'experience', title: 'Work Experience', subtitle: 'Roles, responsibilities, and measurable achievements.' },
  skills: { key: 'skills', title: 'Technical Skills', subtitle: 'Languages, frameworks, databases, and tools.' },
  projects: { key: 'projects', title: 'Projects', subtitle: 'Notable applications, technologies, and repositories.' },
  certifications: { key: 'certifications', title: 'Certifications', subtitle: 'Verified credentials and issuing organizations.' },
  additional: { key: 'additional', title: 'Additional Information', subtitle: 'Optional coursework, awards, languages, and interests.' },
  preview: { key: 'preview', title: 'Resume Preview', subtitle: 'Choose a template, review your A4 layout, save, and export.' },
};

export function resolvePurpose(rawPurposeOrCategory) {
  const query = String(rawPurposeOrCategory || '').trim().toLowerCase();
  if (!query) return RESUME_PURPOSES[RESUME_PURPOSES.length - 1];
  const exact = RESUME_PURPOSES.find(
    (p) =>
      p.id === query ||
      p.title.toLowerCase() === query ||
      p.title.toLowerCase().replace(/\s+resume$/, '') === query
  );
  if (exact) return exact;
  if (query.includes('intern')) return RESUME_PURPOSES.find((p) => p.id === 'internship');
  if (query.includes('student')) return RESUME_PURPOSES.find((p) => p.id === 'student');
  if (query.includes('engineer')) return RESUME_PURPOSES.find((p) => p.id === 'engineering');
  if (query.includes('software') || query.includes('developer') || query.includes('it')) {
    return RESUME_PURPOSES.find((p) => p.id === 'software');
  }
  if (query.includes('fresher')) return RESUME_PURPOSES.find((p) => p.id === 'fresher');
  if (query.includes('academic') || query.includes('professor') || query.includes('teacher')) {
    return RESUME_PURPOSES.find((p) => p.id === 'academic');
  }
  if (query.includes('government')) return RESUME_PURPOSES.find((p) => p.id === 'government');
  if (query.includes('experienced') || query.includes('senior') || query.includes('manager')) {
    return RESUME_PURPOSES.find((p) => p.id === 'experienced');
  }
  if (query.includes('professional') || query.includes('business') || query.includes('finance')) {
    return RESUME_PURPOSES.find((p) => p.id === 'professional');
  }
  return RESUME_PURPOSES[RESUME_PURPOSES.length - 1];
}

export function getWizardStepsForPurpose(rawPurposeOrCategory) {
  const purpose = resolvePurpose(rawPurposeOrCategory);
  return purpose.stepSequence.map((stepKey, idx) => {
    const base = BASE_STEP_META[stepKey];
    const override = purpose.stepOverrides?.[stepKey] || {};
    return {
      ...base,
      ...override,
      id: idx + 1,
    };
  });
}

export const WIZARD_STEPS = getWizardStepsForPurpose('custom');

export const SKILL_CATEGORIES = [
  { id: 'Programming Languages', placeholder: 'e.g. TypeScript, Python, Java', suggestions: ['JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'Go'] },
  { id: 'Frontend Technologies', placeholder: 'e.g. React, HTML5, CSS3', suggestions: ['React', 'Next.js', 'HTML5', 'CSS3', 'Tailwind CSS'] },
  { id: 'Backend Technologies', placeholder: 'e.g. Node.js, REST APIs, GraphQL', suggestions: ['Node.js', 'Express.js', 'REST APIs', 'GraphQL', 'Microservices'] },
  { id: 'Databases', placeholder: 'e.g. MongoDB, PostgreSQL, Redis', suggestions: ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis'] },
  { id: 'Frameworks', placeholder: 'e.g. Express, Django, Spring Boot', suggestions: ['Express.js', 'Redux', 'Vite', 'FastAPI'] },
  { id: 'Tools and Technologies', placeholder: 'e.g. Git, Docker, AWS', suggestions: ['Git', 'Docker', 'AWS', 'CI/CD', 'Linux'] },
];

export const ADDITIONAL_GROUPS = [
  { key: 'relevantCoursework', label: 'Relevant Coursework', placeholder: 'e.g. Data Structures, Operating Systems, DBMS' },
  { key: 'extracurricularActivities', label: 'Extracurricular Activities', placeholder: 'e.g. IEEE Student Chapter Lead, Hackathon Organizer' },
  { key: 'languages', label: 'Languages', placeholder: 'e.g. English (Fluent), Hindi (Native)' },
  { key: 'achievements', label: 'Achievements', placeholder: 'e.g. Led migration reducing API latency by 35%' },
  { key: 'awards', label: 'Awards', placeholder: 'e.g. Best Capstone Project 2025' },
  { key: 'volunteerExperience', label: 'Volunteer Experience', placeholder: 'e.g. Coding Mentor at Local Tech Meetup' },
  { key: 'interests', label: 'Interests', placeholder: 'e.g. Open-source systems, UI accessibility' },
];

export const TEMPLATE_CATEGORIES = ['All', 'Modern', 'Professional', 'Minimal', 'Creative', 'ATS-Friendly', 'Executive'];

export const TEMPLATES = [
  { id: 'modern', name: 'Modern Professional', category: 'Modern', tag: 'MODERN', desc: 'Tinted header banner with bold geometric accents and structured scannability.', color: '#7658f7', suitableFor: ['student', 'engineering', 'software', 'fresher', 'custom'] },
  { id: 'corporate', name: 'Corporate Classic', category: 'Professional', tag: 'PROFESSIONAL', desc: 'Centered executive masthead with solid navy top rule and formal hierarchy.', color: '#27466d', suitableFor: ['professional', 'experienced', 'government', 'custom'] },
  { id: 'minimal', name: 'The Minimalist', category: 'Minimal', tag: 'MINIMAL', desc: 'Editorial Georgia serif typography with spacious margins and subtle hairlines.', color: '#2f6570', suitableFor: ['academic', 'professional', 'student', 'custom'] },
  { id: 'creative', name: 'Creative Edge', category: 'Creative', tag: 'CREATIVE', desc: 'Two-column sidebar layout pairing colored contact/skills rail with main story.', color: '#d68157', suitableFor: ['software', 'student', 'fresher', 'custom'] },
  { id: 'ats', name: 'ATS Friendly', category: 'ATS-Friendly', tag: 'ATS-FRIENDLY', desc: 'Pure single-column ATS parser format with crisp uppercase bars and zero noise.', color: '#435d69', suitableFor: ['software', 'engineering', 'fresher', 'professional', 'experienced', 'government', 'internship'] },
  { id: 'executive', name: 'Executive Leadership', category: 'Executive', tag: 'EXECUTIVE', desc: 'High-authority warm-gold double borders and spotlighted executive profile.', color: '#8b7247', suitableFor: ['experienced', 'professional', 'government'] },
  { id: 'student', name: 'Campus & Early Career', category: 'Modern', tag: 'EARLY CAREER', desc: 'Fresh green-tinted header designed for coursework, grades, and projects.', color: '#467b67', suitableFor: ['student', 'internship', 'fresher'] },
  { id: 'technical', name: 'Tech Stack Architect', category: 'ATS-Friendly', tag: 'TECHNICAL', desc: 'Dark slate header block highlighting programming languages and live repo links.', color: '#355b92', suitableFor: ['software', 'engineering', 'internship'] },
  { id: 'fresher', name: 'First Impressions', category: 'Creative', tag: 'FRESHER', desc: 'Two-column dark-indigo sidebar rail tailored for first-time applicants.', color: '#725c90', suitableFor: ['fresher', 'student', 'internship'] },
  { id: 'academic', name: 'Academic Curriculum Vitae', category: 'Minimal', tag: 'ACADEMIC', desc: 'Classical scholarly typography centered on research, awards, and education.', color: '#795854', suitableFor: ['academic', 'government'] },
];

export function createBlankResume(purposeOrCategory = 'custom') {
  const purpose = resolvePurpose(purposeOrCategory);
  return {
    title: 'Untitled resume',
    category: purpose.title,
    resumePurpose: purpose.id,
    templateId: purpose.recommendedTemplate || 'modern',
    selectedTemplate: purpose.recommendedTemplate || 'modern',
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
      relevantCoursework: [],
      extracurricularActivities: [],
      languages: [],
      achievements: [],
      awards: [],
      volunteerExperience: [],
      interests: [],
    },
  };
}

export function normalizeResumeData(raw = {}) {
  const purpose = resolvePurpose(raw.resumePurpose || raw.category || 'custom');
  const base = createBlankResume(purpose.id);
  const p = raw.personalInformation || {};
  const summary = raw.summary ?? p.summary ?? '';
  const selectedTemplate = raw.selectedTemplate || raw.templateId || base.selectedTemplate || 'modern';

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
    category: raw.category || purpose.title,
    resumePurpose: raw.resumePurpose || purpose.id,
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
      relevantCoursework: Array.isArray(rawAdd.relevantCoursework) ? rawAdd.relevantCoursework : [],
      extracurricularActivities: Array.isArray(rawAdd.extracurricularActivities) ? rawAdd.extracurricularActivities : [],
      languages: Array.isArray(rawAdd.languages) ? rawAdd.languages : legacyLanguages,
      achievements: Array.isArray(rawAdd.achievements) ? rawAdd.achievements : legacyAchievements,
      awards: Array.isArray(rawAdd.awards) ? rawAdd.awards : [],
      volunteerExperience: Array.isArray(rawAdd.volunteerExperience) ? rawAdd.volunteerExperience : [],
      interests: Array.isArray(rawAdd.interests) ? rawAdd.interests : [],
    },
  };
}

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

export function validateStepByKey(stepKey, resume) {
  const data = normalizeResumeData(resume);
  const info = data.personalInformation;

  if (stepKey === 'personal') {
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

  if (stepKey === 'education') {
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

  if (stepKey === 'experience') {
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

  if (stepKey === 'projects') {
    for (let i = 0; i < data.projects.length; i += 1) {
      const item = data.projects[i] || {};
      if (!String(item.name || '').trim()) {
        return { valid: false, message: `Project ${i + 1}: Project name is required.` };
      }
    }
  }

  if (stepKey === 'certifications') {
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

export function validateStepData(stepId, resume, steps = WIZARD_STEPS) {
  const stepMeta = steps.find((s) => s.id === stepId);
  if (!stepMeta) return { valid: true, message: '' };
  return validateStepByKey(stepMeta.key, resume);
}

export function getCompletedStepIds(resume, steps = WIZARD_STEPS) {
  const data = normalizeResumeData(resume);
  const info = data.personalInformation;
  const completed = new Set();

  for (const s of steps) {
    if (s.key === 'personal' && info.fullName?.trim() && info.professionalTitle?.trim() && info.email?.trim()) {
      completed.add(s.id);
    } else if (s.key === 'photo' && data.profileImage) {
      completed.add(s.id);
    } else if (s.key === 'education' && data.education.length > 0 && validateStepByKey('education', data).valid) {
      completed.add(s.id);
    } else if (s.key === 'experience' && data.experience.length > 0 && validateStepByKey('experience', data).valid) {
      completed.add(s.id);
    } else if (s.key === 'skills' && data.skills.length > 0) {
      completed.add(s.id);
    } else if (s.key === 'projects' && data.projects.length > 0 && validateStepByKey('projects', data).valid) {
      completed.add(s.id);
    } else if (s.key === 'certifications' && data.certifications.length > 0 && validateStepByKey('certifications', data).valid) {
      completed.add(s.id);
    } else if (
      s.key === 'additional' &&
      ADDITIONAL_GROUPS.some((g) => (data.additionalInformation[g.key] || []).length > 0)
    ) {
      completed.add(s.id);
    }
  }
  return completed;
}

export function computeWizardProgress(currentStep, completedSet, totalSteps = 9) {
  const safeTotal = Math.max(1, totalSteps);
  const furthest = Math.max(1, Math.min(safeTotal, currentStep));
  const byStep = Math.round((furthest / safeTotal) * 100);
  const byCompleted = Math.round(((completedSet.size + (currentStep === safeTotal ? 1 : 0)) / safeTotal) * 100);
  return Math.max(byStep, byCompleted);
}

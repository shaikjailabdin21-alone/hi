import { env } from '../config/env.js';

const VERIFICATION_NOTICE =
  'AI-assisted suggestions are provided to improve clarity and structure. Please review and verify every detail to ensure it accurately reflects your real qualifications and experience.';

const WEAK_PHRASE_REPLACEMENTS = [
  [/\bresponsible for\b/gi, 'Led'],
  [/\bworked on\b/gi, 'Developed'],
  [/\bhelped with\b/gi, 'Contributed to'],
  [/\bhelped to\b/gi, 'Supported'],
  [/\btasked with\b/gi, 'Executed'],
  [/\bhandled\b/gi, 'Managed'],
  [/\bmade\b/gi, 'Engineered'],
  [/\bdid\b/gi, 'Completed'],
  [/\bin order to\b/gi, 'to'],
  [/\ba lot of\b/gi, 'multiple'],
  [/\bvery good at\b/gi, 'proficient in'],
  [/\bgood knowledge of\b/gi, 'working proficiency in'],
];

const FIRST_PERSON_PREFIX = /^(i\s+am\s+|i\s+have\s+|i\s+|my\s+role\s+was\s+to\s+)/i;

const CATEGORY_SKILLS_MAP = {
  student: [
    'Problem Solving',
    'Research & Documentation',
    'Git & GitHub',
    'Team Collaboration',
    'Microsoft Office',
    'Technical Writing',
    'Presentation Skills',
    'Time Management',
  ],
  fresher: [
    'Agile Fundamentals',
    'Version Control (Git)',
    'Debugging & Testing',
    'Communication',
    'Data Structures',
    'Cross-functional Teamwork',
    'Documentation',
  ],
  'experienced-professional': [
    'Strategic Planning',
    'Stakeholder Management',
    'Process Optimization',
    'Cross-functional Leadership',
    'Project Delivery',
    'KPI Tracking',
  ],
  'software-developer': [
    'TypeScript',
    'JavaScript',
    'Node.js',
    'RESTful APIs',
    'SQL & NoSQL Databases',
    'Git',
    'Automated Testing',
    'System Design',
    'Docker',
  ],
  'frontend-developer': [
    'React',
    'TypeScript',
    'HTML5 & CSS3',
    'Tailwind CSS',
    'Accessibility (WCAG)',
    'State Management',
    'Web Performance',
    'Responsive Design',
    'Vitest / Jest',
  ],
  'backend-developer': [
    'Node.js',
    'Express.js',
    'MongoDB',
    'PostgreSQL',
    'Redis',
    'REST & GraphQL APIs',
    'JWT & OAuth Security',
    'Docker',
    'CI/CD Pipelines',
  ],
  'full-stack-developer': [
    'React',
    'Node.js',
    'TypeScript',
    'MongoDB',
    'PostgreSQL',
    'REST APIs',
    'Docker',
    'Cloud Deployment',
    'Automated Testing',
  ],
  'data-analyst': [
    'SQL',
    'Python',
    'Microsoft Excel',
    'Power BI',
    'Tableau',
    'Data Cleaning',
    'Exploratory Data Analysis',
    'A/B Testing',
    'KPI Reporting',
  ],
  'data-scientist': [
    'Python',
    'Pandas & NumPy',
    'Scikit-learn',
    'SQL',
    'Statistical Modeling',
    'Hypothesis Testing',
    'Feature Engineering',
    'Data Visualization',
  ],
  'ai-ml-engineer': [
    'Python',
    'PyTorch',
    'TensorFlow',
    'LLM Integration',
    'Prompt Engineering',
    'Vector Databases',
    'MLOps',
    'Model Evaluation',
    'Docker',
  ],
  teacher: [
    'Curriculum Design',
    'Lesson Planning',
    'Differentiated Instruction',
    'Classroom Management',
    'Formative Assessment',
    'Student Mentoring',
    'EdTech Tools',
  ],
  professor: [
    'Academic Research',
    'Grant Writing',
    'Peer-Reviewed Publishing',
    'Graduate Advising',
    'Curriculum Development',
    'Statistical Analysis',
    'Lecture Delivery',
  ],
  'mechanical-engineer': [
    'SolidWorks',
    'AutoCAD',
    'Finite Element Analysis (FEA)',
    'GD&T',
    'Thermodynamics',
    'CAD Modeling',
    'Rapid Prototyping',
    'Root Cause Analysis',
  ],
  'civil-engineer': [
    'AutoCAD Civil 3D',
    'Structural Analysis',
    'Revit',
    'Site Inspection',
    'Quantity Surveying',
    'Project Scheduling',
    'Building Codes & Safety',
  ],
  'electrical-engineer': [
    'PCB Design',
    'MATLAB & Simulink',
    'Embedded Systems',
    'Power Systems',
    'Circuit Simulation (SPICE)',
    'PLC Programming',
    'Oscilloscope & Lab Testing',
  ],
  'business-analyst': [
    'Requirements Gathering',
    'SQL',
    'BPMN Process Mapping',
    'Jira & Confluence',
    'Stakeholder Workshops',
    'User Stories',
    'Tableau / Power BI',
  ],
  marketing: [
    'SEO & SEM',
    'Content Strategy',
    'Google Analytics',
    'Campaign Attribution',
    'Email Lifecycle Marketing',
    'Conversion Rate Optimization',
    'Copywriting',
  ],
  hr: [
    'Talent Acquisition',
    'Applicant Tracking Systems',
    'Employee Relations',
    'Onboarding Programs',
    'Performance Management',
    'HR Compliance',
    'Compensation Benchmarking',
  ],
  finance: [
    'Financial Modeling',
    'Variance Analysis',
    'Excel (VBA / Pivot Tables)',
    'Budgeting & Forecasting',
    'GAAP / IFRS',
    'Cash Flow Analysis',
    'Risk Assessment',
  ],
  manager: [
    'Team Leadership',
    'OKR & Roadmap Planning',
    'Resource Allocation',
    'Agile Delivery',
    'Cross-functional Alignment',
    'Performance Coaching',
    'Risk Management',
  ],
  custom: [
    'Project Coordination',
    'Communication',
    'Analytical Thinking',
    'Process Improvement',
    'Documentation',
    'Stakeholder Collaboration',
  ],
};

const CONTRACTIONS = [
  [/\bI'm\b/gi, ''],
  [/\bI've\b/gi, 'Have'],
  [/\bdon't\b/gi, 'do not'],
  [/\bcan't\b/gi, 'cannot'],
  [/\bwon't\b/gi, 'will not'],
  [/\bit's\b/gi, 'it is'],
  [/\bthat's\b/gi, 'that is'],
  [/\bdoesn't\b/gi, 'does not'],
  [/\bdidn't\b/gi, 'did not'],
  [/\baren't\b/gi, 'are not'],
  [/\bisn't\b/gi, 'is not'],
];

const FILLER_PATTERN = /\b(actually|basically|literally|very|really|just|simply|totally|quite)\b\s*/gi;

let openaiBlockedUntil = 0;
const disabledGeminiModels = new Map();

function isTestAiBlocked() {
  return (
    (env.isTest || process.env.VITEST === 'true' || process.env.NODE_ENV === 'test') &&
    process.env.ENABLE_TEST_EXTERNAL_AI !== 'true'
  );
}

function parseJsonResponse(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

function expandContractions(text) {
  let out = String(text || '');
  for (const [pattern, replacement] of CONTRACTIONS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function stripFirstPersonPronouns(text) {
  return String(text || '')
    .replace(FIRST_PERSON_PREFIX, '')
    .replace(/\b(i am|i'm|i have|i've|i)\b\s+/gi, '')
    .replace(/\b(my|mine)\b/gi, 'the')
    .replace(/\b(we|our|us)\b/gi, 'team')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanSentence(input) {
  let text = String(input || '').trim();
  if (!text) return '';

  text = expandContractions(text);
  text = text.replace(/\s+/g, ' ');
  text = stripFirstPersonPronouns(text);
  for (const [pattern, replacement] of WEAK_PHRASE_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  text = text.replace(FILLER_PATTERN, '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  text = text.charAt(0).toUpperCase() + text.slice(1);
  if (!/[.!?]$/.test(text)) {
    text += '.';
  }
  return text;
}

function splitIntoLinesOrSentences(text) {
  return String(text || '')
    .split(/\n+|(?<=[.!?])\s+/)
    .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
    .filter(Boolean);
}

function normalizeCandidateText(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

async function tryGeminiModel(model, promptSystem, promptUser, apiKey) {
  const now = Date.now();
  const blockedUntil = disabledGeminiModels.get(model) || 0;
  if (now < blockedUntil) return null;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(6500),
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${promptSystem}\n\n${promptUser}\nReturn strict JSON only.` }],
          },
        ],
        generationConfig: {
          temperature: 0.35,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (response.ok) {
      const json = await response.json();
      const raw = json.candidates?.[0]?.content?.parts?.[0]?.text;
      const parsed = parseJsonResponse(raw);
      if (parsed) return parsed;
    } else if (response.status === 404 || response.status === 401 || response.status === 403) {
      disabledGeminiModels.set(model, Date.now() + 15 * 60 * 1000);
    } else if (response.status === 503 || response.status === 429) {
      disabledGeminiModels.set(model, Date.now() + 60 * 1000);
    }
  } catch {
    // Try next model or fall back cleanly to deterministic engine
  }
  return null;
}

async function tryExternalProvider(promptSystem, promptUser) {
  if (isTestAiBlocked()) {
    return null;
  }

  const geminiKey = (process.env.GEMINI_API_KEY ?? env.ai.geminiApiKey ?? '').trim();
  const openaiKey = (process.env.OPENAI_API_KEY ?? env.ai.openaiApiKey ?? '').trim();
  const configuredModel = (process.env.AI_MODEL ?? env.ai.model ?? '').trim();

  if (geminiKey) {
    const candidateModels = [
      ...new Set(
        [
          configuredModel,
          'gemini-3.5-flash-lite',
          'gemini-flash-lite-latest',
          'gemini-3-flash-preview',
        ].filter(Boolean)
      ),
    ];

    for (const model of candidateModels) {
      const parsed = await tryGeminiModel(model, promptSystem, promptUser, geminiKey);
      if (parsed) return parsed;
    }
  }

  if (openaiKey && Date.now() >= openaiBlockedUntil) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: AbortSignal.timeout(6500),
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.35,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: promptSystem },
            { role: 'user', content: promptUser },
          ],
        }),
      });
      if (response.ok) {
        const json = await response.json();
        const content = json.choices?.[0]?.message?.content;
        const parsed = parseJsonResponse(content);
        if (parsed) return parsed;
      } else if (
        response.status === 401 ||
        response.status === 402 ||
        response.status === 403 ||
        response.status === 429
      ) {
        openaiBlockedUntil = Date.now() + 10 * 60 * 1000;
      }
    } catch {
      // Fall back cleanly to deterministic engine
    }
  }

  return null;
}

const SUMMARY_ACTION_GUIDANCE = {
  improve:
    'Enhance grammar, impact, active verbs, and ATS clarity while keeping similar length. Ensure improvedText is noticeably cleaner than the input.',
  rewrite:
    'Freshly rephrase and restructure sentence flow and phrasing while preserving every original fact accurately.',
  shorten:
    'Condense concisely to 1-2 crisp, punchy sentences removing filler words and redundancy so improvedText is strictly shorter than input.',
  expand:
    'Elaborate thoughtfully into a richer 2-3 sentence summary connecting stated skills/experience to role priorities without inventing fake credentials or stats.',
  professionalize:
    'Elevate tone into formal, executive third-person implied resume language free of casual phrasing or first-person pronouns.',
};

function buildDeterministicSummary({ text, action, roleLabel }) {
  const original = String(text || '').trim();
  const sentences = splitIntoLinesOrSentences(original).map(cleanSentence).filter(Boolean);
  let improvedText = sentences.join(' ').trim() || cleanSentence(original);

  if (action === 'shorten') {
    const stripped = improvedText
      .replace(/\([^)]*\)/g, '')
      .replace(
        /\b(effectively|successfully|dedicated to|passionate about|in order to|a wide range of|various|numerous|comprehensive|extensive)\b\s*/gi,
        ''
      )
      .replace(/\s+/g, ' ')
      .trim();
    let concise = splitIntoLinesOrSentences(stripped).slice(0, 2).join(' ').trim();
    const targetMax = Math.max(48, Math.min(190, Math.floor(original.length * 0.78)));
    if (concise.length >= original.length && original.length > 40) {
      const clauses = concise
        .split(
          /(?<=[;:.!?])\s+|\s+(?:while|with a focus on|focused on|delivering)\s+|,\s+(?=[a-z]+ing\b)/i
        )
        .map((c) => c.replace(/[,;:\s]+$/, '').trim())
        .filter((c) => c.length > 8);
      if (clauses.length > 1) {
        concise = clauses.slice(0, Math.max(1, clauses.length - 1)).join('. ').trim();
      }
      if (concise.length >= original.length) {
        concise = concise
          .replace(/\s+(for|across|within|through|over|toward)\s+[^.;!?]+$/i, '')
          .trim();
      }
      if (concise.length >= original.length) {
        concise = concise.slice(0, targetMax).replace(/\s+\S*$/, '');
      }
    }
    concise = concise.replace(/[,;:\s]+$/, '').trim();
    if (concise && !/[.!?]$/.test(concise)) {
      concise += '.';
    }
    improvedText = concise || improvedText;
  } else if (action === 'expand') {
    const cleanRole = roleLabel || 'target role';
    const hasAlignment = /delivering|aligned with|outcomes|collaborat/i.test(improvedText);
    const addition = hasAlignment
      ? `Brings disciplined execution, clear technical communication, and continuous improvement to ${cleanRole} initiatives (add verified metrics where available).`
      : `Focused on delivering measurable quality, cross-functional collaboration, and dependable outcomes aligned with ${cleanRole} priorities (customize with verified metrics if applicable).`;
    improvedText = `${improvedText} ${addition}`.trim();
  } else if (action === 'professionalize') {
    improvedText = sentences
      .map((s) =>
        s
          .replace(/\bpretty\b/gi, 'highly')
          .replace(/\bgreat\b/gi, 'strong')
          .replace(/\bnice\b/gi, 'effective')
          .replace(/\bgood\b/gi, 'proficient')
          .replace(/\bthings\b/gi, 'initiatives')
          .replace(/\bstuff\b/gi, 'deliverables')
          .replace(/\bgot\b/gi, 'achieved')
          .replace(/\bwant to\b/gi, 'aim to')
          .replace(/\blooking for\b/gi, 'targeting')
          .replace(/\btrying to\b/gi, 'focused on')
          .replace(/\bpassionate about\b/gi, 'specialized in')
          .replace(/\bfolks\b/gi, 'stakeholders')
          .replace(/\bkids\b/gi, 'students')
      )
      .join(' ');
    if (normalizeCandidateText(improvedText) === normalizeCandidateText(original)) {
      const body = improvedText.replace(/^(A|An|The)\s+/i, '').trim();
      improvedText = `Results-oriented professional: ${body}`;
    }
  } else if (action === 'rewrite') {
    let rewritten = improvedText
      .replace(/^Experienced\s+/i, 'Accomplished ')
      .replace(/^Skilled\s+in\s+/i, 'Proficient in ')
      .replace(/^Proficient\s+in\s+/i, 'Bringing hands-on expertise in ')
      .replace(/^Seeking\s+(a|an)\s+/i, 'Targeting $1 ')
      .replace(/\bwith experience in\b/gi, 'specializing in')
      .replace(/\bfocused on\b/gi, 'dedicated to delivering');

    if (normalizeCandidateText(rewritten) === normalizeCandidateText(original)) {
      const lowerStart = rewritten.charAt(0).toLowerCase() + rewritten.slice(1);
      if (/^(building|developing|designing|creating|leading|managing|analyzing|teaching)/i.test(lowerStart)) {
        rewritten = `Focused on ${lowerStart}`;
      } else if (/^focused on\s+/i.test(rewritten)) {
        rewritten = rewritten.replace(/^focused on\s+/i, 'Experienced in ');
      } else {
        const rolePrefix = roleLabel ? `${roleLabel.replace(/\b\w/g, (c) => c.toUpperCase())} background: ` : 'Core profile: ';
        rewritten = `${rolePrefix}${rewritten}`;
      }
    }
    improvedText = rewritten;
  } else {
    // action === 'improve' (default)
    improvedText = improvedText
      .replace(/\betc\.?/gi, '')
      .replace(/\bworked with\b/gi, 'Collaborated with')
      .replace(/\bhelped\b/gi, 'Supported')
      .replace(/\bused\b/gi, 'Leveraged')
      .replace(/\s+\./g, '.')
      .replace(/\s+/g, ' ')
      .trim();

    if (normalizeCandidateText(improvedText) === normalizeCandidateText(original)) {
      if (/^Experienced\s+/i.test(improvedText)) {
        improvedText = improvedText.replace(/^Experienced\s+/i, 'Results-driven ');
      } else if (/^Results-driven\s+/i.test(improvedText)) {
        improvedText = improvedText.replace(/^Results-driven\s+/i, 'Detail-oriented ');
      } else {
        const cleanBody = improvedText.replace(/^(A|An|The)\s+/i, '').trim();
        improvedText = `Results-driven ${cleanBody.charAt(0).toLowerCase()}${cleanBody.slice(1)}`;
      }
    }
  }

  return improvedText;
}

export async function improveSummaryWithAI({ text, action = 'improve', category = 'custom', targetRole = '' }) {
  const roleLabel = targetRole || category.replace(/-/g, ' ');
  const guidance = SUMMARY_ACTION_GUIDANCE[action] || SUMMARY_ACTION_GUIDANCE.improve;
  const systemPrompt =
    `You are an ethical resume writing assistant. ${guidance} Use ONLY facts present in the user input. Never invent employers, degrees, certifications, years of experience, or fake statistics. Return strict JSON: { "improvedText": string, "highlights": string[] }.`;

  const external = await tryExternalProvider(
    systemPrompt,
    `Requested Action: ${action}\nRole context: ${roleLabel}\nOriginal summary text:\n${text}`
  );

  if (
    external &&
    typeof external.improvedText === 'string' &&
    external.improvedText.trim() &&
    normalizeCandidateText(external.improvedText) !== normalizeCandidateText(text)
  ) {
    return {
      improvedText: external.improvedText.trim(),
      highlights: Array.isArray(external.highlights) ? external.highlights.slice(0, 4) : [],
      source: 'llm',
      action,
      verificationNotice: VERIFICATION_NOTICE,
    };
  }

  const improvedText = buildDeterministicSummary({ text, action, roleLabel });

  return {
    improvedText,
    highlights: [
      `Applied "${action}" refinement for ATS readability`,
      'Preserved your real qualifications without fabricating credentials',
    ],
    source: 'engine',
    action,
    verificationNotice: VERIFICATION_NOTICE,
  };
}

export async function rewriteExperienceWithAI({
  jobTitle,
  company,
  text,
  action,
  category,
}) {
  const systemPrompt =
    'You are an ethical resume editor. Rewrite work experience bullets concisely using strong action verbs and existing facts only. Do not invent fake metrics; use [X%] placeholders only when suggesting where the user can fill in real numbers. Return JSON: { "rewrittenText": string, "bullets": string[], "achievementPrompts": string[] }.';

  const external = await tryExternalProvider(
    systemPrompt,
    `Action: ${action}\nRole: ${jobTitle}\nCompany: ${company}\nCategory: ${category}\nInput:\n${text}`
  );

  if (external && typeof external.rewrittenText === 'string' && external.rewrittenText.trim()) {
    return {
      rewrittenText: external.rewrittenText.trim(),
      bullets: Array.isArray(external.bullets) ? external.bullets : [],
      achievementPrompts: Array.isArray(external.achievementPrompts)
        ? external.achievementPrompts
        : [],
      source: 'llm',
      verificationNotice: VERIFICATION_NOTICE,
    };
  }

  const rawLines = splitIntoLinesOrSentences(text);
  let bullets = rawLines.map((line) => cleanSentence(line).replace(/\.$/, '')).filter(Boolean);

  if (action === 'shorten') {
    bullets = bullets.slice(0, 4).map((b) => (b.length > 110 ? `${b.slice(0, 107)}...` : b));
  } else if (action === 'expand') {
    bullets = bullets.map((b) =>
      /\d/.test(b) ? b : `${b}, supporting [measurable outcome, e.g., X% efficiency gain]`
    );
  }

  const rewrittenText = bullets.map((b) => `• ${b}`).join('\n');
  const achievementPrompts = [
    `Consider adding verified metrics to your ${jobTitle || 'role'} bullets (e.g., latency reduced, users served, time saved, or revenue/cost impact).`,
    'Lead every bullet with a clear action verb and conclude with the business or technical outcome.',
  ];

  return {
    rewrittenText,
    bullets,
    achievementPrompts,
    source: 'engine',
    verificationNotice: VERIFICATION_NOTICE,
  };
}

export async function generateSuggestionsWithAI({
  mode,
  category,
  targetRole,
  text,
  existingSkills = [],
  resumeSnapshot = {},
}) {
  const roleLabel = targetRole || category.replace(/-/g, ' ');

  if (mode === 'skills') {
    const pool = CATEGORY_SKILLS_MAP[category] || CATEGORY_SKILLS_MAP.custom;
    const normalizedExisting = new Set(existingSkills.map((s) => s.trim().toLowerCase()));
    const recommendedSkills = pool.filter(
      (skill) => !normalizedExisting.has(skill.toLowerCase())
    );
    return {
      mode,
      suggestions: recommendedSkills,
      improvedText: recommendedSkills.join(', '),
      source: 'engine',
      verificationNotice:
        'Only add suggested skills that you genuinely possess and can discuss in an interview.',
    };
  }

  if (mode === 'missing_sections') {
    const missing = [];
    if (!resumeSnapshot?.summary?.description && !resumeSnapshot?.summary?.careerObjective) {
      missing.push('Professional Summary or Career Objective');
    }
    if (!resumeSnapshot?.education?.length) missing.push('Education history');
    if (
      !resumeSnapshot?.experience?.length &&
      category !== 'student' &&
      category !== 'fresher'
    ) {
      missing.push('Work Experience entries');
    }
    if (!resumeSnapshot?.projects?.length) missing.push('Relevant Projects');
    if ((resumeSnapshot?.skills?.length || 0) < 5) {
      missing.push('At least 5–8 role-relevant Skills');
    }
    if (!resumeSnapshot?.certifications?.length) {
      missing.push('Certifications or relevant coursework');
    }
    return {
      mode,
      suggestions: missing.length
        ? missing
        : ['Core resume sections look populated — consider adding verified achievements or languages.'],
      improvedText: '',
      source: 'engine',
      verificationNotice: VERIFICATION_NOTICE,
    };
  }

  if (mode === 'achievements') {
    const suggestions = [
      `Quantify scope in ${roleLabel}: e.g. "Delivered [Project/Initiative] serving [N] users/students/clients on schedule."`,
      'Highlight efficiency gains: e.g. "Streamlined [workflow/process], reducing manual effort by [X%] (verify actual metric)."',
      'Document recognition or leadership: e.g. "Mentored [N] peers or earned [Award/Honor] for [specific verified contribution]."',
    ];
    return {
      mode,
      suggestions,
      improvedText: suggestions.join('\n'),
      source: 'engine',
      verificationNotice: VERIFICATION_NOTICE,
    };
  }

  // project_description, grammar, or ats_wording
  const lines = splitIntoLinesOrSentences(text);
  const improvedLines = lines.map(cleanSentence);
  const improvedText =
    mode === 'project_description'
      ? improvedLines
          .map((line) =>
            line.replace(/^(this project|the project)\s+/i, 'Built and engineered ')
          )
          .join(' ')
      : improvedLines.join(' ');

  return {
    mode,
    improvedText: improvedText || 'Enter draft text first so AI Assistant can refine its wording.',
    suggestions: [
      'Ensure technical tools or domain keywords mentioned in the text also appear in your Skills section.',
      'Keep wording active, specific, and free of unverified claims.',
    ],
    source: 'engine',
    verificationNotice: VERIFICATION_NOTICE,
  };
}

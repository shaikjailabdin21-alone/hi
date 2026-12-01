import React, { useMemo, useRef, useState, useEffect } from 'react';
import { ModernProfessionalTemplate } from './ModernProfessionalTemplate.jsx';
import { MinimalTemplate } from './MinimalTemplate.jsx';
import { CorporateTemplate } from './CorporateTemplate.jsx';
import { CreativeTemplate } from './CreativeTemplate.jsx';
import { ExecutiveTemplate } from './ExecutiveTemplate.jsx';
import { StudentTemplate } from './StudentTemplate.jsx';
import { FresherTemplate } from './FresherTemplate.jsx';
import { TechnicalTemplate } from './TechnicalTemplate.jsx';
import { AcademicTemplate } from './AcademicTemplate.jsx';
import { AtsFriendlyTemplate } from './AtsFriendlyTemplate.jsx';
import { hasResumeUserContent } from '../../utils/resumeHelpers.js';

const TEMPLATE_MAP = {
  'modern-professional': ModernProfessionalTemplate,
  minimal: MinimalTemplate,
  corporate: CorporateTemplate,
  creative: CreativeTemplate,
  executive: ExecutiveTemplate,
  student: StudentTemplate,
  fresher: FresherTemplate,
  technical: TechnicalTemplate,
  academic: AcademicTemplate,
  'ats-friendly': AtsFriendlyTemplate,
};

export const SAMPLE_TEMPLATE_RESUME = {
  title: 'Sample Software Engineer Resume',
  category: 'software-developer',
  templateId: 'modern-professional',
  personalInformation: {
    fullName: 'Alex Morgan',
    professionalTitle: 'Senior Software Developer',
    email: 'alex.morgan@example.com',
    phone: '+1 (555) 234-8910',
    location: 'Austin, TX',
    linkedin: 'linkedin.com/in/alexmorgan',
    github: 'github.com/alexmorgan',
  },
  summary: {
    headline: 'Distributed Systems & Full-Stack Web Engineer',
    description:
      'Software engineer with 5+ years delivering scalable Node.js services, React interfaces, and automated MongoDB data pipelines with measurable reliability.',
  },
  education: [
    {
      id: 'sample_edu_1',
      institution: 'State Institute of Technology',
      degree: 'B.S.',
      fieldOfStudy: 'Computer Science',
      startDate: '2016',
      endDate: '2020',
      grade: '3.85 / 4.0',
    },
  ],
  experience: [
    {
      id: 'sample_exp_1',
      company: 'CloudScale Systems',
      jobTitle: 'Software Engineer',
      employmentType: 'Full-time',
      location: 'Austin, TX',
      startDate: '2022',
      current: true,
      responsibilities:
        'Architected RESTful Node.js microservices serving 120k daily requests\nBuilt interactive React workflows reducing onboarding friction by 28%',
      achievements: 'Led zero-downtime MongoDB indexing migration across 4 production clusters.',
    },
  ],
  projects: [
    {
      id: 'sample_proj_1',
      name: 'Telemetry Stream Processor',
      role: 'Lead Author',
      technologies: ['TypeScript', 'Node.js', 'Redis', 'Docker'],
      description: 'Event-driven ingestion worker supporting real-time SLA alerting.',
    },
  ],
  skills: [
    { id: 's1', name: 'TypeScript', category: 'programming_language' },
    { id: 's2', name: 'React', category: 'framework' },
    { id: 's3', name: 'Node.js', category: 'technical' },
    { id: 's4', name: 'MongoDB', category: 'tool' },
    { id: 's5', name: 'Docker', category: 'tool' },
  ],
  certifications: [
    {
      id: 'c1',
      name: 'AWS Certified Developer – Associate',
      issuer: 'Amazon Web Services',
      issueDate: '2024',
    },
  ],
  achievements: [],
  languages: [{ id: 'l1', name: 'English', proficiency: 'Native' }],
  additionalSections: [],
};

export function ResumeRenderer({
  resume,
  templateId,
  zoom = 0.72,
  currentPage = 1,
  onPageCountChange,
  allowSampleWhenEmpty = false,
}) {
  const sheetRef = useRef(null);
  const [estimatedPages, setEstimatedPages] = useState(1);

  const hasContent = hasResumeUserContent(resume);
  const effectiveResume = useMemo(() => {
    if (hasContent || !allowSampleWhenEmpty) {
      return resume || {};
    }
    return SAMPLE_TEMPLATE_RESUME;
  }, [resume, hasContent, allowSampleWhenEmpty]);

  const resolvedTemplateId = templateId || effectiveResume.templateId || 'modern-professional';
  const TemplateComponent =
    TEMPLATE_MAP[resolvedTemplateId] || ModernProfessionalTemplate;

  // Estimate A4 page count from rendered paper height (1122px at 96dpi ~ 297mm)
  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return undefined;

    const measure = () => {
      const a4HeightPx = 1122;
      const pages = Math.max(1, Math.ceil(el.scrollHeight / a4HeightPx));
      setEstimatedPages(pages);
      if (onPageCountChange) onPageCountChange(pages);
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(measure);
      obs.observe(el);
      return () => obs.disconnect();
    }
    return undefined;
  }, [effectiveResume, resolvedTemplateId, onPageCountChange]);

  const pageOffset = Math.max(0, (currentPage - 1) * 1122);

  return (
    <div className="flex flex-col items-center">
      {!hasContent && !allowSampleWhenEmpty && (
        <div className="mb-3 px-4 py-2 rounded-xl bg-[#151D32] border border-slate-700 text-xs text-slate-300 no-print">
          Start filling in Step 1 to see your real details update live here.
        </div>
      )}

      <div
        className="print-only-container relative overflow-hidden rounded-xl shadow-paper border border-slate-700/60 bg-white"
        style={{
          width: `${Math.round(794 * zoom)}px`,
          height: estimatedPages > 1 ? `${Math.round(1122 * zoom)}px` : 'auto',
          minHeight: `${Math.round(1122 * zoom)}px`,
        }}
      >
        <div
          ref={sheetRef}
          style={{
            width: '794px',
            transform: `scale(${zoom}) translateY(-${pageOffset}px)`,
            transformOrigin: 'top left',
            transition: 'transform 0.2s ease',
          }}
        >
          <TemplateComponent resume={effectiveResume} />
        </div>
      </div>
    </div>
  );
}

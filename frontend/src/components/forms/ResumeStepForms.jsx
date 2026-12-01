import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Wand2,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { Input, Textarea } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { aiApi } from '../../api/aiApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  createItemId,
  computeResumeCompletion,
} from '../../utils/resumeHelpers.js';

const SKILL_CAT_OPTIONS = [
  { value: 'technical', label: 'Technical Skills' },
  { value: 'programming_language', label: 'Programming Languages' },
  { value: 'framework', label: 'Frameworks & Libraries' },
  { value: 'tool', label: 'Tools & Platforms' },
  { value: 'analytical', label: 'Analytical / Data Tools' },
  { value: 'soft', label: 'Soft Skills' },
  { value: 'domain', label: 'Domain / Teaching / Engineering' },
  { value: 'other', label: 'Other' },
];

const ADDITIONAL_TYPES = [
  { value: 'internship', label: 'Internship' },
  { value: 'publication', label: 'Publication' },
  { value: 'volunteer', label: 'Volunteer Experience' },
  { value: 'award', label: 'Award / Honor' },
  { value: 'teaching_subject', label: 'Subjects & Pedagogy' },
  { value: 'interest', label: 'Interests' },
  { value: 'reference', label: 'References' },
  { value: 'custom', label: 'Custom Section' },
];

export function ResumeStepForms({
  step,
  resume,
  categoryMeta,
  onChange,
  onJumpToStep,
  onSaveResume,
  saving,
}) {
  const toast = useToast();
  const [aiBusyKey, setAiBusyKey] = useState('');
  const [summaryAiFeedback, setSummaryAiFeedback] = useState(null);
  const [skillInput, setSkillInput] = useState('');
  const [skillCategory, setSkillCategory] = useState('technical');
  const [techInputs, setTechInputs] = useState({});

  const emphasis = categoryMeta?.emphasis || 'custom';
  const isTeacher = emphasis === 'teacher';
  const isDataAnalyst = emphasis === 'data_analyst';

  function updatePersonal(field, value) {
    onChange({
      ...resume,
      personalInformation: {
        ...(resume.personalInformation || {}),
        [field]: value,
      },
    });
  }

  function updateSummary(field, value) {
    onChange({
      ...resume,
      summary: {
        ...(resume.summary || {}),
        [field]: value,
      },
    });
  }

  function updateArrayItem(key, index, patch) {
    const next = [...(resume[key] || [])];
    next[index] = { ...next[index], ...patch };
    onChange({ ...resume, [key]: next });
  }

  function addArrayItem(key, templateObj) {
    onChange({
      ...resume,
      [key]: [...(resume[key] || []), { id: createItemId(key.slice(0, 4)), ...templateObj }],
    });
  }

  function removeArrayItem(key, index) {
    const next = [...(resume[key] || [])];
    next.splice(index, 1);
    onChange({ ...resume, [key]: next });
  }

  function moveArrayItem(key, index, delta) {
    const next = [...(resume[key] || [])];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange({ ...resume, [key]: next });
  }

  async function handleImproveSummary(action) {
    const descText = resume.summary?.description?.trim() || '';
    const objText = resume.summary?.careerObjective?.trim() || '';
    const profileText = resume.personalInformation?.profileSummary?.trim() || '';

    const targetField = !descText && objText ? 'careerObjective' : 'description';
    const text = descText || objText || profileText;

    if (!text) {
      toast.error('Write a short draft summary or objective first so AI can improve it.');
      return;
    }

    const previousValue = resume.summary?.[targetField] || '';
    setAiBusyKey(`summary_${action}`);
    try {
      const res = await aiApi.improveSummary({
        text,
        action,
        category: resume.category,
        targetRole: resume.personalInformation?.professionalTitle || '',
      });
      if (res?.improvedText) {
        updateSummary(targetField, res.improvedText);
        setSummaryAiFeedback({
          action,
          field: targetField,
          previousValue,
          source: res.source || 'engine',
          notice: res.verificationNotice,
        });
      }
      toast.info(res.verificationNotice, 'Verify AI Content');
    } catch (err) {
      toast.error(err.message || 'AI summary polish failed');
    } finally {
      setAiBusyKey('');
    }
  }

  async function handleRewriteExperience(index, action = 'rewrite') {
    const exp = resume.experience[index];
    if (!exp?.responsibilities?.trim()) {
      toast.error('Enter draft responsibilities first before rewriting.');
      return;
    }
    setAiBusyKey(`exp_${index}`);
    try {
      const res = await aiApi.rewriteExperience({
        jobTitle: exp.jobTitle || '',
        company: exp.company || '',
        text: exp.responsibilities,
        action,
        category: resume.category,
      });
      updateArrayItem('experience', index, { responsibilities: res.rewrittenText });
      toast.info(res.verificationNotice, 'Verify AI Bullets');
    } catch (err) {
      toast.error(err.message || 'Unable to rewrite experience');
    } finally {
      setAiBusyKey('');
    }
  }

  async function handleImproveProject(index) {
    const proj = resume.projects[index];
    if (!proj?.description?.trim()) {
      toast.error('Enter a draft project description first.');
      return;
    }
    setAiBusyKey(`proj_${index}`);
    try {
      const res = await aiApi.generateSuggestions({
        mode: 'project_description',
        category: resume.category,
        text: proj.description,
      });
      updateArrayItem('projects', index, { description: res.improvedText });
      toast.info(res.verificationNotice, 'Verify AI Output');
    } catch (err) {
      toast.error(err.message || 'Unable to polish project');
    } finally {
      setAiBusyKey('');
    }
  }

  async function handleAiSkillSuggest() {
    setAiBusyKey('skills');
    try {
      const res = await aiApi.generateSuggestions({
        mode: 'skills',
        category: resume.category,
        targetRole: resume.personalInformation?.professionalTitle || '',
        existingSkills: (resume.skills || []).map((s) => s.name),
      });
      const existingNames = new Set((resume.skills || []).map((s) => s.name.toLowerCase()));
      const additions = (res.suggestions || [])
        .filter((name) => !existingNames.has(name.toLowerCase()))
        .slice(0, 5)
        .map((name) => ({
          id: createItemId('sk'),
          name,
          category: skillCategory,
          level: '',
        }));
      if (additions.length === 0) {
        toast.info('You already include the core suggested skills for this role.');
      } else {
        onChange({ ...resume, skills: [...(resume.skills || []), ...additions] });
        toast.info(res.verificationNotice, 'Skills Added — Please Verify');
      }
    } catch (err) {
      toast.error(err.message || 'Unable to suggest skills');
    } finally {
      setAiBusyKey('');
    }
  }

  function handleAddSkill(nameOverride, catOverride) {
    const name = (nameOverride ?? skillInput).trim();
    if (!name) return;
    const exists = (resume.skills || []).some(
      (s) => s.name.toLowerCase() === name.toLowerCase()
    );
    if (exists) {
      toast.info(`"${name}" is already in your skills list.`);
      return;
    }
    onChange({
      ...resume,
      skills: [
        ...(resume.skills || []),
        {
          id: createItemId('sk'),
          name,
          category: catOverride || skillCategory,
          level: '',
        },
      ],
    });
    if (!nameOverride) setSkillInput('');
  }

  if (step === 1) {
    const p = resume.personalInformation || {};
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            placeholder="Alex Morgan"
            value={p.fullName || ''}
            onChange={(e) => updatePersonal('fullName', e.target.value)}
            required
          />
          <Input
            label="Professional Title"
            placeholder={categoryMeta?.sampleTitle || 'Software Developer'}
            value={p.professionalTitle || ''}
            onChange={(e) => updatePersonal('professionalTitle', e.target.value)}
            required
          />
          <Input
            label="Email"
            type="email"
            placeholder="alex@example.com"
            value={p.email || ''}
            onChange={(e) => updatePersonal('email', e.target.value)}
            required
          />
          <Input
            label="Phone"
            placeholder="+1 (555) 123-4567"
            value={p.phone || ''}
            onChange={(e) => updatePersonal('phone', e.target.value)}
          />
          <Input
            label="Location"
            placeholder="Austin, TX"
            value={p.location || ''}
            onChange={(e) => updatePersonal('location', e.target.value)}
          />
          <Input
            label="LinkedIn"
            placeholder="linkedin.com/in/username"
            value={p.linkedin || ''}
            onChange={(e) => updatePersonal('linkedin', e.target.value)}
          />
          <Input
            label={emphasis === 'developer' ? 'GitHub (Recommended for Developers)' : 'GitHub'}
            placeholder="github.com/username"
            value={p.github || ''}
            onChange={(e) => updatePersonal('github', e.target.value)}
          />
          <Input
            label="Website (Optional)"
            placeholder="https://..."
            value={p.website || ''}
            onChange={(e) => updatePersonal('website', e.target.value)}
          />
        </div>
        <Textarea
          label="Quick Profile Summary (Optional)"
          rows={3}
          placeholder="Concise 1-2 sentence overview if you want a quick header bio..."
          value={p.profileSummary || ''}
          onChange={(e) => updatePersonal('profileSummary', e.target.value)}
        />
      </div>
    );
  }

  if (step === 2) {
    const s = resume.summary || {};
    return (
      <div className="space-y-4">
        <Input
          label="Professional Headline"
          placeholder={
            emphasis === 'fresher' || emphasis === 'student'
              ? 'Computer Science Graduate Seeking Backend Engineering Role'
              : 'Senior Engineer Focused on Scalable SaaS Architecture'
          }
          value={s.headline || ''}
          onChange={(e) => updateSummary('headline', e.target.value)}
        />

        {(emphasis === 'student' || emphasis === 'fresher') && (
          <Textarea
            label="Career Objective"
            rows={3}
            placeholder="State your career goals, relevant foundational training, and what value you aim to deliver..."
            value={s.careerObjective || ''}
            onChange={(e) => updateSummary('careerObjective', e.target.value)}
          />
        )}

        <Textarea
          label={
            emphasis === 'student' || emphasis === 'fresher'
              ? 'Summary Description'
              : 'Professional Summary'
          }
          rows={5}
          placeholder="Summarize your real experience, core strengths, and verified outcomes..."
          value={s.description || ''}
          onChange={(e) => updateSummary('description', e.target.value)}
        />

        <div className="rounded-xl bg-[#0D1426] border border-[#7548F5]/35 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#20D9F2]">
              <Sparkles className="h-4 w-4" />
              AI Summary Enhancement (Verifies Against Your Real Input)
            </div>
            {summaryAiFeedback && (
              <button
                type="button"
                onClick={() => {
                  updateSummary(summaryAiFeedback.field, summaryAiFeedback.previousValue);
                  setSummaryAiFeedback(null);
                  toast.info('Reverted previous summary text.');
                }}
                className="text-[11px] font-semibold text-slate-300 hover:text-white underline"
              >
                Undo last change
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'improve', label: 'Improve' },
              { id: 'rewrite', label: 'Rewrite' },
              { id: 'shorten', label: 'Shorten' },
              { id: 'expand', label: 'Expand' },
              { id: 'professionalize', label: 'Professionalize' },
            ].map((act) => (
              <Button
                key={act.id}
                size="sm"
                variant="secondary"
                loading={aiBusyKey === `summary_${act.id}`}
                disabled={Boolean(aiBusyKey && aiBusyKey.startsWith('summary_'))}
                onClick={() => handleImproveSummary(act.id)}
              >
                <Wand2 className="h-3.5 w-3.5 text-[#20D9F2]" />
                {act.label}
              </Button>
            ))}
          </div>
          {summaryAiFeedback && (
            <p className="text-[11px] text-emerald-300/90 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              Applied &ldquo;{summaryAiFeedback.action}&rdquo; to{' '}
              {summaryAiFeedback.field === 'careerObjective'
                ? 'Career Objective'
                : 'Professional Summary'}
              . Review before saving.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (step === 3) {
    const items = resume.education || [];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-400">
            Add degrees, diplomas, or ongoing academic programs.
          </p>
          <Button
            size="sm"
            onClick={() =>
              addArrayItem('education', {
                institution: '',
                degree: '',
                fieldOfStudy: '',
                startDate: '',
                endDate: '',
                current: false,
                grade: '',
                description: '',
              })
            }
          >
            <Plus className="h-4 w-4" />
            Add Education
          </Button>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
            No education entries added yet. Click &ldquo;Add Education&rdquo; above.
          </div>
        ) : (
          items.map((edu, idx) => (
            <div
              key={edu.id}
              className="rounded-xl bg-[#0D1426] border border-slate-800 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#20D9F2]">
                  Education #{idx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveArrayItem('education', idx, -1)}
                    className="p-1 text-slate-400 hover:text-white"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveArrayItem('education', idx, 1)}
                    className="p-1 text-slate-400 hover:text-white"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeArrayItem('education', idx)}
                    className="p-1 text-rose-400 hover:text-rose-300"
                    aria-label="Remove education"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Institution"
                  placeholder="University of Texas at Austin"
                  value={edu.institution}
                  onChange={(e) =>
                    updateArrayItem('education', idx, { institution: e.target.value })
                  }
                />
                <Input
                  label="Degree"
                  placeholder="B.S. / M.Tech / B.Ed"
                  value={edu.degree}
                  onChange={(e) =>
                    updateArrayItem('education', idx, { degree: e.target.value })
                  }
                />
                <Input
                  label="Field of Study"
                  placeholder="Computer Science"
                  value={edu.fieldOfStudy}
                  onChange={(e) =>
                    updateArrayItem('education', idx, { fieldOfStudy: e.target.value })
                  }
                />
                <Input
                  label="Grade / GPA (Optional)"
                  placeholder="3.85 / 4.0"
                  value={edu.grade}
                  onChange={(e) =>
                    updateArrayItem('education', idx, { grade: e.target.value })
                  }
                />
                <Input
                  label="Start Date"
                  placeholder="Sep 2020"
                  value={edu.startDate}
                  onChange={(e) =>
                    updateArrayItem('education', idx, { startDate: e.target.value })
                  }
                />
                <Input
                  label="End Date"
                  placeholder={edu.current ? 'Present' : 'May 2024'}
                  disabled={edu.current}
                  value={edu.current ? 'Present' : edu.endDate}
                  onChange={(e) =>
                    updateArrayItem('education', idx, { endDate: e.target.value })
                  }
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(edu.current)}
                  onChange={(e) =>
                    updateArrayItem('education', idx, { current: e.target.checked })
                  }
                  className="rounded border-slate-600 bg-[#151D32] text-[#7548F5]"
                />
                Currently enrolled
              </label>

              <Textarea
                label="Relevant Coursework / Description"
                rows={2}
                placeholder="Relevant coursework, honors, or thesis focus..."
                value={edu.description}
                onChange={(e) =>
                  updateArrayItem('education', idx, { description: e.target.value })
                }
              />
            </div>
          ))
        )}
      </div>
    );
  }

  if (step === 4) {
    const items = resume.experience || [];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-slate-400">
            {isTeacher
              ? 'Include teaching positions, subjects taught, and instructional methods.'
              : isDataAnalyst
              ? 'Include roles, analytical workflows, and measurable business impact.'
              : 'Add work history, internships, or leadership roles.'}
          </p>
          <Button
            size="sm"
            onClick={() =>
              addArrayItem('experience', {
                company: '',
                jobTitle: '',
                employmentType: 'Full-time',
                location: '',
                startDate: '',
                endDate: '',
                current: false,
                responsibilities: '',
                achievements: '',
                teachingSubjects: '',
                teachingMethods: '',
                businessImpact: '',
              })
            }
          >
            <Plus className="h-4 w-4" />
            Add Experience
          </Button>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
            No work experience added yet. Click &ldquo;Add Experience&rdquo; above.
          </div>
        ) : (
          items.map((exp, idx) => (
            <div
              key={exp.id}
              className="rounded-xl bg-[#0D1426] border border-slate-800 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#20D9F2]">
                  Experience #{idx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveArrayItem('experience', idx, -1)}
                    className="p-1 text-slate-400 hover:text-white"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveArrayItem('experience', idx, 1)}
                    className="p-1 text-slate-400 hover:text-white"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeArrayItem('experience', idx)}
                    className="p-1 text-rose-400 hover:text-rose-300"
                    aria-label="Remove experience"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label={isTeacher ? 'School / Institution' : 'Company / Organization'}
                  placeholder={isTeacher ? 'Lincoln High School' : 'Acme Corp'}
                  value={exp.company}
                  onChange={(e) =>
                    updateArrayItem('experience', idx, { company: e.target.value })
                  }
                />
                <Input
                  label={isTeacher ? 'Teaching Role / Title' : 'Job Title'}
                  placeholder={isTeacher ? 'Mathematics Teacher' : 'Software Engineer'}
                  value={exp.jobTitle}
                  onChange={(e) =>
                    updateArrayItem('experience', idx, { jobTitle: e.target.value })
                  }
                />
                <Input
                  label="Employment Type"
                  placeholder="Full-time / Internship / Contract"
                  value={exp.employmentType}
                  onChange={(e) =>
                    updateArrayItem('experience', idx, { employmentType: e.target.value })
                  }
                />
                <Input
                  label="Location"
                  placeholder="Remote / Austin, TX"
                  value={exp.location}
                  onChange={(e) =>
                    updateArrayItem('experience', idx, { location: e.target.value })
                  }
                />
                <Input
                  label="Start Date"
                  placeholder="Jan 2023"
                  value={exp.startDate}
                  onChange={(e) =>
                    updateArrayItem('experience', idx, { startDate: e.target.value })
                  }
                />
                <Input
                  label="End Date"
                  placeholder={exp.current ? 'Present' : 'Dec 2025'}
                  disabled={exp.current}
                  value={exp.current ? 'Present' : exp.endDate}
                  onChange={(e) =>
                    updateArrayItem('experience', idx, { endDate: e.target.value })
                  }
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(exp.current)}
                  onChange={(e) =>
                    updateArrayItem('experience', idx, { current: e.target.checked })
                  }
                  className="rounded border-slate-600 bg-[#151D32] text-[#7548F5]"
                />
                I currently work here
              </label>

              {isTeacher && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <Input
                    label="Subjects Taught"
                    placeholder="AP Calculus, Algebra II, Geometry"
                    value={exp.teachingSubjects || ''}
                    onChange={(e) =>
                      updateArrayItem('experience', idx, {
                        teachingSubjects: e.target.value,
                      })
                    }
                  />
                  <Input
                    label="Teaching Methods & Pedagogy"
                    placeholder="Differentiated instruction, inquiry-based labs"
                    value={exp.teachingMethods || ''}
                    onChange={(e) =>
                      updateArrayItem('experience', idx, {
                        teachingMethods: e.target.value,
                      })
                    }
                  />
                </div>
              )}

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Responsibilities (one bullet per line)
                  </span>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={aiBusyKey === `exp_${idx}`}
                      onClick={() => handleRewriteExperience(idx, 'rewrite')}
                    >
                      <Wand2 className="h-3.5 w-3.5 text-[#20D9F2]" />
                      AI Rewrite Bullets
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={aiBusyKey === `exp_${idx}`}
                      onClick={() => handleRewriteExperience(idx, 'shorten')}
                    >
                      Shorten
                    </Button>
                  </div>
                </div>
                <Textarea
                  rows={4}
                  placeholder="Built REST APIs serving 50k requests/day&#10;Automated regression tests reducing release defects"
                  value={exp.responsibilities}
                  onChange={(e) =>
                    updateArrayItem('experience', idx, { responsibilities: e.target.value })
                  }
                />
              </div>

              <Textarea
                label="Key Achievements"
                rows={2}
                placeholder="Promotions, awards, or verified improvements..."
                value={exp.achievements}
                onChange={(e) =>
                  updateArrayItem('experience', idx, { achievements: e.target.value })
                }
              />

              {isDataAnalyst && (
                <Textarea
                  label="Quantified Business Impact (Data Analytics)"
                  rows={2}
                  placeholder="e.g., Improved quarterly forecasting accuracy by 18% using automated SQL & Power BI models..."
                  value={exp.businessImpact || ''}
                  onChange={(e) =>
                    updateArrayItem('experience', idx, { businessImpact: e.target.value })
                  }
                />
              )}
            </div>
          ))
        )}
      </div>
    );
  }

  if (step === 5) {
    const items = resume.projects || [];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-400">
            Showcase academic, personal, analytical, engineering, or open-source projects.
          </p>
          <Button
            size="sm"
            onClick={() =>
              addArrayItem('projects', {
                name: '',
                role: '',
                description: '',
                technologies: [],
                url: '',
                contributions: '',
                metrics: '',
              })
            }
          >
            <Plus className="h-4 w-4" />
            Add Project
          </Button>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
            No projects added yet. Click &ldquo;Add Project&rdquo; above.
          </div>
        ) : (
          items.map((proj, idx) => {
            const techText =
              techInputs[proj.id] !== undefined
                ? techInputs[proj.id]
                : (proj.technologies || []).join(', ');
            return (
              <div
                key={proj.id}
                className="rounded-xl bg-[#0D1426] border border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#20D9F2]">
                    Project #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={aiBusyKey === `proj_${idx}`}
                      onClick={() => handleImproveProject(idx)}
                    >
                      <Wand2 className="h-3.5 w-3.5 text-[#20D9F2]" />
                      AI Polish
                    </Button>
                    <button
                      type="button"
                      onClick={() => removeArrayItem('projects', idx)}
                      className="p-1.5 text-rose-400 hover:text-rose-300"
                      aria-label="Remove project"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Project Name"
                    placeholder="Real-Time Inventory Forecasting"
                    value={proj.name}
                    onChange={(e) =>
                      updateArrayItem('projects', idx, { name: e.target.value })
                    }
                  />
                  <Input
                    label="Your Role"
                    placeholder="Lead Developer / Analyst"
                    value={proj.role}
                    onChange={(e) =>
                      updateArrayItem('projects', idx, { role: e.target.value })
                    }
                  />
                  <Input
                    label="Technologies Used (comma-separated)"
                    placeholder="SQL, Python, Power BI, React"
                    value={techText}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setTechInputs((prev) => ({ ...prev, [proj.id]: raw }));
                      const arr = raw
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      updateArrayItem('projects', idx, { technologies: arr });
                    }}
                  />
                  <Input
                    label="Project URL (GitHub / Live Demo)"
                    placeholder="https://github.com/..."
                    value={proj.url}
                    onChange={(e) =>
                      updateArrayItem('projects', idx, { url: e.target.value })
                    }
                  />
                </div>

                <Textarea
                  label="Project Description"
                  rows={3}
                  placeholder="Describe the problem solved, architecture, or analytical method..."
                  value={proj.description}
                  onChange={(e) =>
                    updateArrayItem('projects', idx, { description: e.target.value })
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Textarea
                    label="Key Contributions"
                    rows={2}
                    placeholder="Your specific individual engineering or research contributions..."
                    value={proj.contributions}
                    onChange={(e) =>
                      updateArrayItem('projects', idx, { contributions: e.target.value })
                    }
                  />
                  <Textarea
                    label="Verified Outcome / Metrics"
                    rows={2}
                    placeholder="e.g., Cut query runtime from 4.2s to 320ms..."
                    value={proj.metrics || ''}
                    onChange={(e) =>
                      updateArrayItem('projects', idx, { metrics: e.target.value })
                    }
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    );
  }

  if (step === 6) {
    const items = resume.skills || [];
    const presets = categoryMeta?.skillSuggestions || [];
    return (
      <div className="space-y-5">
        <div className="rounded-xl bg-[#0D1426] border border-slate-800 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <Input
                label="Skill Name"
                placeholder="e.g. TypeScript, SQL, SolidWorks"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
              />
            </div>
            <div className="sm:col-span-4 space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Category
              </label>
              <select
                value={skillCategory}
                onChange={(e) => setSkillCategory(e.target.value)}
                className="w-full rounded-xl bg-[#151D32] border border-slate-700/80 px-3 py-2.5 text-sm text-white"
              >
                {SKILL_CAT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <Button onClick={() => handleAddSkill()} className="w-full">
                <Plus className="h-4 w-4" />
                Add Skill
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <span className="text-xs text-slate-400">
              Suggested for {categoryMeta?.title}:
            </span>
            <Button
              size="sm"
              variant="cyan"
              loading={aiBusyKey === 'skills'}
              onClick={handleAiSkillSuggest}
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Suggest Role Skills
            </Button>
          </div>

          {presets.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {presets.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleAddSkill(s, skillCategory)}
                  className="px-2.5 py-1 rounded-lg bg-[#151D32] hover:bg-[#7548F5]/30 border border-slate-700 text-xs text-slate-200"
                >
                  + {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {items.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">
            Add at least 4–6 verified skills matching your career category.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {items.map((skill, idx) => (
              <div
                key={skill.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#151D32] border border-slate-700 text-xs"
              >
                <span className="font-semibold text-white">{skill.name}</span>
                <span className="text-[10px] text-[#20D9F2] capitalize">
                  ({skill.category?.replace(/_/g, ' ')})
                </span>
                <button
                  type="button"
                  onClick={() => removeArrayItem('skills', idx)}
                  className="text-slate-400 hover:text-rose-400"
                  aria-label={`Remove ${skill.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (step === 7) {
    const items = resume.certifications || [];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-400">
            Add professional certifications, licenses, or verified credentials.
          </p>
          <Button
            size="sm"
            onClick={() =>
              addArrayItem('certifications', {
                name: '',
                issuer: '',
                issueDate: '',
                credentialId: '',
                credentialUrl: '',
              })
            }
          >
            <Plus className="h-4 w-4" />
            Add Certification
          </Button>
        </div>

        {items.map((cert, idx) => (
          <div
            key={cert.id}
            className="rounded-xl bg-[#0D1426] border border-slate-800 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#20D9F2]">
                Certification #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() => removeArrayItem('certifications', idx)}
                className="text-rose-400 hover:text-rose-300"
                aria-label="Remove certification"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Certification Name"
                placeholder="AWS Solutions Architect"
                value={cert.name}
                onChange={(e) =>
                  updateArrayItem('certifications', idx, { name: e.target.value })
                }
              />
              <Input
                label="Issuing Organization"
                placeholder="Amazon Web Services"
                value={cert.issuer}
                onChange={(e) =>
                  updateArrayItem('certifications', idx, { issuer: e.target.value })
                }
              />
              <Input
                label="Issue Date"
                placeholder="Aug 2025"
                value={cert.issueDate}
                onChange={(e) =>
                  updateArrayItem('certifications', idx, { issueDate: e.target.value })
                }
              />
              <Input
                label="Credential ID"
                placeholder="Optional ID"
                value={cert.credentialId}
                onChange={(e) =>
                  updateArrayItem('certifications', idx, { credentialId: e.target.value })
                }
              />
              <Input
                label="Credential URL"
                placeholder="https://..."
                value={cert.credentialUrl}
                onChange={(e) =>
                  updateArrayItem('certifications', idx, { credentialUrl: e.target.value })
                }
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (step === 8) {
    const items = resume.achievements || [];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-400">
            Highlight awards, publications recognition, hackathon wins, or leadership honors.
          </p>
          <Button
            size="sm"
            onClick={() =>
              addArrayItem('achievements', {
                title: '',
                description: '',
                date: '',
              })
            }
          >
            <Plus className="h-4 w-4" />
            Add Achievement
          </Button>
        </div>

        {items.map((ach, idx) => (
          <div
            key={ach.id}
            className="rounded-xl bg-[#0D1426] border border-slate-800 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#20D9F2]">
                Achievement #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() => removeArrayItem('achievements', idx)}
                className="text-rose-400 hover:text-rose-300"
                aria-label="Remove achievement"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Achievement Title"
                placeholder="1st Place National Robotics Challenge"
                value={ach.title}
                onChange={(e) =>
                  updateArrayItem('achievements', idx, { title: e.target.value })
                }
              />
              <Input
                label="Date"
                placeholder="2025"
                value={ach.date}
                onChange={(e) =>
                  updateArrayItem('achievements', idx, { date: e.target.value })
                }
              />
            </div>
            <Textarea
              label="Description"
              rows={2}
              placeholder="Explain your verified impact or recognition..."
              value={ach.description}
              onChange={(e) =>
                updateArrayItem('achievements', idx, { description: e.target.value })
              }
            />
          </div>
        ))}
      </div>
    );
  }

  if (step === 9) {
    const langs = resume.languages || [];
    const extras = resume.additionalSections || [];
    return (
      <div className="space-y-6">
        {/* Languages */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white">Languages</h4>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                addArrayItem('languages', { name: '', proficiency: 'Fluent' })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add Language
            </Button>
          </div>
          {langs.map((lang, idx) => (
            <div key={lang.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-6">
                <Input
                  label="Language"
                  placeholder="English / Spanish"
                  value={lang.name}
                  onChange={(e) =>
                    updateArrayItem('languages', idx, { name: e.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-5">
                <Input
                  label="Proficiency"
                  placeholder="Native / Fluent / Professional"
                  value={lang.proficiency}
                  onChange={(e) =>
                    updateArrayItem('languages', idx, { proficiency: e.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeArrayItem('languages', idx)}
                  aria-label="Remove language"
                >
                  <Trash2 className="h-4 w-4 text-rose-400" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Additional Sections */}
        <div className="space-y-3 pt-4 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-white">
                Publications, Internships, Volunteer, Awards &amp; References
              </h4>
              <p className="text-xs text-slate-400">
                Add specialized career blocks tailored to your background.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() =>
                addArrayItem('additionalSections', {
                  type: 'internship',
                  title: 'Internships',
                  subtitle: '',
                  organization: '',
                  date: '',
                  description: '',
                  items: [],
                })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add Section
            </Button>
          </div>

          {extras.map((sec, idx) => (
            <div
              key={sec.id}
              className="rounded-xl bg-[#0D1426] border border-slate-800 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <select
                  value={sec.type}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    const labelObj = ADDITIONAL_TYPES.find((t) => t.value === nextType);
                    updateArrayItem('additionalSections', idx, {
                      type: nextType,
                      title: labelObj?.label || sec.title,
                    });
                  }}
                  className="rounded-xl bg-[#151D32] border border-slate-700 px-3 py-1.5 text-xs text-white"
                >
                  {ADDITIONAL_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => removeArrayItem('additionalSections', idx)}
                  className="text-rose-400 hover:text-rose-300"
                  aria-label="Remove section"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Section Heading"
                  value={sec.title}
                  onChange={(e) =>
                    updateArrayItem('additionalSections', idx, { title: e.target.value })
                  }
                />
                <Input
                  label="Subtitle / Role / Paper Title"
                  value={sec.subtitle}
                  onChange={(e) =>
                    updateArrayItem('additionalSections', idx, { subtitle: e.target.value })
                  }
                />
                <Input
                  label="Organization / Journal"
                  value={sec.organization}
                  onChange={(e) =>
                    updateArrayItem('additionalSections', idx, {
                      organization: e.target.value,
                    })
                  }
                />
                <Input
                  label="Date"
                  value={sec.date}
                  onChange={(e) =>
                    updateArrayItem('additionalSections', idx, { date: e.target.value })
                  }
                />
              </div>
              <Textarea
                label="Description"
                rows={2}
                value={sec.description}
                onChange={(e) =>
                  updateArrayItem('additionalSections', idx, { description: e.target.value })
                }
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Step 10 — Final Review
  const { percentage, checks, missingRequiredFields } = computeResumeCompletion(resume);

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#0D1426] border border-slate-800 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-slate-400">
              Resume Completeness
            </p>
            <p className="text-2xl font-extrabold text-[#20D9F2]">{percentage}% Ready</p>
          </div>
          <select
            value={resume.status || 'draft'}
            onChange={(e) => onChange({ ...resume, status: e.target.value })}
            aria-label="Resume status"
            className="rounded-xl bg-[#151D32] border border-slate-700 px-3 py-2 text-xs font-semibold text-white"
          >
            <option value="draft">Status: Draft</option>
            <option value="completed">Status: Completed</option>
          </select>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#7548F5] to-[#20D9F2] transition-all duration-300"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {missingRequiredFields.length > 0 && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 p-4 space-y-2">
          <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4" />
            Missing Recommended / Required Sections
          </p>
          <div className="flex flex-wrap gap-2">
            {missingRequiredFields.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => onJumpToStep(m.step)}
                className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-xs text-amber-200 underline"
              >
                Complete {m.label} (Step {m.step})
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        {checks.map((c) => (
          <div
            key={c.label}
            className="flex items-center justify-between p-3 rounded-xl bg-[#0D1426] border border-slate-800 text-xs"
          >
            <span className="flex items-center gap-2 text-slate-200">
              {c.passed ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-400" />
              )}
              {c.label}
            </span>
            <button
              type="button"
              onClick={() => onJumpToStep(c.step)}
              className="text-[#20D9F2] hover:underline font-medium"
            >
              Edit Step {c.step}
            </button>
          </div>
        ))}
      </div>

      <Button onClick={onSaveResume} loading={saving} className="w-full" size="lg">
        Save Resume to Account
      </Button>
    </div>
  );
}

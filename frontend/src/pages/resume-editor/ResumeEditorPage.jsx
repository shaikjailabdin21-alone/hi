import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Save,
  Download,
  Printer,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Edit3,
  Eye,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { DashboardSkeleton } from '../../components/ui/Skeleton.jsx';
import { ResumeRenderer } from '../../components/templates/ResumeRenderer.jsx';
import { ResumeStepForms } from '../../components/forms/ResumeStepForms.jsx';
import { AiAssistantPanel } from '../../components/resume/AiAssistantPanel.jsx';
import { resumeApi } from '../../api/resumeApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CAREER_CATEGORIES, getCategoryById } from '../../constants/careerCategories.js';
import { RESUME_TEMPLATES } from '../../constants/templates.js';
import { createEmptyResume, createItemId } from '../../utils/resumeHelpers.js';
import { generateResumePdf } from '../../utils/pdfExporter.js';

const BASE_STEPS = [
  { num: 1, defaultLabel: 'Personal Info' },
  { num: 2, defaultLabel: 'Summary' },
  { num: 3, defaultLabel: 'Education' },
  { num: 4, defaultLabel: 'Experience' },
  { num: 5, defaultLabel: 'Projects' },
  { num: 6, defaultLabel: 'Skills' },
  { num: 7, defaultLabel: 'Certifications' },
  { num: 8, defaultLabel: 'Achievements' },
  { num: 9, defaultLabel: 'Additional' },
  { num: 10, defaultLabel: 'Final Review' },
];

export function ResumeEditorPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const isNew = !id || id === 'new';

  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const skipNextFetchIdRef = useRef(null);
  const initializedNewKeyRef = useRef(null);
  const userRef = useRef(user);
  userRef.current = user;
  const [currentStep, setCurrentStep] = useState(1);
  const [mobilePane, setMobilePane] = useState('edit');
  const [showAiDrawer, setShowAiDrawer] = useState(false);

  const [zoom, setZoom] = useState(0.64);
  const [previewPage, setPreviewPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);

  const categoryParam = searchParams.get('category') || '';
  const templateParam = searchParams.get('template') || '';

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        if (isNew) {
          const newKey = `${categoryParam}:${templateParam}`;
          if (initializedNewKeyRef.current === newKey) {
            if (active) setLoading(false);
            return;
          }
          setLoading(true);
          const currentUser = userRef.current;
          const catParam =
            categoryParam ||
            currentUser?.profile?.defaultCareerCategory ||
            'software-developer';
          const tplParam =
            templateParam || currentUser?.preferences?.defaultTemplateId;
          const draft = createEmptyResume({
            category: catParam,
            templateId: tplParam,
            user: currentUser,
          });
          if (active) {
            initializedNewKeyRef.current = newKey;
            setResume(draft);
            setCurrentStep(1);
          }
        } else {
          initializedNewKeyRef.current = null;
          if (skipNextFetchIdRef.current === id) {
            skipNextFetchIdRef.current = null;
            if (active) setLoading(false);
            return;
          }
          setLoading(true);
          const data = await resumeApi.getById(id);
          if (!active) return;
          const loaded = templateParam
            ? { ...data.resume, templateId: templateParam }
            : data.resume;
          setResume(loaded);
          setCurrentStep(loaded.lastEditedStep || 1);
        }
      } catch (err) {
        if (active) {
          toast.error(err.message || 'Unable to load resume');
          navigate('/dashboard/resumes');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [id, isNew, categoryParam, templateParam, toast, navigate]);

  const categoryMeta = getCategoryById(resume?.category);

  async function handleSave({ silent = false } = {}) {
    if (!resume) return null;
    if (!resume.title?.trim()) {
      toast.error('Please enter a resume title before saving.');
      return null;
    }

    setSaving(true);
    try {
      const payload = {
        title: resume.title.trim(),
        category: resume.category,
        templateId: resume.templateId,
        status: resume.status || 'draft',
        lastEditedStep: currentStep,
        personalInformation: resume.personalInformation,
        summary: resume.summary,
        education: resume.education,
        experience: resume.experience,
        projects: resume.projects,
        skills: resume.skills,
        certifications: resume.certifications,
        achievements: resume.achievements,
        languages: resume.languages,
        additionalSections: resume.additionalSections,
      };

      if (resume._id) {
        const updated = await resumeApi.update(resume._id, payload);
        setResume(updated.resume);
        if (!silent) toast.success('Resume saved to MongoDB');
        return updated.resume;
      }

      const created = await resumeApi.create(payload);
      skipNextFetchIdRef.current = created.resume._id;
      setResume(created.resume);
      if (!silent) toast.success('Resume created and saved');
      navigate(`/resume-editor/${created.resume._id}`, { replace: true });
      return created.resume;
    } catch (err) {
      toast.error(err.message || 'Failed to save resume');
      return null;
    } finally {
      setSaving(false);
    }
  }

  function handleStepChange(nextStep) {
    setCurrentStep(Math.min(10, Math.max(1, nextStep)));
  }

  if (loading || !resume) {
    return (
      <DashboardLayout pageTitle="Resume Editor">
        <DashboardSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout pageTitle={resume.title || 'Resume Editor'}>
      <div className="space-y-4">
        {/* Top Editor Control Bar */}
        <div className="glass-panel rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/dashboard/resumes')}
              aria-label="Back to My Resumes"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>

            <input
              type="text"
              value={resume.title}
              onChange={(e) => setResume({ ...resume, title: e.target.value })}
              aria-label="Resume title"
              placeholder="Resume Title"
              className="rounded-xl bg-[#0D1426] border border-slate-700/80 px-3 py-1.5 text-sm font-bold text-white min-w-[200px] flex-1 max-w-xs focus:outline-none focus:border-[#20D9F2]"
            />

            <select
              value={resume.category}
              onChange={(e) => setResume({ ...resume, category: e.target.value })}
              aria-label="Career category"
              className="rounded-xl bg-[#0D1426] border border-slate-700/80 px-3 py-1.5 text-xs text-[#20D9F2] font-semibold"
            >
              {CAREER_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            <select
              value={resume.templateId}
              onChange={(e) => setResume({ ...resume, templateId: e.target.value })}
              aria-label="Select template"
              className="rounded-xl bg-[#0D1426] border border-slate-700/80 px-3 py-1.5 text-xs text-slate-200"
            >
              {RESUME_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  Template: {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={showAiDrawer ? 'primary' : 'secondary'}
              onClick={() => setShowAiDrawer((prev) => !prev)}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#20D9F2]" />
              AI &amp; ATS
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </Button>
            <Button
              size="sm"
              variant="cyan"
              onClick={() => {
                generateResumePdf(resume);
                toast.success('Multi-page A4 PDF downloaded');
              }}
            >
              <Download className="h-3.5 w-3.5" />
              PDF
            </Button>
            <Button size="sm" loading={saving} onClick={() => handleSave()}>
              <Save className="h-3.5 w-3.5" />
              Save
            </Button>
          </div>
        </div>

        {/* Mobile Edit / Preview Switcher */}
        <div className="lg:hidden flex rounded-xl bg-[#151D32] border border-slate-800 p-1 no-print">
          <button
            type="button"
            onClick={() => setMobilePane('edit')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
              mobilePane === 'edit' ? 'bg-[#7548F5] text-white' : 'text-slate-400'
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Resume
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
              mobilePane === 'preview' ? 'bg-[#7548F5] text-white' : 'text-slate-400'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Live Preview
          </button>
        </div>

        {/* Optional Collapsible AI & ATS Checker */}
        {showAiDrawer && (
          <div className="no-print">
            <AiAssistantPanel
              resume={resume}
              onApplySummary={(improved) =>
                setResume((prev) => ({
                  ...prev,
                  summary: { ...(prev.summary || {}), description: improved },
                }))
              }
              onAddSkill={(skillName) =>
                setResume((prev) => {
                  const exists = (prev.skills || []).some(
                    (s) => s.name.toLowerCase() === skillName.toLowerCase()
                  );
                  if (exists) return prev;
                  return {
                    ...prev,
                    skills: [
                      ...(prev.skills || []),
                      { id: createItemId('sk'), name: skillName, category: 'technical' },
                    ],
                  };
                })
              }
            />
          </div>
        )}

        {/* Split-Screen Desktop Editor + Live Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Form Column */}
          <div
            className={`lg:col-span-6 space-y-4 no-print ${
              mobilePane === 'edit' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* 10-Step Progress Bar */}
            <div className="glass-panel rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#20D9F2]">
                  Step {currentStep} of 10:{' '}
                  {categoryMeta?.stepLabels?.[currentStep] ||
                    BASE_STEPS[currentStep - 1]?.defaultLabel}
                </span>
                <span className="text-slate-400">{currentStep * 10}%</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {BASE_STEPS.map((st) => {
                  const label = categoryMeta?.stepLabels?.[st.num] || st.defaultLabel;
                  const active = currentStep === st.num;
                  return (
                    <button
                      key={st.num}
                      type="button"
                      onClick={() => handleStepChange(st.num)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                        active
                          ? 'bg-[#7548F5] text-white shadow-sm'
                          : 'bg-[#0D1426] text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {st.num}. {label.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Step Form */}
            <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-6">
              <div className="border-b border-slate-800 pb-3">
                <h2 className="text-lg font-bold text-white">
                  {categoryMeta?.stepLabels?.[currentStep] ||
                    BASE_STEPS[currentStep - 1]?.defaultLabel}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tailored for {categoryMeta?.title}. Your live preview updates automatically as
                  you type.
                </p>
              </div>

              <ResumeStepForms
                step={currentStep}
                resume={resume}
                categoryMeta={categoryMeta}
                onChange={setResume}
                onJumpToStep={handleStepChange}
                onSaveResume={() => handleSave()}
                saving={saving}
              />

              <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentStep <= 1}
                  onClick={() => handleStepChange(currentStep - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>

                {currentStep < 10 ? (
                  <Button size="sm" onClick={() => handleStepChange(currentStep + 1)}>
                    Next Step
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="cyan"
                    onClick={() => {
                      generateResumePdf(resume);
                      toast.success('PDF exported');
                    }}
                  >
                    <Download className="h-4 w-4" />
                    Export A4 PDF
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Right Live Preview Column */}
          <div
            className={`lg:col-span-6 lg:sticky lg:top-20 space-y-3 ${
              mobilePane === 'preview' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="glass-panel rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs no-print">
              <span className="font-semibold text-slate-300">Live A4 Preview</span>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-lg bg-[#0D1426] border border-slate-800 px-2 py-1">
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) => Math.max(0.42, Number((z - 0.08).toFixed(2))))
                    }
                    className="p-0.5 text-slate-300 hover:text-white"
                    aria-label="Zoom out preview"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono text-[11px] text-slate-200 px-1">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) => Math.min(1.0, Number((z + 0.08).toFixed(2))))
                    }
                    className="p-0.5 text-slate-300 hover:text-white"
                    aria-label="Zoom in preview"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="inline-flex items-center gap-1 rounded-lg bg-[#0D1426] border border-slate-800 px-2 py-1">
                  <button
                    type="button"
                    disabled={previewPage <= 1}
                    onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                    className="p-0.5 text-slate-300 disabled:opacity-40"
                    aria-label="Previous preview page"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-[11px] text-slate-300">
                    {previewPage}/{pageCount}
                  </span>
                  <button
                    type="button"
                    disabled={previewPage >= pageCount}
                    onClick={() => setPreviewPage((p) => Math.min(pageCount, p + 1))}
                    className="p-0.5 text-slate-300 disabled:opacity-40"
                    aria-label="Next preview page"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-3 sm:p-4 overflow-x-auto flex justify-center">
              <ResumeRenderer
                resume={resume}
                templateId={resume.templateId}
                zoom={zoom}
                currentPage={previewPage}
                onPageCountChange={setPageCount}
              />
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

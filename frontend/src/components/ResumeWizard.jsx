import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronLeft,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  LayoutTemplate,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import {
  ADDITIONAL_GROUPS,
  SKILL_CATEGORIES,
  TEMPLATES,
  computeWizardProgress,
  getCompletedStepIds,
  getWizardStepsForPurpose,
  normalizeResumeData,
  resolvePurpose,
  validateStepData,
} from '../utils/resumeModel.js';
import ResumePaper, { AuthenticatedImage } from './ResumePaper.jsx';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_RAW_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB raw upload before 400x400 crop

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

async function renderCroppedDataUrl(src, mimeType, zoom, offsetX, offsetY) {
  if (typeof document === 'undefined') return src;
  const size = 400;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return src;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const timer = setTimeout(() => finish(src), 1500);
    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      try {
        if (!img.naturalWidth || !img.naturalHeight) {
          finish(src);
          return;
        }
        const baseScale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
        const drawScale = baseScale * zoom;
        const drawW = img.naturalWidth * drawScale;
        const drawH = img.naturalHeight * drawScale;
        const maxShiftX = Math.max(0, (drawW - size) / 2);
        const maxShiftY = Math.max(0, (drawH - size) / 2);
        const dx = (size - drawW) / 2 + (offsetX / 100) * maxShiftX;
        const dy = (size - drawH) / 2 + (offsetY / 100) * maxShiftY;
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, dx, dy, drawW, drawH);
        const outputType = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
        finish(canvas.toDataURL(outputType, 0.9));
      } catch {
        finish(src);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish(src);
    };
    img.src = src;
  });
}

export default function ResumeWizard({
  resume: rawResume,
  setResume,
  step,
  setStep,
  onSaved,
  busy,
  toast,
  navigate,
}) {
  const resume = normalizeResumeData(rawResume);
  const [scale, setScale] = useState(0.78);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [stepError, setStepError] = useState('');
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | error
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [docxBusy, setDocxBusy] = useState(false);
  const [showEditJump, setShowEditJump] = useState(false);
  const [fullPreviewModal, setFullPreviewModal] = useState(false);

  // Refs to ensure auto-save never spawns duplicate MongoDB documents
  const latestResumeRef = useRef(resume);
  const resumeIdRef = useRef(resume._id || null);
  const saveLockRef = useRef(Promise.resolve(null));
  const mountedRef = useRef(true);
  const dirtyRef = useRef(false);
  const autoSaveTimerRef = useRef(null);
  const initIdRef = useRef(resume._id || 'new');

  latestResumeRef.current = resume;
  if (resume._id && resumeIdRef.current !== resume._id) {
    resumeIdRef.current = resume._id;
  }

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, []);

  useEffect(() => {
    // Reset dirty tracker when switching to a different resume session
    const nextKey = rawResume?._id || 'new';
    if (initIdRef.current !== nextKey) {
      initIdRef.current = nextKey;
      resumeIdRef.current = rawResume?._id || null;
      dirtyRef.current = false;
      setSaveState(rawResume?._id ? 'saved' : 'idle');
      setStepError('');
    }
  }, [rawResume?._id]);

  const persistResume = async (snapshotOverride = null, { notify = false, markCompleted = null } = {}) => {
    const run = async () => {
      const source = normalizeResumeData(snapshotOverride || latestResumeRef.current);
      const chosenTemplate = source.selectedTemplate || source.templateId || 'modern';
      const inferredTitle =
        source.title && source.title !== 'Untitled resume'
          ? source.title
          : source.personalInformation.fullName
            ? `${source.personalInformation.fullName.trim()} Resume`
            : 'Untitled resume';

      const payload = {
        ...source,
        title: inferredTitle.slice(0, 120),
        templateId: chosenTemplate,
        selectedTemplate: chosenTemplate,
        ...(markCompleted !== null ? { status: markCompleted ? 'completed' : 'draft' } : {}),
      };
      delete payload._id;
      delete payload.createdAt;
      delete payload.updatedAt;
      delete payload.__v;

      if (mountedRef.current) setSaveState('saving');
      try {
        const targetId = resumeIdRef.current;
        const saved = targetId
          ? await api.update(targetId, payload)
          : await api.create(payload);

        if (saved?._id) {
          resumeIdRef.current = saved._id;
        }
        dirtyRef.current = false;
        if (mountedRef.current) {
          setSaveState('saved');
          setLastSavedAt(new Date());
          setResume((prev) =>
            normalizeResumeData({
              ...(prev || {}),
              ...saved,
            })
          );
        }
        onSaved?.(saved);
        if (notify) toast?.('Your resume has been saved.');
        return saved;
      } catch (err) {
        if (mountedRef.current) setSaveState('error');
        if (notify) toast?.(err?.message || 'Failed to save resume.', true);
        return null;
      }
    };

    const queued = saveLockRef.current.then(run, run);
    saveLockRef.current = queued;
    return queued;
  };

  // Debounced periodic auto-save whenever user edits fields
  const scheduleAutoSave = () => {
    dirtyRef.current = true;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      if (dirtyRef.current) {
        persistResume();
      }
    }, 1500);
  };

  const patchResume = (updater) => {
    setStepError('');
    setResume((prev) => {
      const current = normalizeResumeData(prev);
      const updated = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
      const normalized = normalizeResumeData(updated);
      latestResumeRef.current = normalized;
      return normalized;
    });
    scheduleAutoSave();
  };

  const info = resume.personalInformation;
  const setPersonalField = (key, value) => {
    patchResume((curr) => ({
      ...curr,
      ...(key === 'summary' ? { summary: value } : {}),
      personalInformation: {
        ...curr.personalInformation,
        [key]: value,
      },
    }));
  };

  const purpose = resolvePurpose(resume.resumePurpose || resume.category);
  const steps = getWizardStepsForPurpose(purpose.id);
  const totalSteps = steps.length;
  const clampedStep = Math.max(1, Math.min(totalSteps, step));
  const currentStepMeta = steps.find((s) => s.id === clampedStep) || steps[0];
  const completedSteps = getCompletedStepIds(resume, steps);
  const progressPercent = computeWizardProgress(clampedStep, completedSteps, totalSteps);
  const previewStepId = steps[steps.length - 1]?.id || totalSteps;

  const goToStep = async (targetStep) => {
    if (targetStep === clampedStep) return;
    if (targetStep > clampedStep) {
      for (let checkId = clampedStep; checkId < targetStep; checkId += 1) {
        const result = validateStepData(checkId, latestResumeRef.current, steps);
        if (!result.valid) {
          setStep(checkId);
          setStepError(result.message);
          toast?.(result.message, true);
          return;
        }
      }
    }
    setStepError('');
    setShowEditJump(false);
    setStep(targetStep);
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (dirtyRef.current || !resumeIdRef.current) {
      persistResume();
    }
  };

  const handleNext = async () => {
    const validation = validateStepData(clampedStep, latestResumeRef.current, steps);
    if (!validation.valid) {
      setStepError(validation.message);
      toast?.(validation.message, true);
      return;
    }
    setStepError('');
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const nextStep = Math.min(totalSteps, clampedStep + 1);
    setStep(nextStep);
    await persistResume();
  };

  const handlePrevious = async () => {
    setStepError('');
    if (clampedStep <= 1) return;
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    setStep(clampedStep - 1);
    if (dirtyRef.current) {
      persistResume();
    }
  };

  const handleSaveProgress = async () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    await persistResume(null, { notify: true });
  };

  const handleFinalSave = async () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    await persistResume(null, { notify: true });
  };

  const handleBackToDashboard = async () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (dirtyRef.current || !resumeIdRef.current) {
      await persistResume();
    }
    navigate('dashboard');
  };

  const handleDownloadPdf = () => {
    window.print();
  };

  const handleDownloadDocx = async () => {
    setDocxBusy(true);
    try {
      const { downloadResumeDocx } = await import('../utils/docxExport.js');
      await downloadResumeDocx(latestResumeRef.current);
      toast?.('Word document (.docx) downloaded.');
    } catch (err) {
      toast?.(err?.message || 'Could not generate Word document.', true);
    } finally {
      if (mountedRef.current) setDocxBusy(false);
    }
  };

  const handleImproveSummary = async () => {
    const text = (resume.summary || info.summary || '').trim();
    if (text.length < 10) {
      toast?.('Enter at least 10 characters in your summary to improve with AI.', true);
      return;
    }
    setAiBusy(true);
    try {
      const result = await api.improve({ action: 'Professionalize', text });
      if (result?.text) {
        setPersonalField('summary', result.text);
        toast?.('Summary updated with AI suggestion.');
      }
    } catch (err) {
      toast?.(err?.message || 'AI suggestion is currently unavailable.', true);
    } finally {
      if (mountedRef.current) setAiBusy(false);
    }
  };

  const saveIndicatorText =
    saveState === 'saving'
      ? 'Saving…'
      : saveState === 'error'
        ? 'Save failed'
        : saveState === 'saved'
          ? `Saved${lastSavedAt ? ` · ${lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}`
          : 'Auto-save ready';

  const isPreviewStep = currentStepMeta.key === 'preview';

  return (
    <div className="editor-app">
      <header className="editor-header">
        <button type="button" className="brand editor-brand" onClick={handleBackToDashboard}>
          <span className="brand-mark">
            <Sparkles size={18} />
          </span>
          <span>
            fullness<span className="brand-light">labs</span>
          </span>
        </button>

        <div className="editor-title">
          <span className={`save-indicator save-${saveState}`} aria-live="polite">
            <i /> {saveIndicatorText}
            {saveState === 'error' && (
              <button type="button" className="retry-save-link" onClick={handleSaveProgress}>
                Retry
              </button>
            )}
          </span>
          <span>
            {resume.title || 'Untitled resume'} · <small className="editor-purpose-pill">{purpose.title}</small>
          </span>
        </div>

        <div className="editor-actions">
          <button type="button" className="btn-outline compact hide-mobile" onClick={() => goToStep(previewStepId)}>
            <LayoutTemplate size={15} /> Preview
          </button>
          <button type="button" className="btn-outline compact" onClick={handleDownloadPdf}>
            <Download size={15} /> Download PDF
          </button>
          <button
            type="button"
            className="btn-primary compact"
            onClick={handleBackToDashboard}
            disabled={busy || saveState === 'saving'}
          >
            Back to Dashboard
          </button>
        </div>
      </header>

      <div className="wizard-stepper" role="navigation" aria-label="Resume builder steps">
        <div className="wizard-stepper-inner">
          {steps.map((s) => {
            const done = completedSteps.has(s.id);
            const active = clampedStep === s.id;
            return (
              <button
                key={s.id}
                type="button"
                className={`stepper-pill ${active ? 'active' : ''} ${done ? 'done' : ''}`}
                aria-current={active ? 'step' : undefined}
                onClick={() => goToStep(s.id)}
              >
                <span className="stepper-num">{done && !active ? <Check size={12} /> : s.id}</span>
                <span className="stepper-label">{s.title}</span>
              </button>
            );
          })}
        </div>
        <div className="wizard-progress-meta">
          <span>
            Step {clampedStep} of {totalSteps}
          </span>
          <b>{progressPercent}% complete</b>
        </div>
        <div className="progress-track wizard-track">
          <i style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      {!isPreviewStep && (
        <div className="editor-mobile-tabs">
          <button type="button" className={!mobilePreview ? 'selected' : ''} onClick={() => setMobilePreview(false)}>
            Form
          </button>
          <button type="button" className={mobilePreview ? 'selected' : ''} onClick={() => setMobilePreview(true)}>
            Preview
          </button>
        </div>
      )}

      <div className={`editor-layout ${isPreviewStep ? 'preview-only-layout' : ''}`}>
        {!isPreviewStep && (
          <aside className={`editor-form ${mobilePreview ? 'hide-on-mobile' : ''}`}>
            <div className="step-header-block">
              <span className="eyebrow">
                STEP {clampedStep} OF {totalSteps} · {purpose.title.toUpperCase()}
              </span>
              <h1>{currentStepMeta.title}</h1>
              <p className="editor-subtitle">{currentStepMeta.subtitle}</p>
            </div>

            {stepError && (
              <div className="wizard-error-banner" role="alert">
                {stepError}
              </div>
            )}

            <form
              className="wizard-form-shell"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handleNext();
              }}
            >
              <div className="wizard-step-body">
                {currentStepMeta.key === 'personal' && (
                  <StepPersonalInfo
                    resume={resume}
                    purpose={purpose}
                    patchResume={patchResume}
                    setPersonalField={setPersonalField}
                    onImproveSummary={handleImproveSummary}
                    aiBusy={aiBusy}
                  />
                )}

                {currentStepMeta.key === 'photo' && (
                  <StepProfilePicture
                    resume={resume}
                    patchResume={patchResume}
                    persistResume={persistResume}
                    toast={toast}
                  />
                )}

                {currentStepMeta.key === 'education' && <StepEducation resume={resume} patchResume={patchResume} />}

                {currentStepMeta.key === 'experience' && <StepExperience resume={resume} patchResume={patchResume} />}

                {currentStepMeta.key === 'skills' && <StepTechnicalSkills resume={resume} patchResume={patchResume} />}

                {currentStepMeta.key === 'projects' && <StepProjects resume={resume} patchResume={patchResume} />}

                {currentStepMeta.key === 'certifications' && <StepCertifications resume={resume} patchResume={patchResume} />}

                {currentStepMeta.key === 'additional' && (
                  <StepAdditionalInfo resume={resume} purpose={purpose} patchResume={patchResume} />
                )}
              </div>

              <div className="editor-nav wizard-nav">
                <button type="button" className="btn-outline" disabled={clampedStep === 1} onClick={handlePrevious}>
                  <ChevronLeft size={15} /> Previous
                </button>

                <button
                  type="button"
                  className="btn-outline"
                  disabled={saveState === 'saving'}
                  onClick={handleSaveProgress}
                >
                  <Save size={14} /> {saveState === 'saving' ? 'Saving…' : 'Save Progress'}
                </button>

                <button type="submit" className="btn-primary">
                  Next <ArrowRight size={15} />
                </button>
              </div>
            </form>

            <div className="editor-credit">
              DESIGN &amp; DEVELOPER: <b>SHAIK.JAILABDIN</b> · <a href="https://fullnesslabs.tech/">fullness labs</a>
            </div>
          </aside>
        )}

        <section
          className={`editor-preview ${isPreviewStep ? 'final-preview-stage' : ''} ${
            !isPreviewStep && mobilePreview ? 'show-on-mobile' : ''
          }`}
        >
          <div className="preview-toolbar">
            <div>
              <span className="preview-live">
                <i /> {isPreviewStep ? 'FINAL RESUME PREVIEW' : 'LIVE PREVIEW'}
              </span>
              <span className="preview-page">A4 Layout · Multi-page ready</span>
            </div>

            <div className="preview-controls">
              <select
                aria-label="Resume template"
                value={resume.selectedTemplate || resume.templateId || 'modern'}
                onChange={(e) => {
                  const tplId = e.target.value;
                  patchResume((curr) => ({ ...curr, templateId: tplId, selectedTemplate: tplId }));
                }}
              >
                {TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <button type="button" aria-label="Zoom out" onClick={() => setScale(Math.max(0.48, scale - 0.08))}>
                −
              </button>
              <span>{Math.round(scale * 100)}%</span>
              <button type="button" aria-label="Zoom in" onClick={() => setScale(Math.min(1.1, scale + 0.08))}>
                +
              </button>
            </div>
          </div>

          {isPreviewStep && (
            <div className="final-actions-bar">
              <div className="final-actions-left">
                <div className="edit-jump-wrap">
                  <button
                    type="button"
                    className="btn-outline compact"
                    onClick={() => setShowEditJump((v) => !v)}
                  >
                    <Pencil size={14} /> Edit Resume
                  </button>
                  {showEditJump && (
                    <div className="edit-jump-menu">
                      {steps.slice(0, -1).map((s) => (
                        <button key={s.id} type="button" onClick={() => goToStep(s.id)}>
                          {s.id}. {s.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button type="button" className="btn-outline compact" onClick={() => setFullPreviewModal(true)}>
                  <Eye size={14} /> Preview Resume
                </button>

                <label className="complete-toggle final-complete-toggle">
                  <input
                    type="checkbox"
                    checked={resume.status === 'completed'}
                    onChange={(e) => patchResume((curr) => ({ ...curr, status: e.target.checked ? 'completed' : 'draft' }))}
                  />
                  Mark as completed
                </label>
              </div>

              <div className="final-actions-right">
                <button
                  type="button"
                  className="btn-primary compact"
                  disabled={saveState === 'saving' || busy}
                  onClick={handleFinalSave}
                >
                  <Save size={14} /> {saveState === 'saving' ? 'Saving…' : 'Save Resume'}
                </button>
                <button type="button" className="btn-outline compact" onClick={handleDownloadPdf}>
                  <Download size={14} /> Download PDF
                </button>
                <button
                  type="button"
                  className="btn-outline compact"
                  disabled={docxBusy}
                  onClick={handleDownloadDocx}
                >
                  <FileText size={14} /> {docxBusy ? 'Preparing…' : 'Download DOCX'}
                </button>
                <button type="button" className="btn-outline compact" onClick={handleBackToDashboard}>
                  <ArrowLeft size={14} /> Back to Dashboard
                </button>
              </div>
            </div>
          )}

          <div className="paper-stage">
            <div className="paper-scale" style={{ transform: `scale(${scale})` }}>
              <ResumePaper resume={resume} template={resume.selectedTemplate || resume.templateId || 'modern'} />
            </div>
          </div>
        </section>
      </div>

      {fullPreviewModal && (
        <div
          className="template-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Full resume preview"
          onClick={() => setFullPreviewModal(false)}
        >
          <div className="template-modal" onClick={(e) => e.stopPropagation()}>
            <div className="template-modal-head">
              <div>
                <b>{resume.personalInformation.fullName || resume.title || 'Resume Preview'}</b>
                <small>{purpose.title}</small>
              </div>
              <div className="template-modal-actions">
                <button type="button" className="btn-primary compact" onClick={handleDownloadPdf}>
                  <Download size={14} /> Download PDF
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Close resume preview"
                  onClick={() => setFullPreviewModal(false)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="template-modal-body">
              <ResumePaper resume={resume} template={resume.selectedTemplate || resume.templateId || 'modern'} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StepPersonalInfo({ resume, purpose, patchResume, setPersonalField, onImproveSummary, aiBusy }) {
  const info = resume.personalInformation;
  return (
    <div className="editor-fields">
      <label className="form-field">
        Resume Title
        <input
          value={resume.title || ''}
          onChange={(e) => patchResume((curr) => ({ ...curr, title: e.target.value }))}
          placeholder="e.g. Full Stack Developer Resume"
        />
      </label>

      <div className="field-grid">
        <label className="form-field">
          Full Name *
          <input
            value={info.fullName || ''}
            onChange={(e) => setPersonalField('fullName', e.target.value)}
            placeholder="Jordan Morgan"
            required
          />
        </label>

        <label className="form-field">
          Professional Title *
          <input
            value={info.professionalTitle || ''}
            onChange={(e) => setPersonalField('professionalTitle', e.target.value)}
            placeholder="Senior Software Engineer"
            required
          />
        </label>

        <label className="form-field">
          Email *
          <input
            type="email"
            value={info.email || ''}
            onChange={(e) => setPersonalField('email', e.target.value)}
            placeholder="you@example.com"
            required
          />
        </label>

        <label className="form-field">
          Phone Number
          <input
            type="tel"
            value={info.phone || ''}
            onChange={(e) => setPersonalField('phone', e.target.value)}
            placeholder="+1 555 010 1234"
          />
        </label>

        <label className="form-field">
          Location
          <input
            value={info.location || ''}
            onChange={(e) => setPersonalField('location', e.target.value)}
            placeholder="City, Country"
          />
        </label>

        <label className="form-field">
          LinkedIn URL
          <input
            value={info.linkedin || ''}
            onChange={(e) => setPersonalField('linkedin', e.target.value)}
            placeholder="https://linkedin.com/in/username"
          />
        </label>

        <label className="form-field">
          GitHub URL
          <input
            value={info.github || ''}
            onChange={(e) => setPersonalField('github', e.target.value)}
            placeholder="https://github.com/username"
          />
        </label>

        <label className="form-field">
          Portfolio Website
          <input
            value={info.website || ''}
            onChange={(e) => setPersonalField('website', e.target.value)}
            placeholder="https://yourportfolio.com"
          />
        </label>
      </div>

      <label className="form-field">
        {purpose?.summaryLabel || 'Professional Summary'}
        <textarea
          rows="4"
          value={resume.summary || info.summary || ''}
          onChange={(e) => setPersonalField('summary', e.target.value)}
          placeholder={purpose?.summaryPlaceholder || 'Concise summary of your experience, core strengths, and impact.'}
        />
      </label>

      <button type="button" className="ai-suggest" disabled={aiBusy} onClick={onImproveSummary}>
        <Sparkles size={15} /> {aiBusy ? 'Polishing…' : 'Improve summary with AI'} <ArrowRight size={14} />
      </button>
    </div>
  );
}

function StepProfilePicture({ resume, patchResume, persistResume, toast }) {
  const inputRef = useRef(null);
  const [rawImage, setRawImage] = useState(null); // { src, mimeType }
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragOriginRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const mime = (file.type || '').toLowerCase();
    const extOk = /\.(jpe?g|png|webp)$/i.test(file.name || '');
    if (!ALLOWED_IMAGE_TYPES.has(mime) && !extOk) {
      toast?.('Please select a JPG, JPEG, PNG, or WEBP image.', true);
      return;
    }
    if (file.size > MAX_RAW_IMAGE_BYTES) {
      toast?.('Image file must be 5 MB or smaller.', true);
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setRawImage({ src: dataUrl, mimeType: mime || 'image/jpeg' });
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
    } catch (err) {
      toast?.(err.message, true);
    }
  };

  const handleApplyCropAndUpload = async () => {
    if (!rawImage?.src) return;
    setUploading(true);
    try {
      const croppedUrl = await renderCroppedDataUrl(rawImage.src, rawImage.mimeType, zoom, offsetX, offsetY);
      const uploaded = await api.uploadProfileImage(croppedUrl);
      const imageUrl = uploaded?.url || croppedUrl;
      const nextSnapshot = normalizeResumeData({ ...resume, profileImage: imageUrl });
      patchResume({ profileImage: imageUrl });
      setRawImage(null);
      await persistResume(nextSnapshot);
      toast?.('Profile picture saved.');
    } catch (err) {
      toast?.(err?.message || 'Could not upload profile picture.', true);
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePicture = async () => {
    const current = resume.profileImage || '';
    const tokenMatch = current.match(/\/profile-image\/([a-f0-9]{48})$/i);
    setRawImage(null);
    const nextSnapshot = normalizeResumeData({ ...resume, profileImage: '' });
    patchResume({ profileImage: '' });
    if (tokenMatch) {
      api.deleteProfileImage(tokenMatch[1]).catch(() => {});
    }
    await persistResume(nextSnapshot);
    toast?.('Profile picture removed.');
  };

  const onPointerDown = (e) => {
    setDragging(true);
    dragOriginRef.current = { x: e.clientX, y: e.clientY, startX: offsetX, startY: offsetY };
  };

  const onPointerMove = (e) => {
    if (!dragging || !dragOriginRef.current) return;
    const dx = e.clientX - dragOriginRef.current.x;
    const dy = e.clientY - dragOriginRef.current.y;
    setOffsetX(Math.max(-100, Math.min(100, Math.round(dragOriginRef.current.startX + dx))));
    setOffsetY(Math.max(-100, Math.min(100, Math.round(dragOriginRef.current.startY + dy))));
  };

  const onPointerUp = () => {
    setDragging(false);
    dragOriginRef.current = null;
  };

  return (
    <div className="photo-step-card">
      <input
        ref={inputRef}
        type="file"
        aria-label="Upload profile picture"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="visually-hidden-input"
        onChange={handleFileChange}
      />

      {!rawImage ? (
        <div className="photo-current-box">
          <div className="photo-preview-frame">
            {resume.profileImage ? (
              <AuthenticatedImage src={resume.profileImage} alt="Uploaded profile" className="photo-preview-img" />
            ) : (
              <div className="photo-empty-placeholder">
                <Camera size={28} />
                <span>No photo added (optional)</span>
              </div>
            )}
          </div>

          <div className="photo-actions-col">
            <p className="photo-hint">
              Supported formats: JPG, JPEG, PNG, WEBP (up to 5 MB). Profile pictures are optional—you can skip this step or upload and crop a portrait.
            </p>
            <div className="photo-button-row">
              <button type="button" className="btn-primary compact" onClick={() => inputRef.current?.click()}>
                <Upload size={14} /> {resume.profileImage ? 'Change Picture' : 'Upload Picture'}
              </button>
              {resume.profileImage && (
                <button type="button" className="btn-outline compact danger-btn" onClick={handleRemovePicture}>
                  <Trash2 size={14} /> Remove Picture
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="cropper-panel">
          <div className="cropper-head">
            <b>
              <ImageIcon size={14} /> Crop &amp; Reposition Picture
            </b>
            <span>Drag preview or use controls</span>
          </div>

          <div
            className="crop-stage"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
          >
            <img
              src={rawImage.src}
              alt="Crop preview"
              draggable={false}
              style={{
                transform: `translate(${offsetX * 0.4}%, ${offsetY * 0.4}%) scale(${zoom})`,
              }}
            />
          </div>

          <div className="crop-controls">
            <label className="form-field">
              Zoom ({zoom.toFixed(1)}x)
              <input
                type="range"
                min="1"
                max="3"
                step="0.1"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
              />
            </label>
            <div className="field-grid">
              <label className="form-field">
                Horizontal Position
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                />
              </label>
              <label className="form-field">
                Vertical Position
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                />
              </label>
            </div>
          </div>

          <div className="photo-button-row">
            <button
              type="button"
              className="btn-primary compact"
              disabled={uploading}
              onClick={handleApplyCropAndUpload}
            >
              <Check size={14} /> {uploading ? 'Uploading…' : 'Save Cropped Picture'}
            </button>
            <button type="button" className="btn-outline compact" onClick={() => setRawImage(null)}>
              Cancel
            </button>
            <button type="button" className="btn-outline compact" onClick={() => inputRef.current?.click()}>
              <RefreshCw size={14} /> Choose Another
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StepEducation({ resume, patchResume }) {
  const items = resume.education;
  const addEntry = () =>
    patchResume((curr) => ({
      ...curr,
      education: [
        ...curr.education,
        { institution: '', degree: '', department: '', startYear: '', endYear: '', grade: '', description: '' },
      ],
    }));

  const updateEntry = (index, field, value) =>
    patchResume((curr) => ({
      ...curr,
      education: curr.education.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    }));

  const removeEntry = (index) =>
    patchResume((curr) => ({
      ...curr,
      education: curr.education.filter((_, i) => i !== index),
    }));

  return (
    <div className="array-editor">
      {items.length === 0 && (
        <div className="wizard-empty-hint">
          No education entries yet. Click &ldquo;Add Education&rdquo; below to add your academic history.
        </div>
      )}
      {items.map((item, index) => (
        <div className="array-item" key={index}>
          <div className="array-item-head">
            <b>Education {index + 1}</b>
            <button type="button" aria-label={`Remove Education ${index + 1}`} onClick={() => removeEntry(index)}>
              <Trash2 size={14} /> Remove Education
            </button>
          </div>
          <div className="field-grid">
            <label className="form-field">
              Institution Name *
              <input
                value={item.institution || ''}
                onChange={(e) => updateEntry(index, 'institution', e.target.value)}
                placeholder="State University of Technology"
              />
            </label>
            <label className="form-field">
              Degree *
              <input
                value={item.degree || ''}
                onChange={(e) => updateEntry(index, 'degree', e.target.value)}
                placeholder="B.Tech / B.Sc / Master of Science"
              />
            </label>
            <label className="form-field">
              Department
              <input
                value={item.department || item.fieldOfStudy || ''}
                onChange={(e) => updateEntry(index, 'department', e.target.value)}
                placeholder="Computer Science & Engineering"
              />
            </label>
            <label className="form-field">
              CGPA / Percentage
              <input
                value={item.grade || ''}
                onChange={(e) => updateEntry(index, 'grade', e.target.value)}
                placeholder="8.9 CGPA / 88%"
              />
            </label>
            <label className="form-field">
              Start Year
              <input
                value={item.startYear || item.startDate || ''}
                onChange={(e) => updateEntry(index, 'startYear', e.target.value)}
                placeholder="2020"
              />
            </label>
            <label className="form-field">
              End Year
              <input
                value={item.endYear || item.endDate || ''}
                onChange={(e) => updateEntry(index, 'endYear', e.target.value)}
                placeholder="2024"
              />
            </label>
            <label className="form-field wide">
              Description
              <textarea
                rows="3"
                value={item.description || ''}
                onChange={(e) => updateEntry(index, 'description', e.target.value)}
                placeholder="Relevant coursework, honors, or thesis details."
              />
            </label>
          </div>
        </div>
      ))}
      <button type="button" className="add-entry" onClick={addEntry}>
        <Plus size={15} /> Add Education
      </button>
    </div>
  );
}

function StepExperience({ resume, patchResume }) {
  const items = resume.experience;
  const addEntry = () =>
    patchResume((curr) => ({
      ...curr,
      experience: [
        ...curr.experience,
        {
          company: '',
          jobTitle: '',
          employmentType: 'Full-time',
          startDate: '',
          endDate: '',
          responsibilities: '',
          achievements: '',
        },
      ],
    }));

  const updateEntry = (index, field, value) =>
    patchResume((curr) => ({
      ...curr,
      experience: curr.experience.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    }));

  const removeEntry = (index) =>
    patchResume((curr) => ({
      ...curr,
      experience: curr.experience.filter((_, i) => i !== index),
    }));

  return (
    <div className="array-editor">
      {items.length === 0 && (
        <div className="wizard-empty-hint">
          Add internships, full-time roles, or freelance experience—or click Next if you have none yet.
        </div>
      )}
      {items.map((item, index) => (
        <div className="array-item" key={index}>
          <div className="array-item-head">
            <b>Experience {index + 1}</b>
            <button type="button" aria-label={`Remove Experience ${index + 1}`} onClick={() => removeEntry(index)}>
              <Trash2 size={14} /> Remove Experience
            </button>
          </div>
          <div className="field-grid">
            <label className="form-field">
              Company Name *
              <input
                value={item.company || ''}
                onChange={(e) => updateEntry(index, 'company', e.target.value)}
                placeholder="Northstar Studio"
              />
            </label>
            <label className="form-field">
              Job Title *
              <input
                value={item.jobTitle || item.title || ''}
                onChange={(e) => updateEntry(index, 'jobTitle', e.target.value)}
                placeholder="Software Engineer"
              />
            </label>
            <label className="form-field">
              Employment Type
              <select
                value={item.employmentType || 'Full-time'}
                onChange={(e) => updateEntry(index, 'employmentType', e.target.value)}
              >
                {['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance'].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <div className="field-grid compact-pair">
              <label className="form-field">
                Start Date
                <input
                  value={item.startDate || ''}
                  onChange={(e) => updateEntry(index, 'startDate', e.target.value)}
                  placeholder="Jan 2023"
                />
              </label>
              <label className="form-field">
                End Date
                <input
                  value={item.endDate || ''}
                  onChange={(e) => updateEntry(index, 'endDate', e.target.value)}
                  placeholder="Present"
                />
              </label>
            </div>
            <label className="form-field wide">
              Responsibilities
              <textarea
                rows="3"
                value={item.responsibilities || item.description || ''}
                onChange={(e) => updateEntry(index, 'responsibilities', e.target.value)}
                placeholder="Owned API development, frontend architecture, and code reviews."
              />
            </label>
            <label className="form-field wide">
              Achievements
              <textarea
                rows="2"
                value={item.achievements || ''}
                onChange={(e) => updateEntry(index, 'achievements', e.target.value)}
                placeholder="Reduced checkout latency by 32% and improved reliability."
              />
            </label>
          </div>
        </div>
      ))}
      <button type="button" className="add-entry" onClick={addEntry}>
        <Plus size={15} /> Add Experience
      </button>
    </div>
  );
}

function StepTechnicalSkills({ resume, patchResume }) {
  const [drafts, setDrafts] = useState({});

  const addSkill = (categoryId, rawValue) => {
    const cleanNames = String(rawValue || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!cleanNames.length) return;

    patchResume((curr) => {
      const next = [...curr.skills];
      for (const name of cleanNames) {
        const exists = next.some(
          (item) =>
            typeof item === 'object' &&
            item.category === categoryId &&
            String(item.name || '').toLowerCase() === name.toLowerCase()
        );
        if (!exists) {
          next.push({ category: categoryId, name });
        }
      }
      return { ...curr, skills: next };
    });
    setDrafts((d) => ({ ...d, [categoryId]: '' }));
  };

  const removeSkill = (categoryId, name) => {
    patchResume((curr) => ({
      ...curr,
      skills: curr.skills.filter((item) => {
        if (typeof item === 'string') return item !== name;
        return !(item?.category === categoryId && item?.name === name);
      }),
    }));
  };

  return (
    <div className="skills-wizard-list">
      {SKILL_CATEGORIES.map((cat) => {
        const catSkills = resume.skills
          .filter((item) => typeof item === 'object' && item?.category === cat.id)
          .map((item) => item.name);
        const inputVal = drafts[cat.id] || '';
        return (
          <div className="array-item" key={cat.id}>
            <div className="array-item-head">
              <b>{cat.id}</b>
              <span className="field-hint">{catSkills.length} added</span>
            </div>
            <div className="skill-input-row">
              <input
                aria-label={cat.id}
                value={inputVal}
                placeholder={cat.placeholder}
                onChange={(e) => setDrafts((d) => ({ ...d, [cat.id]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill(cat.id, inputVal);
                  }
                }}
              />
              <button type="button" className="btn-outline compact" onClick={() => addSkill(cat.id, inputVal)}>
                <Plus size={14} /> Add
              </button>
            </div>
            {catSkills.length > 0 && (
              <div className="skill-chip-list">
                {catSkills.map((skill) => (
                  <span className="skill-chip" key={skill}>
                    {skill}
                    <button
                      type="button"
                      aria-label={`Remove ${skill}`}
                      onClick={() => removeSkill(cat.id, skill)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="skill-suggestions">
              {cat.suggestions
                .filter((s) => !catSkills.some((existing) => existing.toLowerCase() === s.toLowerCase()))
                .map((s) => (
                  <button type="button" key={s} onClick={() => addSkill(cat.id, s)}>
                    + {s}
                  </button>
                ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StepProjects({ resume, patchResume }) {
  const items = resume.projects;
  const addEntry = () =>
    patchResume((curr) => ({
      ...curr,
      projects: [
        ...curr.projects,
        { name: '', technologies: '', description: '', projectUrl: '', githubUrl: '', contributions: '' },
      ],
    }));

  const updateEntry = (index, field, value) =>
    patchResume((curr) => ({
      ...curr,
      projects: curr.projects.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    }));

  const removeEntry = (index) =>
    patchResume((curr) => ({
      ...curr,
      projects: curr.projects.filter((_, i) => i !== index),
    }));

  return (
    <div className="array-editor">
      {items.length === 0 && (
        <div className="wizard-empty-hint">Highlight key academic, personal, or production projects.</div>
      )}
      {items.map((item, index) => (
        <div className="array-item" key={index}>
          <div className="array-item-head">
            <b>Project {index + 1}</b>
            <button type="button" aria-label={`Remove Project ${index + 1}`} onClick={() => removeEntry(index)}>
              <Trash2 size={14} /> Remove Project
            </button>
          </div>
          <div className="field-grid">
            <label className="form-field">
              Project Name *
              <input
                value={item.name || ''}
                onChange={(e) => updateEntry(index, 'name', e.target.value)}
                placeholder="Cloud Resume Builder"
              />
            </label>
            <label className="form-field">
              Technologies Used
              <input
                value={item.technologies || ''}
                onChange={(e) => updateEntry(index, 'technologies', e.target.value)}
                placeholder="React, Node.js, MongoDB"
              />
            </label>
            <label className="form-field">
              Project URL
              <input
                value={item.projectUrl || item.url || ''}
                onChange={(e) => updateEntry(index, 'projectUrl', e.target.value)}
                placeholder="https://app.example.com"
              />
            </label>
            <label className="form-field">
              GitHub URL
              <input
                value={item.githubUrl || ''}
                onChange={(e) => updateEntry(index, 'githubUrl', e.target.value)}
                placeholder="https://github.com/user/repo"
              />
            </label>
            <label className="form-field wide">
              Project Description
              <textarea
                rows="3"
                value={item.description || ''}
                onChange={(e) => updateEntry(index, 'description', e.target.value)}
                placeholder="What does the project solve and who uses it?"
              />
            </label>
            <label className="form-field wide">
              Key Contributions
              <textarea
                rows="2"
                value={item.contributions || ''}
                onChange={(e) => updateEntry(index, 'contributions', e.target.value)}
                placeholder="Architected REST API, authentication, and responsive UI."
              />
            </label>
          </div>
        </div>
      ))}
      <button type="button" className="add-entry" onClick={addEntry}>
        <Plus size={15} /> Add Project
      </button>
    </div>
  );
}

function StepCertifications({ resume, patchResume }) {
  const items = resume.certifications;
  const addEntry = () =>
    patchResume((curr) => ({
      ...curr,
      certifications: [
        ...curr.certifications,
        { name: '', organization: '', issueDate: '', credentialId: '', credentialUrl: '' },
      ],
    }));

  const updateEntry = (index, field, value) =>
    patchResume((curr) => ({
      ...curr,
      certifications: curr.certifications.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    }));

  const removeEntry = (index) =>
    patchResume((curr) => ({
      ...curr,
      certifications: curr.certifications.filter((_, i) => i !== index),
    }));

  return (
    <div className="array-editor">
      {items.length === 0 && (
        <div className="wizard-empty-hint">Add licenses, technical certifications, or skip this step if none.</div>
      )}
      {items.map((item, index) => (
        <div className="array-item" key={index}>
          <div className="array-item-head">
            <b>Certification {index + 1}</b>
            <button type="button" aria-label={`Remove Certification ${index + 1}`} onClick={() => removeEntry(index)}>
              <Trash2 size={14} /> Remove
            </button>
          </div>
          <div className="field-grid">
            <label className="form-field">
              Certification Name *
              <input
                value={item.name || ''}
                onChange={(e) => updateEntry(index, 'name', e.target.value)}
                placeholder="AWS Certified Developer"
              />
            </label>
            <label className="form-field">
              Issuing Organization *
              <input
                value={item.organization || ''}
                onChange={(e) => updateEntry(index, 'organization', e.target.value)}
                placeholder="Amazon Web Services"
              />
            </label>
            <label className="form-field">
              Issue Date
              <input
                value={item.issueDate || ''}
                onChange={(e) => updateEntry(index, 'issueDate', e.target.value)}
                placeholder="May 2025"
              />
            </label>
            <label className="form-field">
              Credential ID
              <input
                value={item.credentialId || ''}
                onChange={(e) => updateEntry(index, 'credentialId', e.target.value)}
                placeholder="ABC-123-XYZ"
              />
            </label>
            <label className="form-field wide">
              Credential URL
              <input
                value={item.credentialUrl || item.url || ''}
                onChange={(e) => updateEntry(index, 'credentialUrl', e.target.value)}
                placeholder="https://verify.example.com/cert/123"
              />
            </label>
          </div>
        </div>
      ))}
      <button type="button" className="add-entry" onClick={addEntry}>
        <Plus size={15} /> Add Certification
      </button>
    </div>
  );
}

function StepAdditionalInfo({ resume, purpose, patchResume }) {
  const [drafts, setDrafts] = useState({});
  const additional = resume.additionalInformation;
  const preferredKeys = purpose?.additionalKeys || ADDITIONAL_GROUPS.map((g) => g.key);
  const orderedGroups = [
    ...preferredKeys.map((k) => ADDITIONAL_GROUPS.find((g) => g.key === k)).filter(Boolean),
    ...ADDITIONAL_GROUPS.filter((g) => !preferredKeys.includes(g.key)),
  ];

  const addItem = (groupKey, rawValue) => {
    const clean = String(rawValue || '').trim();
    if (!clean) return;
    patchResume((curr) => {
      const list = curr.additionalInformation[groupKey] || [];
      if (list.includes(clean)) return curr;
      return {
        ...curr,
        additionalInformation: {
          ...curr.additionalInformation,
          [groupKey]: [...list, clean],
        },
      };
    });
    setDrafts((d) => ({ ...d, [groupKey]: '' }));
  };

  const removeItem = (groupKey, value) => {
    patchResume((curr) => ({
      ...curr,
      additionalInformation: {
        ...curr.additionalInformation,
        [groupKey]: (curr.additionalInformation[groupKey] || []).filter((item) => item !== value),
      },
    }));
  };

  return (
    <div className="skills-wizard-list">
      {orderedGroups.map((group) => {
        const items = additional[group.key] || [];
        const val = drafts[group.key] || '';
        return (
          <div className="array-item" key={group.key}>
            <div className="array-item-head">
              <b>{group.label}</b>
              <span className="field-hint">Optional</span>
            </div>
            <div className="skill-input-row">
              <input
                aria-label={group.label}
                value={val}
                placeholder={group.placeholder}
                onChange={(e) => setDrafts((d) => ({ ...d, [group.key]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addItem(group.key, val);
                  }
                }}
              />
              <button type="button" className="btn-outline compact" onClick={() => addItem(group.key, val)}>
                <Plus size={14} /> Add
              </button>
            </div>
            {items.length > 0 && (
              <div className="skill-chip-list">
                {items.map((item) => (
                  <span className="skill-chip" key={item}>
                    {item}
                    <button
                      type="button"
                      aria-label={`Remove ${item}`}
                      onClick={() => removeItem(group.key, item)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

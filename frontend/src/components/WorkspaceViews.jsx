import React, { memo, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Copy,
  Eye,
  FileText,
  LayoutTemplate,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import ResumePaper from './ResumePaper.jsx';
import { MiniResume, iconFor, sampleResume } from './sharedUi.jsx';
import {
  RESUME_PURPOSES,
  TEMPLATE_CATEGORIES,
  TEMPLATES,
  resolvePurpose,
} from '../utils/resumeModel.js';

const ResumeCard = memo(function ResumeCard({ resume, actionResume }) {
  const tplColor = TEMPLATES.find((t) => t.id === resume.templateId)?.color || '#7658f7';
  const tplLayout = TEMPLATES.findIndex((t) => t.id === resume.templateId);
  return (
    <article className="resume-card">
      <div className="resume-card-actions">
        <button title="Duplicate" onClick={() => actionResume('duplicate', resume)}>
          <Copy size={15} />
        </button>
        <button title="Delete" onClick={() => actionResume('delete', resume)}>
          <Trash2 size={15} />
        </button>
      </div>
      <button className="resume-thumb" onClick={() => actionResume('edit', resume)}>
        <MiniResume color={tplColor} layout={tplLayout} />
        <span>
          <Eye size={14} /> Preview
        </span>
      </button>
      <div className="resume-card-info">
        <div>
          <span className={`status-dot ${resume.status === 'completed' ? 'done' : ''}`} />
          {resume.status === 'completed' ? 'Ready to share' : 'In progress'}
        </div>
        <h3>{resume.title || 'Untitled resume'}</h3>
        <p>
          {resume.category || 'Custom'} <span>·</span> Updated{' '}
          {resume.updatedAt ? new Date(resume.updatedAt).toLocaleDateString() : 'just now'}
        </p>
        <button className="card-edit" onClick={() => actionResume('edit', resume)}>
          Continue editing <ArrowRight size={15} />
        </button>
      </div>
    </article>
  );
});

export const Dashboard = memo(function Dashboard({
  user,
  resumes,
  allResumes,
  resumesLoading = false,
  resumesError = '',
  onRetryResumes,
  showAll,
  search,
  setSearch,
  navigate,
  startNew,
  actionResume,
}) {
  const allCount = allResumes.length;
  const recent = useMemo(
    () => (search.trim() || showAll ? resumes : resumes.slice(0, 3)),
    [resumes, search, showAll]
  );
  const { complete, drafts } = useMemo(
    () => ({
      complete: allResumes.filter((r) => r.status === 'completed').length,
      drafts: allResumes.filter((r) => r.status === 'draft').length,
    }),
    [allResumes]
  );

  return (
    <div className="workspace">
      <header className="workspace-top">
        <div>
          <span className="breadcrumb">
            WORKSPACE <ChevronRight size={13} /> {showAll ? 'MY RESUMES' : 'OVERVIEW'}
          </span>
          <h1>Good to see you, {user.name?.split(' ')[0] || 'there'}.</h1>
          <p>Here’s a little snapshot of where your next move is taking shape.</p>
        </div>
        <div className="top-actions">
          <label className="searchbox">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your resumes"
            />
            <kbd>⌘ K</kbd>
          </label>
          <button
            type="button"
            className="btn-primary compact"
            onClick={() => startNew('student')}
          >
            <Plus size={15} /> Create Resume
          </button>
          <button className="icon-button" title="Help" onClick={() => navigate('help')}>
            <CircleHelp size={17} />
          </button>
          <button className="avatar" onClick={() => navigate('profile')}>
            {user.name?.[0]?.toUpperCase() || 'U'}
          </button>
        </div>
      </header>

      <div className="welcome-banner">
        <div className="welcome-content">
          <span className="eyebrow">YOUR NEXT CHAPTER, IN PROGRESS</span>
          <h2>
            Every great next step
            <br />
            starts with a story.
          </h2>
          <p>Let&apos;s make yours one to remember.</p>
          <button className="btn-light" onClick={() => startNew('student')}>
            Create a resume <ArrowRight size={16} />
          </button>
        </div>
        <div className="banner-art">
          <div className="banner-circle one" />
          <div className="banner-circle two" />
          <div className="floating-page">
            <div className="fp-head">
              <span />
              <i />
              <i />
            </div>
            <b />
            <b />
            <div className="fp-columns">
              <i />
              <i />
            </div>
            <b />
            <b />
          </div>
          <Sparkles className="banner-spark" size={24} />
        </div>
      </div>

      <div className="stat-row">
        {[
          [resumesLoading ? '—' : allCount, 'Total resumes', 'FileText'],
          [resumesLoading ? '—' : drafts, 'In progress', 'PanelLeft'],
          [resumesLoading ? '—' : complete, 'Ready to share', 'Check'],
        ].map(([n, l, I]) => {
          const Icon = iconFor(I);
          return (
            <div className="stat-card" key={l}>
              <div className="stat-icon">
                <Icon size={17} />
              </div>
              <div>
                <b>{n}</b>
                <span>{l}</span>
              </div>
              <ArrowUpRight size={15} className="stat-trend" />
            </div>
          );
        })}
      </div>

      <div className="content-heading">
        <div>
          <span className="eyebrow">
            {showAll ? 'ALL SAVED DRAFTS & RESUMES' : 'PICK UP WHERE YOU LEFT OFF'}
          </span>
          <h2>
            Your resumes <span>{resumesLoading ? '…' : resumes.length}</span>
          </h2>
        </div>
        <button className="btn-outline compact" onClick={() => startNew('student')}>
          New resume <Plus size={15} />
        </button>
      </div>

      {resumesLoading && recent.length === 0 ? (
        <div className="resume-grid" aria-busy="true" aria-label="Loading your resumes">
          {[0, 1, 2].map((idx) => (
            <div className="resume-card resume-skeleton" key={idx}>
              <div className="skeleton-thumb" />
              <div className="resume-card-info">
                <div className="skeleton-line short" />
                <div className="skeleton-line title" />
                <div className="skeleton-line medium" />
              </div>
            </div>
          ))}
        </div>
      ) : resumesError && recent.length === 0 ? (
        <div className="empty-state" role="alert">
          <div className="empty-art">
            <FileText size={25} />
          </div>
          <span className="eyebrow">COULD NOT LOAD RESUMES</span>
          <h3>Something interrupted loading your resumes.</h3>
          <p>{resumesError}</p>
          <button type="button" className="btn-primary" onClick={() => onRetryResumes?.()}>
            Retry <ArrowRight size={16} />
          </button>
        </div>
      ) : recent.length ? (
        <div className="resume-grid">
          {recent.map((r) => (
            <ResumeCard key={r._id} resume={r} actionResume={actionResume} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-art">
            <FileText size={25} />
            <Sparkles size={15} />
          </div>
          <span className="eyebrow">A BLANK PAGE, FULL OF POSSIBILITY</span>
          <h3>{search.trim() ? 'No matching resumes.' : 'Your next resume starts here.'}</h3>
          <p>
            {search.trim()
              ? 'Try a different search term or create a new resume.'
              : 'Create your first resume and give your experience a thoughtful introduction.'}
          </p>
          <button className="btn-primary" onClick={() => startNew('student')}>
            Create your first resume <ArrowRight size={16} />
          </button>
        </div>
      )}

      <div className="dashboard-bottom">
        <div className="tip-card">
          <div className="tip-icon">
            <Sparkles size={16} />
          </div>
          <div>
            <span className="eyebrow">A SMALL TIP</span>
            <b>Lead with what changed because of you.</b>
            <p>Numbers, outcomes, and a little context can make a great story even stronger.</p>
          </div>
          <button onClick={() => navigate('assistant')}>
            <ArrowRight size={17} />
          </button>
        </div>
        <button className="quick-link" onClick={() => navigate('templates')}>
          <div className="quick-icon">
            <LayoutTemplate size={18} />
          </div>
          <span>
            <b>Explore your templates</b>
            <small>Find a layout made for you</small>
          </span>
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
});

export const Categories = memo(function Categories({
  selectedPurpose,
  onSelectPurpose,
  onNext,
  navigate,
}) {
  const active = resolvePurpose(selectedPurpose);
  return (
    <div className="workspace">
      <div className="page-heading">
        <button type="button" className="back-link" onClick={() => navigate('dashboard')}>
          <ChevronLeft size={15} /> Back to workspace
        </button>
        <span className="eyebrow">STEP 1 OF SETUP · RESUME PURPOSE</span>
        <h1>What type of resume do you want to create?</h1>
        <p>Select one purpose below. We’ll recommend templates and customize sections for your goal.</p>
      </div>
      <div className="purpose-grid">
        {RESUME_PURPOSES.map((p, i) => {
          const Icon = iconFor(p.icon);
          const isSelected = active.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={isSelected}
              className={`category-card purpose-card ${isSelected ? 'selected' : ''}`}
              onClick={() => {
                onSelectPurpose(p.id);
                onNext();
              }}
            >
              <div className="purpose-card-top">
                <div className={`category-icon tint-${i % 6}`}>
                  <Icon size={19} />
                </div>
                {isSelected && (
                  <span className="purpose-selected-badge">
                    <Check size={12} /> Selected
                  </span>
                )}
              </div>
              <b>{p.title}</b>
              <span>{p.description}</span>
              <div className="category-card-foot">
                <small>{isSelected ? 'SELECTED PURPOSE' : 'CLICK TO SELECT'}</small>
                <ArrowUpRight size={16} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
});

export const TemplateGallery = memo(function TemplateGallery({
  isCreatingFlow,
  selectedPurpose,
  selectedTemplateId,
  onSelectTemplate,
  onBackToPurpose,
  onConfirm,
}) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const purpose = resolvePurpose(selectedPurpose);
  const activeTemplate = TEMPLATES.find((t) => t.id === selectedTemplateId) || TEMPLATES[0];
  const visibleTemplates = useMemo(
    () => TEMPLATES.filter((t) => activeCategory === 'All' || t.category === activeCategory),
    [activeCategory]
  );
  const previewSample = useMemo(
    () => ({ ...sampleResume(), resumePurpose: purpose.id, category: purpose.title }),
    [purpose.id, purpose.title]
  );

  return (
    <div className="workspace">
      <div className="page-heading">
        {isCreatingFlow && (
          <button type="button" className="back-link" onClick={onBackToPurpose}>
            <ChevronLeft size={15} /> Change resume purpose
          </button>
        )}
        <span className="eyebrow">
          {isCreatingFlow
            ? `STEP 2 OF SETUP · ${purpose.title.toUpperCase()}`
            : 'A LAYOUT FOR YOUR NEXT CHAPTER'}
        </span>
        <h1>
          {isCreatingFlow
            ? `Choose a template for your ${purpose.title}`
            : 'Templates that let your work speak.'}
        </h1>
        <p>
          Every template has a distinct layout and visual hierarchy. Your resume details stay
          intact whenever you switch.
        </p>
      </div>

      <div className="template-filter-bar" role="tablist" aria-label="Template categories">
        {TEMPLATE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={activeCategory === cat}
            className={`template-filter-pill ${activeCategory === cat ? 'active' : ''}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="template-gallery">
        {visibleTemplates.map((t) => {
          const isSelected = activeTemplate.id === t.id;
          const recommended = t.suitableFor?.includes(purpose.id);
          return (
            <article className={`gallery-card ${isSelected ? 'selected' : ''}`} key={t.id}>
              <div className="gallery-preview">
                <ResumePaper resume={previewSample} template={t.id} />
                <span className="gallery-tag">{t.category}</span>
                {recommended && (
                  <span className="gallery-rec-tag">
                    Recommended for {purpose.title.replace(/\s+Resume$/, '')}
                  </span>
                )}
                {isSelected && (
                  <span className="gallery-selected-badge">
                    <Check size={12} /> Selected
                  </span>
                )}
              </div>
              <div className="gallery-info">
                <div>
                  <h3>{t.name}</h3>
                  <p>{t.desc}</p>
                </div>
                <div className="gallery-card-btns">
                  <button
                    type="button"
                    className="btn-outline compact"
                    onClick={() => setPreviewTemplate(t)}
                  >
                    <Eye size={14} /> Preview
                  </button>
                  <button
                    type="button"
                    className={isSelected ? 'btn-primary compact' : 'btn-outline compact'}
                    aria-pressed={isSelected}
                    onClick={() => {
                      onSelectTemplate(t);
                      onConfirm(t);
                    }}
                  >
                    {isSelected ? 'Selected' : 'Select Template'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {previewTemplate && (
        <div
          className="template-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewTemplate.name}`}
          onClick={() => setPreviewTemplate(null)}
        >
          <div className="template-modal" onClick={(e) => e.stopPropagation()}>
            <div className="template-modal-head">
              <div>
                <b>{previewTemplate.name}</b>
                <small>
                  {previewTemplate.category} · {previewTemplate.desc}
                </small>
              </div>
              <div className="template-modal-actions">
                <button
                  type="button"
                  className="btn-primary compact"
                  onClick={() => {
                    onSelectTemplate(previewTemplate);
                    setPreviewTemplate(null);
                    onConfirm(previewTemplate);
                  }}
                >
                  Select Template
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Close preview"
                  onClick={() => setPreviewTemplate(null)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="template-modal-body">
              <ResumePaper resume={previewSample} template={previewTemplate.id} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export function Assistant({ toast, resumes = [] }) {
  const [action, setAction] = useState('Improve');
  const [text, setText] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [resumeList, setResumeList] = useState(resumes);
  const [selected, setSelected] = useState(resumes[0]?._id || '');
  const [analysis, setAnalysis] = useState(null);
  const [job, setJob] = useState('');

  useEffect(() => {
    if (resumes.length > 0) {
      setResumeList(resumes);
      if (!selected) setSelected(resumes[0]._id);
    }
  }, [resumes, selected]);

  const run = async () => {
    if (!text.trim()) {
      toast('Add a little text first so we have something to work with.', true);
      return;
    }
    setLoading(true);
    try {
      const r = await api.improve({ action, text });
      setResult(r.text);
      toast('Your suggestion is ready. Review it before using it.');
    } catch (e) {
      toast(e.message, true);
    } finally {
      setLoading(false);
    }
  };

  const loadATS = async () => {
    if (resumes.length > 0) {
      setResumeList(resumes);
      if (!selected) setSelected(resumes[0]._id);
      return;
    }
    setLoading(true);
    try {
      const list = await api.resumes();
      setResumeList(list || []);
      if (!selected && list?.length) setSelected(list[0]._id);
      if (!list?.length) toast('Create a resume first, then you can review it here.', true);
    } catch (e) {
      toast(e.message, true);
    } finally {
      setLoading(false);
    }
  };

  const analyze = async () => {
    const current = resumeList.find((r) => r._id === selected);
    if (!current) {
      toast('Choose a resume to review.', true);
      return;
    }
    setLoading(true);
    try {
      setAnalysis(await api.analyze({ resume: current, jobDescription: job }));
    } catch (e) {
      toast(e.message, true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="workspace">
      <div className="page-heading">
        <span className="eyebrow">YOUR THOUGHTFUL WRITING PARTNER</span>
        <h1>
          Say it with
          <br />a little more clarity.
        </h1>
        <p>Keep your experience yours. Get a clearer first draft, then make it sound like you.</p>
      </div>
      <div className="assistant-layout">
        <div className="assistant-box">
          <div className="assistant-label">
            <div className="ai-orb">
              <Sparkles size={18} />
            </div>
            <div>
              <b>Writing assistant</b>
              <small>Your experience stays yours</small>
            </div>
            <span className="secure-label">
              <ShieldCheck size={14} /> PRIVATE
            </span>
          </div>
          <div className="ai-action-row">
            {['Improve', 'Rewrite', 'Shorten', 'Expand', 'Professionalize'].map((x) => (
              <button className={action === x ? 'picked' : ''} onClick={() => setAction(x)} key={x}>
                {x}
              </button>
            ))}
          </div>
          <label className="form-field">
            What would you like help with?
            <textarea
              rows="8"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste a summary, experience bullet, or project description. AI suggestions use only the information you provide."
            />
          </label>
          <div className="assistant-footer">
            <span>
              <ShieldCheck size={14} /> Always review AI suggestions for accuracy.
            </span>
            <button className="btn-primary" onClick={run} disabled={loading}>
              <Sparkles size={15} />
              {loading ? 'Working…' : `${action} writing`} <ArrowRight size={15} />
            </button>
          </div>
          {result && (
            <div className="ai-result">
              <span className="eyebrow">SUGGESTION · REVIEW BEFORE USING</span>
              <p>{result}</p>
              <button
                className="btn-outline compact"
                onClick={() => {
                  navigator.clipboard?.writeText(result);
                  toast('Suggestion copied.');
                }}
              >
                Copy suggestion <Copy size={14} />
              </button>
            </div>
          )}
        </div>
        <aside className="assistant-aside">
          <div className="ats-card">
            <div className="ats-icon">
              <BarChart3 size={18} />
            </div>
            <span className="eyebrow">ATS CHECKER</span>
            <h3>A clearer resume starts with a quick review.</h3>
            <p>
              Check completeness, contact details, and readability. Suggestions are a guide, not a
              hiring guarantee.
            </p>
            {resumeList.length === 0 ? (
              <button className="btn-outline compact" onClick={loadATS} disabled={loading}>
                Choose a resume <ArrowRight size={14} />
              </button>
            ) : (
              <>
                <select
                  className="ats-select"
                  aria-label="Resume to analyze"
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {resumeList.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.title || 'Untitled resume'}
                    </option>
                  ))}
                </select>
                <textarea
                  className="ats-job"
                  value={job}
                  onChange={(e) => setJob(e.target.value)}
                  rows="3"
                  placeholder="Optional: paste a job description"
                />
                <button className="btn-outline compact" onClick={analyze} disabled={loading}>
                  Analyze resume <ArrowRight size={14} />
                </button>
              </>
            )}
            {analysis && (
              <div className="ats-result">
                <b>Review score: {analysis.score ?? '—'} / 100</b>
                {analysis.feedback?.map((f, i) => (
                  <p key={i}>
                    <strong>{f.section}:</strong> {f.message}
                  </p>
                ))}
                {analysis.suggestions?.map((s, i) => (
                  <p key={`s${i}`}>• {s}</p>
                ))}
              </div>
            )}
          </div>
          <div className="assistant-note">
            <Sparkles size={16} />
            <p>
              <b>Stay true to your story.</b>
              <br />
              AI suggestions are a starting point. Keep only what reflects your real experience.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function Profile({ user, name, setName, toast, refresh }) {
  return (
    <div className="workspace">
      <div className="page-heading">
        <span className="eyebrow">YOUR ACCOUNT</span>
        <h1>A little about you.</h1>
        <p>Your profile details are private and only used to support your resume workspace.</p>
      </div>
      <div className="settings-card">
        <div className="profile-large">{user.name?.[0]?.toUpperCase() || 'U'}</div>
        <div className="field-grid">
          <label className="form-field">
            Full name
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="form-field">
            Email address
            <input value={user.email} disabled />
            <span className="field-hint">Email address is verified and cannot be changed here.</span>
          </label>
          <label className="form-field">
            Member since
            <input value={user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'} disabled />
          </label>
        </div>
        <button
          className="btn-primary"
          onClick={async () => {
            try {
              await api.profile({ name });
              await refresh();
              toast('Profile updated.');
            } catch (e) {
              toast(e.message, true);
            }
          }}
        >
          Save profile <Check size={15} />
        </button>
      </div>
    </div>
  );
}

export function SettingsPage({ toast, logout, busy }) {
  return (
    <div className="workspace">
      <div className="page-heading">
        <span className="eyebrow">YOUR PREFERENCES</span>
        <h1>Settings, made simple.</h1>
        <p>Manage your workspace and account security.</p>
      </div>
      <div className="settings-card settings-list">
        <div className="settings-row">
          <div className="settings-row-icon">
            <ShieldCheck />
          </div>
          <span>
            <b>Account security</b>
            <small>Your sessions are protected by secure sign-in.</small>
          </span>
          <button
            type="button"
            onClick={() =>
              toast('Your account is protected by bcrypt passwords and HTTP-only session cookies.')
            }
          >
            Manage <ArrowRight size={14} />
          </button>
        </div>
        <div className="settings-row">
          <div className="settings-row-icon">
            <LogOut />
          </div>
          <span>
            <b>Sign out</b>
            <small>End your current session on this device.</small>
          </span>
          <button type="button" disabled={busy} onClick={logout}>
            Log out <ArrowRight size={14} />
          </button>
        </div>
        <div className="settings-row">
          <div className="settings-row-icon">
            <Trash2 />
          </div>
          <span>
            <b>Delete account</b>
            <small>Request permanent account and data deletion.</small>
          </span>
          <button
            type="button"
            className="danger-link"
            onClick={() => toast('Contact support to request account deletion.')}
          >
            Contact support <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="workspace">
      <div className="page-heading">
        <span className="eyebrow">HERE WHEN YOU NEED US</span>
        <h1>A hand with your next step.</h1>
        <p>Find a few helpful answers as you build your resume.</p>
      </div>
      <div className="help-grid">
        {[
          ['Getting started', 'Choose a career path, then add your details one step at a time.', 'Sparkles'],
          ['Templates', 'Switch templates from the editor. Your content stays in place.', 'LayoutTemplate'],
          ['PDF download', 'Choose Download PDF in the editor, then save from your browser’s print dialog.', 'Download'],
          ['AI suggestions', 'Suggestions use only the content you submit. Review them for accuracy.', 'ShieldCheck'],
        ].map(([a, b, I]) => {
          const Icon = iconFor(I);
          return (
            <article key={a}>
              <Icon size={19} />
              <h3>{a}</h3>
              <p>{b}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}

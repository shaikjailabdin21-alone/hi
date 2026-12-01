import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, ArrowRight, Eye, Sparkles } from 'lucide-react';
import { Navbar } from '../../components/navigation/Navbar.jsx';
import { Footer } from '../../components/navigation/Footer.jsx';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { DashboardSkeleton } from '../../components/ui/Skeleton.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { RESUME_TEMPLATES } from '../../constants/templates.js';
import { ResumeRenderer, SAMPLE_TEMPLATE_RESUME } from '../../components/templates/ResumeRenderer.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function TemplatesPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [selectedFilter, setSelectedFilter] = useState('All');
  const [previewTemplate, setPreviewTemplate] = useState(() => {
    const id = searchParams.get('highlight');
    return id ? RESUME_TEMPLATES.find((t) => t.id === id) || null : null;
  });

  const filters = ['All', 'Two-Column', 'Single-Column', 'Tech & Academic', 'ATS-Focused'];

  const filtered = useMemo(() => {
    if (selectedFilter === 'All') return RESUME_TEMPLATES;
    if (selectedFilter === 'Two-Column')
      return RESUME_TEMPLATES.filter((t) => ['modern-professional', 'creative'].includes(t.id));
    if (selectedFilter === 'Single-Column')
      return RESUME_TEMPLATES.filter((t) => ['minimal', 'corporate', 'executive', 'student', 'fresher'].includes(t.id));
    if (selectedFilter === 'Tech & Academic')
      return RESUME_TEMPLATES.filter((t) => ['technical', 'academic'].includes(t.id));
    if (selectedFilter === 'ATS-Focused')
      return RESUME_TEMPLATES.filter((t) => ['ats-friendly', 'minimal', 'corporate', 'fresher'].includes(t.id));
    return RESUME_TEMPLATES;
  }, [selectedFilter]);

  function handleSelectTemplate(tpl) {
    const resumeId = searchParams.get('resumeId');
    if (!isAuthenticated) {
      navigate('/signup');
      return;
    }
    if (resumeId) {
      navigate(`/resume-editor/${resumeId}?template=${tpl.id}`);
    } else {
      navigate(`/resume-editor/new?template=${tpl.id}`);
    }
  }

  const content = (
    <div className="space-y-8">
      <div className="glass-panel rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-[#7548F5]/30">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#7548F5]/20 text-[#20D9F2] text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            10 Live Rendering Templates
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Professional Resume Template Gallery
          </h1>
          <p className="text-sm text-slate-300">
            Every template renders live with real typography, section hierarchies, and A4 PDF
            formatting. Switch templates anytime without losing your entered content.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setSelectedFilter(f)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedFilter === f
                  ? 'bg-[#7548F5] text-white'
                  : 'bg-[#0D1426] text-slate-300 border border-slate-800 hover:border-slate-600'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filtered.map((tpl) => (
          <article
            key={tpl.id}
            className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#20D9F2]/50 transition-all"
          >
            <div className="space-y-4">
              {/* Live Scaled Miniature Component Render */}
              <div className="relative h-64 overflow-hidden rounded-xl bg-slate-900 border border-slate-700/70 flex justify-center pt-2">
                <div className="pointer-events-none select-none">
                  <ResumeRenderer
                    resume={SAMPLE_TEMPLATE_RESUME}
                    templateId={tpl.id}
                    zoom={0.34}
                    allowSampleWhenEmpty
                  />
                </div>
                <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-[#080D1B]/90 border border-slate-700 text-[10px] font-semibold text-[#20D9F2]">
                  {tpl.layoutBadge}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-white">{tpl.name}</h2>
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/30"
                    style={{ backgroundColor: tpl.accentColor }}
                  />
                </div>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {tpl.layoutDescription}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Best Suited For
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {tpl.careerSuitability.map((role) => (
                    <span
                      key={role}
                      className="px-2 py-0.5 rounded-md bg-[#0D1426] border border-slate-800 text-[11px] text-slate-300"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-800/80">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPreviewTemplate(tpl)}
              >
                <Eye className="h-3.5 w-3.5" />
                Live Preview
              </Button>
              <Button
                size="sm"
                className="flex-1"
                onClick={() => handleSelectTemplate(tpl)}
              >
                <Check className="h-3.5 w-3.5" />
                Select Template
              </Button>
            </div>
          </article>
        ))}
      </div>

      <Modal
        isOpen={Boolean(previewTemplate)}
        onClose={() => setPreviewTemplate(null)}
        title={previewTemplate ? `${previewTemplate.name} Template` : ''}
        subtitle={previewTemplate?.layoutDescription}
        maxWidth="max-w-4xl"
      >
        {previewTemplate && (
          <div className="space-y-5">
            <div className="flex justify-center overflow-x-auto bg-[#080D1B] p-4 rounded-xl border border-slate-800">
              <ResumeRenderer
                resume={SAMPLE_TEMPLATE_RESUME}
                templateId={previewTemplate.id}
                zoom={0.62}
                allowSampleWhenEmpty
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setPreviewTemplate(null)}>
                Close
              </Button>
              <Button onClick={() => handleSelectTemplate(previewTemplate)}>
                Use {previewTemplate.name}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#080D1B] p-6 sm:p-10 max-w-7xl mx-auto">
        <DashboardSkeleton />
      </div>
    );
  }

  if (isAuthenticated) {
    return <DashboardLayout pageTitle="Template Library">{content}</DashboardLayout>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {content}
      </main>
      <Footer />
    </div>
  );
}

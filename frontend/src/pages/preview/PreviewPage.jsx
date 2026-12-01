import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Edit3,
  Printer,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { DashboardSkeleton } from '../../components/ui/Skeleton.jsx';
import { ResumeRenderer } from '../../components/templates/ResumeRenderer.jsx';
import { resumeApi } from '../../api/resumeApi.js';
import { RESUME_TEMPLATES } from '../../constants/templates.js';
import { generateResumePdf } from '../../utils/pdfExporter.js';
import { useToast } from '../../context/ToastContext.jsx';

export function PreviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(0.76);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await resumeApi.getById(id);
        if (active) setResume(data.resume);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load resume preview');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleTemplateSwitch(nextTemplateId) {
    if (!resume) return;
    setResume((prev) => ({ ...prev, templateId: nextTemplateId }));
    try {
      await resumeApi.update(resume._id, { templateId: nextTemplateId });
      toast.success('Template switched and saved');
    } catch (err) {
      toast.error(err.message || 'Unable to persist template switch');
    }
  }

  return (
    <DashboardLayout pageTitle={resume ? `Preview: ${resume.title}` : 'Resume Preview'}>
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className="glass-panel rounded-2xl p-8 text-center space-y-4">
          <p className="text-rose-300">{error}</p>
          <Button onClick={() => navigate('/dashboard/resumes')}>Back to My Resumes</Button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Action Toolbar */}
          <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/dashboard/resumes')}
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button
                size="sm"
                onClick={() => navigate(`/resume-editor/${resume._id}`)}
              >
                <Edit3 className="h-4 w-4" />
                Edit Resume
              </Button>
              <select
                value={resume.templateId}
                onChange={(e) => handleTemplateSwitch(e.target.value)}
                aria-label="Switch resume template"
                className="rounded-xl bg-[#0D1426] border border-slate-700/80 px-3 py-1.5 text-xs text-white"
              >
                {RESUME_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    Template: {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl bg-[#0D1426] border border-slate-800 px-2 py-1 text-xs">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                  className="p-1 text-slate-300 hover:text-white"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="px-1.5 font-mono text-slate-200">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
                  className="p-1 text-slate-300 hover:text-white"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="inline-flex items-center gap-1 rounded-xl bg-[#0D1426] border border-slate-800 px-2 py-1 text-xs">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1 text-slate-300 disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-1 text-slate-300">
                  Page {currentPage} / {pageCount}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= pageCount}
                  onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                  className="p-1 text-slate-300 disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <Button variant="secondary" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print
              </Button>
              <Button
                variant="cyan"
                size="sm"
                onClick={() => {
                  generateResumePdf(resume);
                  toast.success('Multi-page A4 PDF downloaded');
                }}
              >
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
            </div>
          </div>

          {/* Paper Canvas */}
          <div className="glass-panel rounded-2xl p-4 sm:p-8 overflow-x-auto flex justify-center">
            <ResumeRenderer
              resume={resume}
              templateId={resume.templateId}
              zoom={zoom}
              currentPage={currentPage}
              onPageCountChange={setPageCount}
            />
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

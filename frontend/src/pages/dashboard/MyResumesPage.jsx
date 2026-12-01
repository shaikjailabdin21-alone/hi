import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Edit3,
  Eye,
  Copy,
  Download,
  Trash2,
  FilePlus2,
  Filter,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { DashboardSkeleton } from '../../components/ui/Skeleton.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { resumeApi } from '../../api/resumeApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { CAREER_CATEGORIES, getCategoryById } from '../../constants/careerCategories.js';
import { getTemplateMeta } from '../../constants/templates.js';
import { generateResumePdf } from '../../utils/pdfExporter.js';

export function MyResumesPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState('');

  const fetchResumes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await resumeApi.list({
        search: search.trim() || undefined,
        category: category || undefined,
        status: status || undefined,
      });
      setResumes(result.resumes || []);
    } catch (err) {
      setError(err.message || 'Unable to fetch resumes');
    } finally {
      setLoading(false);
    }
  }, [search, category, status]);

  useEffect(() => {
    const timer = setTimeout(fetchResumes, 200);
    return () => clearTimeout(timer);
  }, [fetchResumes]);

  async function handleDuplicate(resume) {
    setBusyId(resume._id);
    try {
      await resumeApi.duplicate(resume._id);
      toast.success(`Duplicated "${resume.title}"`);
      await fetchResumes();
    } catch (err) {
      toast.error(err.message || 'Failed to duplicate resume');
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    try {
      await resumeApi.remove(deleteTarget._id);
      toast.success('Resume deleted');
      setDeleteTarget(null);
      await fetchResumes();
    } catch (err) {
      toast.error(err.message || 'Failed to delete resume');
    } finally {
      setBusyId('');
    }
  }

  return (
    <DashboardLayout
      pageTitle="My Resumes"
      searchQuery={search}
      onSearchChange={setSearch}
    >
      <div className="space-y-6">
        {/* Toolbar */}
        <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Filter className="h-4 w-4 text-[#20D9F2]" />
              Filter:
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by career category"
              className="rounded-xl bg-[#0D1426] border border-slate-700/80 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-[#20D9F2]"
            >
              <option value="">All Categories</option>
              {CAREER_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter by status"
              className="rounded-xl bg-[#0D1426] border border-slate-700/80 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-[#20D9F2]"
            >
              <option value="">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="completed">Completed</option>
            </select>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or role..."
              className="sm:hidden w-full rounded-xl bg-[#0D1426] border border-slate-700/80 px-3 py-2 text-xs text-slate-100"
            />
          </div>

          <Button onClick={() => navigate('/onboarding')}>
            <FilePlus2 className="h-4 w-4" />
            Create Resume
          </Button>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : error ? (
          <div className="glass-panel rounded-2xl p-8 text-center space-y-4">
            <p className="text-rose-300">{error}</p>
            <Button onClick={fetchResumes}>Retry</Button>
          </div>
        ) : resumes.length === 0 ? (
          <EmptyState
            title={
              search || category || status
                ? 'No matching resumes found'
                : 'Your resume library is empty'
            }
            description={
              search || category || status
                ? 'Try clearing your search or status filter.'
                : 'Select a career category and build your first resume with live preview and PDF export.'
            }
            actionLabel={search || category || status ? 'Clear Filters' : 'Create New Resume'}
            onAction={() => {
              if (search || category || status) {
                setSearch('');
                setCategory('');
                setStatus('');
              } else {
                navigate('/onboarding');
              }
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {resumes.map((resume) => {
              const cat = getCategoryById(resume.category);
              const tpl = getTemplateMeta(resume.templateId);

              return (
                <article
                  key={resume._id}
                  className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#20D9F2]/45 transition-all"
                >
                  <div className="space-y-3">
                    {/* Miniature Template Card */}
                    <div className="rounded-xl bg-white p-3.5 border border-slate-200 text-slate-900">
                      <div className="flex items-center justify-between gap-2 border-b pb-2 mb-2" style={{ borderColor: tpl.accentColor }}>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">
                            {resume.personalInformation?.fullName || resume.title}
                          </p>
                          <p className="text-[10px] font-semibold truncate" style={{ color: tpl.accentColor }}>
                            {resume.personalInformation?.professionalTitle || cat.title}
                          </p>
                        </div>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold shrink-0">
                          {tpl.name}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-600 line-clamp-2 min-h-[28px]">
                        {resume.summary?.description ||
                          resume.summary?.careerObjective ||
                          `${resume.experience?.length || 0} experience · ${resume.education?.length || 0} education · ${resume.skills?.length || 0} skills`}
                      </p>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-white line-clamp-1">
                          {resume.title}
                        </h3>
                        <p className="text-xs text-[#20D9F2]">{cat.title}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize shrink-0 ${
                          resume.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {resume.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Modified {new Date(resume.updatedAt).toLocaleDateString()}</span>
                      {typeof resume.atsScore === 'number' && (
                        <span className="text-emerald-300 font-semibold">
                          ATS {resume.atsScore}/100
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-800/80">
                    <Button
                      size="sm"
                      onClick={() => navigate(`/resume-editor/${resume._id}`)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate(`/preview/${resume._id}`)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === resume._id}
                      onClick={() => handleDuplicate(resume)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate
                    </Button>
                    <Button
                      size="sm"
                      variant="cyan"
                      onClick={() => {
                        generateResumePdf(resume);
                        toast.success('A4 PDF downloaded');
                      }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      PDF
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      className="col-span-2"
                      onClick={() => setDeleteTarget(resume)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Resume
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Resume Deletion"
        subtitle="Permanent removal from MongoDB"
      >
        <p className="text-sm text-slate-300">
          Delete <strong className="text-white">{deleteTarget?.title}</strong>? You cannot
          recover a deleted resume.
        </p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={busyId === deleteTarget?._id}
            onClick={handleDelete}
          >
            Delete Permanently
          </Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}

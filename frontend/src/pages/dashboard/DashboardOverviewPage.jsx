import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  FileCheck2,
  FilePenLine,
  Clock,
  FilePlus2,
  Edit3,
  Eye,
  Copy,
  Download,
  Trash2,
  Activity,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { DashboardSkeleton } from '../../components/ui/Skeleton.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { resumeApi } from '../../api/resumeApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getCategoryById } from '../../constants/careerCategories.js';
import { generateResumePdf } from '../../utils/pdfExporter.js';

export function DashboardOverviewPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState({
    resumes: [],
    stats: { totalResumes: 0, draftResumes: 0, completedResumes: 0, recentlyEditedCount: 0 },
    recentActivity: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await resumeApi.list();
      setData(result);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard resumes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleDuplicate(resume) {
    setBusyId(resume._id);
    try {
      await resumeApi.duplicate(resume._id);
      toast.success(`Duplicated "${resume.title}"`);
      await loadDashboard();
    } catch (err) {
      toast.error(err.message || 'Unable to duplicate resume');
    } finally {
      setBusyId('');
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    try {
      await resumeApi.remove(deleteTarget._id);
      toast.success('Resume deleted permanently');
      setDeleteTarget(null);
      await loadDashboard();
    } catch (err) {
      toast.error(err.message || 'Unable to delete resume');
    } finally {
      setBusyId('');
    }
  }

  const statCards = [
    {
      label: 'Total Resumes',
      value: data.stats.totalResumes,
      icon: FileText,
      accent: 'text-[#20D9F2]',
    },
    {
      label: 'Recently Edited',
      value: data.stats.recentlyEditedCount,
      icon: Clock,
      accent: 'text-[#7548F5]',
    },
    {
      label: 'Draft Resumes',
      value: data.stats.draftResumes,
      icon: FilePenLine,
      accent: 'text-amber-400',
    },
    {
      label: 'Completed Resumes',
      value: data.stats.completedResumes,
      icon: FileCheck2,
      accent: 'text-emerald-400',
    },
  ];

  return (
    <DashboardLayout
      pageTitle="Dashboard Overview"
      notifications={data.recentActivity}
    >
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className="glass-panel rounded-2xl p-8 text-center space-y-4">
          <p className="text-rose-300 font-medium">{error}</p>
          <Button onClick={loadDashboard}>Retry Loading Resumes</Button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Welcome Banner */}
          <div className="glass-panel rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-[#7548F5]/30">
            <div>
              <h2 className="text-2xl font-extrabold text-white">
                Hello, {user?.name}!
              </h2>
              <p className="text-sm text-slate-300 mt-1 max-w-xl">
                Create, organize, polish with AI, and export ATS-friendly resumes stored directly
                in your Fullness Labs account.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => navigate('/templates')}>
                Browse Templates
              </Button>
              <Button onClick={() => navigate('/onboarding')}>
                <FilePlus2 className="h-4 w-4" />
                Create New Resume
              </Button>
            </div>
          </div>

          {/* Stat Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="glass-panel rounded-2xl p-5 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {card.label}
                    </p>
                    <p className="text-3xl font-extrabold text-white mt-2">{card.value}</p>
                  </div>
                  <div className="h-11 w-11 rounded-xl bg-[#0D1426] border border-slate-800 flex items-center justify-center">
                    <Icon className={`h-5 w-5 ${card.accent}`} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recent Resumes + Activity */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">Recently Edited Resumes</h3>
                {data.resumes.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/dashboard/resumes')}
                  >
                    View All ({data.resumes.length})
                  </Button>
                )}
              </div>

              {data.resumes.length === 0 ? (
                <EmptyState
                  title="No resumes saved yet"
                  description="Pick one of our 21 career tracks to launch the guided resume editor with live A4 preview."
                  actionLabel="Create Your First Resume"
                  onAction={() => navigate('/onboarding')}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.resumes.slice(0, 4).map((resume) => {
                    const cat = getCategoryById(resume.category);
                    return (
                      <div
                        key={resume._id}
                        className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#7548F5]/50 transition-all"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-base font-bold text-white line-clamp-1">
                              {resume.title}
                            </h4>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                                resume.status === 'completed'
                                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                              }`}
                            >
                              {resume.status}
                            </span>
                          </div>
                          <p className="text-xs text-[#20D9F2] font-medium">{cat.title}</p>
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span className="capitalize">
                              Template: {resume.templateId.replace(/-/g, ' ')}
                            </span>
                            <span>
                              Updated {new Date(resume.updatedAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-800/80">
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
                            variant="ghost"
                            disabled={busyId === resume._id}
                            onClick={() => handleDuplicate(resume)}
                            aria-label="Duplicate resume"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              generateResumePdf(resume);
                              toast.success('PDF downloaded');
                            }}
                            aria-label="Download PDF"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-rose-400 hover:text-rose-300"
                            onClick={() => setDeleteTarget(resume)}
                            aria-label="Delete resume"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Activity */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#20D9F2]" />
                Recent Activity
              </h3>
              <div className="glass-panel rounded-2xl p-5">
                {data.recentActivity.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No activity recorded yet. Every save, duplicate, or ATS scan appears here.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {data.recentActivity.slice(0, 7).map((item) => (
                      <li
                        key={item._id}
                        className="pb-3 border-b border-slate-800/70 last:border-0 last:pb-0"
                      >
                        <p className="text-xs font-semibold text-slate-200">
                          {item.details || item.action.replace(/_/g, ' ')}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {new Date(item.createdAt).toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Resume"
        subtitle="This permanently removes the resume from your account."
      >
        <p className="text-sm text-slate-300">
          Are you sure you want to delete{' '}
          <strong className="text-white">{deleteTarget?.title}</strong>? This action cannot be
          undone.
        </p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={busyId === deleteTarget?._id}
            onClick={handleDeleteConfirm}
          >
            Delete Resume
          </Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}

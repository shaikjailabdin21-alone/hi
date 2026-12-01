import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, FilePlus2 } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { DashboardSkeleton } from '../../components/ui/Skeleton.jsx';
import { AiAssistantPanel } from '../../components/resume/AiAssistantPanel.jsx';
import { resumeApi } from '../../api/resumeApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { createEmptyResume, createItemId } from '../../utils/resumeHelpers.js';

export function AiAssistantPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await resumeApi.list();
        if (!active) return;
        const list = data.resumes || [];
        setResumes(list);
        if (list.length > 0) setSelectedId(list[0]._id);
      } catch (err) {
        if (active) toast.error(err.message || 'Unable to load resumes');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [toast]);

  const activeResume =
    resumes.find((r) => r._id === selectedId) || createEmptyResume();

  async function handleApplySummary(improvedText) {
    if (!activeResume?._id) return;
    try {
      const updated = await resumeApi.update(activeResume._id, {
        summary: { ...(activeResume.summary || {}), description: improvedText },
      });
      setResumes((prev) =>
        prev.map((r) => (r._id === activeResume._id ? updated.resume : r))
      );
      toast.success('Updated summary saved to your resume.');
    } catch (err) {
      toast.error(err.message || 'Unable to save summary update');
    }
  }

  async function handleAddSkill(skillName) {
    if (!activeResume?._id) return;
    const exists = (activeResume.skills || []).some(
      (s) => s.name.toLowerCase() === skillName.toLowerCase()
    );
    if (exists) return;
    try {
      const nextSkills = [
        ...(activeResume.skills || []),
        { id: createItemId('sk'), name: skillName, category: 'technical' },
      ];
      const updated = await resumeApi.update(activeResume._id, { skills: nextSkills });
      setResumes((prev) =>
        prev.map((r) => (r._id === activeResume._id ? updated.resume : r))
      );
      toast.success(`Added skill "${skillName}"`);
    } catch (err) {
      toast.error(err.message || 'Unable to add skill');
    }
  }

  return (
    <DashboardLayout pageTitle="AI Resume Assistant & ATS Checker">
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="max-w-4xl space-y-6">
          <div className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#7548F5]/30">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#20D9F2]" />
                AI Writing Studio &amp; ATS Analyzer
              </h2>
              <p className="text-xs text-slate-300">
                Select one of your saved resumes to polish its wording, discover role skills, or
                check alignment against a target job description.
              </p>
            </div>

            {resumes.length > 0 ? (
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                aria-label="Select resume to analyze"
                className="rounded-xl bg-[#0D1426] border border-slate-700 px-3.5 py-2 text-sm text-white"
              >
                {resumes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.title}
                  </option>
                ))}
              </select>
            ) : (
              <Button size="sm" onClick={() => navigate('/onboarding')}>
                <FilePlus2 className="h-4 w-4" />
                Create First Resume
              </Button>
            )}
          </div>

          <AiAssistantPanel
            resume={activeResume}
            onApplySummary={activeResume._id ? handleApplySummary : undefined}
            onAddSkill={activeResume._id ? handleAddSkill : undefined}
          />
        </div>
      )}
    </DashboardLayout>
  );
}

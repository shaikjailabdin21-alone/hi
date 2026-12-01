import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  Gauge,
  Download,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { Button } from '../../components/ui/Button.jsx';

export function HelpPage() {
  const navigate = useNavigate();

  const guides = [
    {
      icon: FileText,
      title: '1. Choose the Right Career Track',
      body: 'Start on the Onboarding page to select from 21 career tracks (Students, Freshers, Software Developers, Teachers, Data Analysts, Engineers, Managers, and more). Section labels and suggested skills automatically adapt.',
      action: 'Select Category',
      to: '/onboarding',
    },
    {
      icon: Sparkles,
      title: '2. Use Ethical AI Writing Assistance',
      body: 'Inside the Resume Editor or AI Assistant page, polish summaries, rewrite experience bullets, and request role-relevant skill ideas. Always verify AI output before saving to ensure accuracy.',
      action: 'Open AI Assistant',
      to: '/ai-assistant',
    },
    {
      icon: Gauge,
      title: '3. Run the ATS Structure & Keyword Checker',
      body: 'Paste a job description into the ATS Analyzer to inspect contact completeness, readability, formatting consistency, and matched vs. missing keywords.',
      action: 'Open My Resumes',
      to: '/dashboard/resumes',
    },
    {
      icon: Download,
      title: '4. Export Multi-Page A4 PDFs',
      body: 'Switch between 10 real templates at any time without losing data. Click Download PDF in the editor, preview page, or My Resumes to export clean A4 vector PDFs with automatic multi-page pagination.',
      action: 'Explore Templates',
      to: '/templates',
    },
  ];

  return (
    <DashboardLayout pageTitle="Help & Support">
      <div className="max-w-5xl space-y-8">
        <div className="glass-panel rounded-2xl p-6 sm:p-8 border border-[#20D9F2]/25">
          <h2 className="text-2xl font-extrabold text-white">Fullness Labs Help Center</h2>
          <p className="text-sm text-slate-300 mt-2 max-w-2xl">
            Everything you need to build clean, truthful, ATS-readable resumes and export crisp
            multi-page A4 PDFs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {guides.map((g) => {
            const Icon = g.icon;
            return (
              <div key={g.title} className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="h-10 w-10 rounded-xl bg-[#7548F5]/20 border border-[#7548F5]/40 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-[#20D9F2]" />
                  </div>
                  <h3 className="text-base font-bold text-white">{g.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{g.body}</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => navigate(g.to)} className="w-fit">
                  {g.action}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          })}
        </div>

        <div className="glass-panel rounded-2xl p-6 flex items-start gap-4">
          <ShieldCheck className="h-6 w-6 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white">Data Privacy &amp; Resume Ownership</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Your resumes are persisted securely in MongoDB and tied exclusively to your
              authenticated user account. You can duplicate, export, or permanently delete any
              resume or your entire account at any time from Settings.
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

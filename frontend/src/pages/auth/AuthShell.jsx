import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/ui/BrandLogo.jsx';
import { ThemeToggle } from '../../components/ui/ThemeToggle.jsx';
import { ShieldCheck, Sparkles, FileCheck2 } from 'lucide-react';

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#080D1B]">
      {/* Left Brand Showcase */}
      <div className="auth-showcase hidden lg:flex lg:w-5/12 xl:w-1/2 flex-col justify-between p-10 xl:p-14 bg-gradient-to-br from-[#101A35] via-[#0D152B] to-[#080D1B] border-r border-slate-800/80 relative overflow-hidden">
        <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#7548F5]/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-[#20D9F2]/15 blur-3xl pointer-events-none" />

        <Link to="/" className="relative z-10 w-fit">
          <BrandLogo size="lg" showTagline />
        </Link>

        <div className="relative z-10 space-y-6 max-w-md">
          <h2 className="text-3xl font-extrabold text-white leading-tight">
            Craft resumes that clearly show your real impact.
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Access your authenticated workspace to create career-tailored resumes, preview 10+
            A4 templates live, score ATS readiness, and export crisp PDFs.
          </p>

          <div className="space-y-3 pt-2">
            {[
              { icon: ShieldCheck, text: 'Protected account sessions & rotating token security' },
              { icon: Sparkles, text: 'Ethical AI writing assistant that never invents experience' },
              { icon: FileCheck2, text: 'Cloud-saved drafts & completed resumes synced across devices' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.text}
                  className="flex items-center gap-3 text-xs text-slate-300 glass-panel rounded-xl px-4 py-3"
                >
                  <Icon className="h-4 w-4 text-[#20D9F2] shrink-0" />
                  <span>{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Fullness Labs &middot; Strictly focused on AI Resume Creation
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 py-10 sm:px-8 relative">
        <div className="w-full max-w-md flex justify-end mb-4">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex justify-center">
            <Link to="/">
              <BrandLogo showTagline />
            </Link>
          </div>

          <div className="glass-panel rounded-2xl p-6 sm:p-8 shadow-2xl">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-white">{title}</h1>
              {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

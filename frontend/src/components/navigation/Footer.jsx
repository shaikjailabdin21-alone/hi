import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../ui/BrandLogo.jsx';

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#060A16] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <BrandLogo showTagline />
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Fullness Labs is a dedicated AI Resume Builder SaaS crafted to help students, freshers,
              developers, educators, engineers, and executives create clear, structured, ATS-ready resumes.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Resume Platform
            </h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/templates" className="hover:text-[#20D9F2] transition-colors">
                  Resume Templates
                </Link>
              </li>
              <li>
                <Link to="/onboarding" className="hover:text-[#20D9F2] transition-colors">
                  Career Categories
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-[#20D9F2] transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#20D9F2] transition-colors">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Capabilities
            </h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>Live A4 Resume Preview</li>
              <li>AI Writing & Polish</li>
              <li>ATS Structure Checker</li>
              <li>Multi-Page PDF Export</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} Fullness Labs. AI Resume Builder SaaS.</p>
          <p>Focused exclusively on professional resume creation & career readiness.</p>
        </div>
      </div>
    </footer>
  );
}

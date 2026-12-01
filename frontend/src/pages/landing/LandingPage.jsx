import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  FileText,
  Layers,
  ShieldCheck,
  Download,
  ChevronDown,
  Wand2,
  Gauge,
  GraduationCap,
  Code2,
  BarChart3,
  BookOpen,
  Briefcase,
  Cog,
} from 'lucide-react';
import { Navbar } from '../../components/navigation/Navbar.jsx';
import { Footer } from '../../components/navigation/Footer.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { CAREER_CATEGORIES } from '../../constants/careerCategories.js';
import { RESUME_TEMPLATES } from '../../constants/templates.js';
import { useAuth } from '../../context/AuthContext.jsx';

const HERO_DEMOS = [
  {
    name: 'Maya Lin',
    title: 'Full Stack Software Developer',
    location: 'Seattle, WA',
    email: 'maya.lin@example.com',
    summary:
      'Software engineer with 4+ years shipping React, Node.js, and MongoDB applications with automated testing and resilient API design.',
    experience: [
      {
        role: 'Senior Full Stack Engineer · CloudPulse',
        dates: '2023 – Present',
        bullet: 'Reduced checkout API p95 latency by 38% via Redis query caching and index tuning.',
      },
      {
        role: 'Software Engineer · MetricFlow',
        dates: '2021 – 2023',
        bullet: 'Built live analytics dashboards serving 45k monthly active SaaS workspaces.',
      },
    ],
    skills: ['TypeScript', 'React', 'Node.js', 'MongoDB', 'Docker', 'REST APIs'],
    atsScore: 94,
  },
  {
    name: 'Daniel Okafor',
    title: 'Data Analyst',
    location: 'Chicago, IL',
    email: 'daniel.okafor@example.com',
    summary:
      'Analytical specialist transforming multi-million-row SQL warehouses into executive Power BI and Tableau decision dashboards.',
    experience: [
      {
        role: 'Data Analyst · Northstar Retail',
        dates: '2022 – Present',
        bullet: 'Automated weekly margin variance reporting in SQL & Power BI, saving 12 analyst hours/week.',
      },
    ],
    skills: ['SQL', 'Python', 'Excel', 'Power BI', 'Tableau', 'A/B Testing'],
    atsScore: 91,
  },
];

const FAQS = [
  {
    q: 'Is Fullness Labs strictly a resume builder?',
    a: 'Yes. Fullness Labs is built exclusively as an AI-powered Resume Builder SaaS so every template, AI action, ATS check, and PDF layout focuses on resume quality.',
  },
  {
    q: 'Does the AI Assistant invent fake work experience or degrees?',
    a: 'Never. Our AI writing assistant improves clarity, grammar, active verbs, and ATS-friendly phrasing using only the real details you provide and prompts you to verify every suggestion.',
  },
  {
    q: 'Can I switch templates after entering my resume details?',
    a: 'Yes! Your structured resume sections are saved independently of the template, so switching between all 10+ templates updates your live A4 preview instantly without retyping.',
  },
  {
    q: 'How does PDF export handle long multi-page resumes?',
    a: 'Our A4 PDF generator measures line heights and section boundaries so headings and bullet points paginate cleanly across multiple A4 pages without clipped text.',
  },
];

const FEATURED_CATEGORIES = CAREER_CATEGORIES.slice(0, 8);
const CATEGORY_ICONS = {
  student: GraduationCap,
  fresher: Sparkles,
  'experienced-professional': Briefcase,
  'software-developer': Code2,
  'frontend-developer': Layers,
  'backend-developer': Cog,
  'full-stack-developer': Code2,
  'data-analyst': BarChart3,
  teacher: BookOpen,
};

export function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [heroIndex, setHeroIndex] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  const activeDemo = HERO_DEMOS[heroIndex];

  function handleCreateResume(categoryId) {
    if (isAuthenticated) {
      navigate(categoryId ? `/resume-editor/new?category=${categoryId}` : '/onboarding');
    } else {
      navigate('/signup');
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* 1 & 2. Hero Section */}
        <section className="relative overflow-hidden pt-14 pb-20 lg:pt-20 lg:pb-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#151D32] border border-[#7548F5]/40 text-xs font-semibold text-[#20D9F2]">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Powered Resume Builder SaaS
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.08] text-white">
                Build Your Future.{' '}
                <span className="gradient-text block mt-1">
                  One Resume at a Time.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Create tailored, ATS-ready resumes with career-specific workflows, 10+ live
                rendering templates, ethical AI writing assistance, real-time A4 preview, and
                clean multi-page PDF exports.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button size="lg" onClick={() => handleCreateResume()}>
                  Create Resume
                  <ArrowRight className="h-5 w-5" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => navigate('/templates')}
                >
                  Explore Templates
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-800/80 max-w-lg">
                <div>
                  <p className="text-xl font-bold text-white">21</p>
                  <p className="text-xs text-slate-400">Career Categories</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-[#20D9F2]">10+</p>
                  <p className="text-xs text-slate-400">Live A4 Templates</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-white">Real PDF</p>
                  <p className="text-xs text-slate-400">Multi-Page Export</p>
                </div>
              </div>
            </div>

            {/* Realistic Animated Resume Preview Mockup */}
            <div className="lg:col-span-6 relative">
              <div className="absolute -inset-4 bg-gradient-to-tr from-[#7548F5]/25 via-[#20D9F2]/15 to-transparent blur-2xl rounded-3xl pointer-events-none" />

              <div className="relative glass-panel rounded-2xl p-4 sm:p-5 shadow-paper">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 text-xs font-medium text-slate-400">
                      Live A4 Resume Preview
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {HERO_DEMOS.map((d, idx) => (
                      <button
                        key={d.name}
                        type="button"
                        onClick={() => setHeroIndex(idx)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                          heroIndex === idx
                            ? 'bg-[#7548F5] text-white'
                            : 'bg-[#0D1426] text-slate-400 hover:text-white'
                        }`}
                      >
                        {d.title.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Realistic Paper Surface */}
                <div className="bg-white text-slate-900 rounded-xl p-6 shadow-xl transition-all duration-300 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#7548F5] pb-3">
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                        {activeDemo.name}
                      </h2>
                      <p className="text-sm font-semibold text-[#7548F5]">{activeDemo.title}</p>
                    </div>
                    <div className="text-right text-[11px] text-slate-600 space-y-0.5">
                      <p>{activeDemo.email}</p>
                      <p>{activeDemo.location}</p>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Professional Summary
                    </h3>
                    <p className="text-xs text-slate-700 leading-relaxed">{activeDemo.summary}</p>
                  </div>

                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Experience
                    </h3>
                    <div className="space-y-2.5">
                      {activeDemo.experience.map((exp) => (
                        <div key={exp.role}>
                          <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                            <span>{exp.role}</span>
                            <span className="text-slate-500 font-medium">{exp.dates}</span>
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5 leading-snug">
                            • {exp.bullet}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Core Skills
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {activeDemo.skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Floating Badges */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0D1426] border border-emerald-500/35 text-emerald-300">
                    <Gauge className="h-3.5 w-3.5" />
                    ATS Clarity Score: <strong>{activeDemo.atsScore}/100</strong>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0D1426] border border-[#20D9F2]/35 text-[#20D9F2]">
                    <Wand2 className="h-3.5 w-3.5" />
                    AI Verified Structure
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. Career Categories */}
        <section id="categories" className="py-16 border-t border-slate-800/70 bg-[#0A1021]/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#20D9F2]">
                  Career-Adaptive Workflows
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                  Tailored for 21 Career Categories
                </h2>
                <p className="text-sm text-slate-400 mt-2 max-w-2xl">
                  From students and freshers to software developers, teachers, professors, data
                  analysts, and engineers—each track adapts section labels and recommendations.
                </p>
              </div>
              <Button variant="cyan" onClick={() => handleCreateResume()}>
                Browse All 21 Categories
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {FEATURED_CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.id] || FileText;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCreateResume(cat.id)}
                    className="text-left glass-panel rounded-2xl p-5 hover:border-[#20D9F2]/50 hover:-translate-y-0.5 transition-all group"
                  >
                    <div className="h-10 w-10 rounded-xl bg-[#7548F5]/20 border border-[#7548F5]/40 flex items-center justify-center mb-3.5 group-hover:bg-[#7548F5]/30">
                      <Icon className="h-5 w-5 text-[#20D9F2]" />
                    </div>
                    <h3 className="text-base font-bold text-white group-hover:text-[#20D9F2] transition-colors">
                      {cat.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      {cat.shortDesc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 9. How It Works */}
        <section className="py-16 border-t border-slate-800/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-xs font-bold uppercase tracking-widest text-[#20D9F2]">
                Streamlined Creation
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                How Fullness Labs Works
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[
                {
                  step: '01',
                  title: 'Choose Career Track',
                  desc: 'Select from 21 tailored roles to unlock relevant fields and skill guidance.',
                },
                {
                  step: '02',
                  title: 'Edit with Live Preview',
                  desc: 'Complete our 10-step guided editor while watching your A4 resume update instantly.',
                },
                {
                  step: '03',
                  title: 'Polish with AI & ATS',
                  desc: 'Refine wording ethically and score alignment against target job descriptions.',
                },
                {
                  step: '04',
                  title: 'Export Multi-Page PDF',
                  desc: 'Save versions to your account and download crisp A4 PDFs ready for applications.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="glass-panel rounded-2xl p-6 relative overflow-hidden"
                >
                  <span className="text-3xl font-extrabold text-[#7548F5]/40 font-mono">
                    {item.step}
                  </span>
                  <h3 className="text-base font-bold text-white mt-3">{item.title}</h3>
                  <p className="text-sm text-slate-400 mt-2 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 10. Resume Template Gallery */}
        <section className="py-16 border-t border-slate-800/70 bg-[#0A1021]/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#20D9F2]">
                  10 Usable Templates
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                  Resume Template Gallery
                </h2>
              </div>
              <Button variant="outline" onClick={() => navigate('/templates')}>
                View All Templates
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {RESUME_TEMPLATES.slice(0, 5).map((tpl) => (
                <div
                  key={tpl.id}
                  className="glass-panel rounded-2xl p-4 flex flex-col justify-between hover:border-[#7548F5]/60 transition-all"
                >
                  <div>
                    <div
                      className="h-28 rounded-xl bg-white p-3 mb-3 border border-slate-200 overflow-hidden"
                      aria-hidden="true"
                    >
                      <div
                        className="h-2.5 w-16 rounded-full mb-1.5"
                        style={{ backgroundColor: tpl.accentColor }}
                      />
                      <div className="h-1.5 w-24 rounded bg-slate-300 mb-3" />
                      <div className="space-y-1.5">
                        <div className="h-1.5 w-full rounded bg-slate-200" />
                        <div className="h-1.5 w-5/6 rounded bg-slate-200" />
                        <div className="h-1.5 w-2/3 rounded bg-slate-200" />
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-white">{tpl.name}</h3>
                    <p className="text-[11px] text-[#20D9F2] mt-0.5">{tpl.layoutBadge}</p>
                    <p className="text-xs text-slate-400 mt-2 line-clamp-2">
                      {tpl.layoutDescription}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full mt-4"
                    onClick={() => navigate(`/templates?highlight=${tpl.id}`)}
                  >
                    Preview Style
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 11 & 12. AI Features & Benefits */}
        <section id="ai-features" className="py-16 border-t border-slate-800/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
            <div className="space-y-5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#20D9F2]">
                AI Assistant & ATS Checker
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Ethical AI Writing + Transparent ATS Scoring
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Improve summaries, rewrite bullet points with active phrasing, uncover missing
                sections, and measure alignment against a job description—without fabricating
                credentials or claiming guaranteed job selection.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {[
                  { icon: Wand2, title: 'Improve, Shorten & Expand', desc: 'One-click clarity actions on summaries and bullets.' },
                  { icon: Gauge, title: 'Job Description Matcher', desc: 'Highlights matched and missing role keywords.' },
                  { icon: ShieldCheck, title: 'Zero Fabrication Guard', desc: 'Prompts you to verify every AI suggestion.' },
                  { icon: Download, title: 'Clean A4 Multi-Page PDF', desc: 'Vector PDF layout preserving your template.' },
                ].map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div key={feat.title} className="glass-panel rounded-xl p-4">
                      <Icon className="h-5 w-5 text-[#20D9F2] mb-2" />
                      <h3 className="text-sm font-bold text-white">{feat.title}</h3>
                      <p className="text-xs text-slate-400 mt-1">{feat.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Benefits card */}
            <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5 border border-[#7548F5]/30">
              <h3 className="text-xl font-bold text-white">Why Candidates Choose Fullness Labs</h3>
              <ul className="space-y-3.5">
                {[
                  'Dedicated strictly to resumes—zero clutter from unrelated website or portfolio builders.',
                  'Manage unlimited draft and completed resumes from one secure authenticated dashboard.',
                  'Split-screen desktop live A4 preview with zoom, print preview, and mobile edit/preview tabs.',
                  'Secure MongoDB account persistence with encrypted passwords and rotating session tokens.',
                  'Duplicate any resume in one click to tailor versions for different companies and roles.',
                ].map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3 text-sm text-slate-300">
                    <CheckCircle2 className="h-5 w-5 text-[#20D9F2] shrink-0 mt-0.5" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Button className="w-full sm:w-auto" onClick={() => handleCreateResume()}>
                  Start Building Your Resume
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* 13. FAQ */}
        <section id="faq" className="py-16 border-t border-slate-800/70 bg-[#0A1021]/60">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <p className="text-xs font-bold uppercase tracking-widest text-[#20D9F2]">FAQ</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="glass-panel rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between text-left gap-4"
                      aria-expanded={isOpen}
                    >
                      <span className="text-sm sm:text-base font-semibold text-white">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#20D9F2] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-slate-300 leading-relaxed border-t border-slate-800/70 pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

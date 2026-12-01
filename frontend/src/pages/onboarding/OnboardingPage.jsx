import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Sparkles,
  Briefcase,
  Code2,
  Layout,
  Server,
  Layers,
  BarChart3,
  LineChart,
  Cpu,
  BookOpen,
  Library,
  Cog,
  Building2,
  Zap,
  TrendingUp,
  Megaphone,
  Users,
  Landmark,
  Award,
  SlidersHorizontal,
  Search,
  ArrowRight,
  Eye,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { CAREER_CATEGORIES } from '../../constants/careerCategories.js';

const ICON_MAP = {
  GraduationCap,
  Sparkles,
  Briefcase,
  Code2,
  Layout,
  Server,
  Layers,
  BarChart3,
  LineChart,
  Cpu,
  BookOpen,
  Library,
  Cog,
  Building2,
  Zap,
  TrendingUp,
  Megaphone,
  Users,
  Landmark,
  Award,
  SlidersHorizontal,
};

const GROUPS = [
  { id: 'all', label: 'All 21 Tracks' },
  { id: 'entry', label: 'Student & Fresher' },
  { id: 'tech', label: 'Software & Data' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'education', label: 'Teaching & Academic' },
  { id: 'business', label: 'Business & Management' },
];

function matchesGroup(cat, group) {
  if (group === 'all') return true;
  if (group === 'entry') return ['student', 'fresher'].includes(cat.id);
  if (group === 'tech')
    return [
      'software-developer',
      'frontend-developer',
      'backend-developer',
      'full-stack-developer',
      'data-analyst',
      'data-scientist',
      'ai-ml-engineer',
    ].includes(cat.id);
  if (group === 'engineering')
    return ['mechanical-engineer', 'civil-engineer', 'electrical-engineer'].includes(cat.id);
  if (group === 'education') return ['teacher', 'professor'].includes(cat.id);
  if (group === 'business')
    return [
      'experienced-professional',
      'business-analyst',
      'marketing',
      'hr',
      'finance',
      'manager',
      'custom',
    ].includes(cat.id);
  return true;
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('all');
  const [previewCategory, setPreviewCategory] = useState(null);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CAREER_CATEGORIES.filter((cat) => {
      if (!matchesGroup(cat, group)) return false;
      if (!q) return true;
      return (
        cat.title.toLowerCase().includes(q) ||
        cat.shortDesc.toLowerCase().includes(q) ||
        cat.skillSuggestions.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [search, group]);

  function handleSelectCategory(category) {
    navigate(`/resume-editor/new?category=${category.id}&template=${category.defaultTemplate}`);
  }

  return (
    <DashboardLayout pageTitle="Choose Career Category">
      <div className="space-y-8">
        <div className="glass-panel rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-[#7548F5]/30">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#7548F5]/20 text-[#20D9F2] text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              Step 1 of Resume Creation
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              What type of resume do you want to create?
            </h2>
            <p className="text-sm text-slate-300">
              Select your career category below. Fullness Labs adapts section labels, recommended
              step order, and role skill suggestions to match your background.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter career categories..."
              className="w-full rounded-xl bg-[#0D1426] border border-slate-700/80 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#20D9F2]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroup(g.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                group === g.id
                  ? 'bg-[#7548F5] text-white shadow-glow'
                  : 'bg-[#151D32] text-slate-300 border border-slate-800 hover:border-slate-600'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        {/* 21 Career Category Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCategories.map((cat) => {
            const Icon = ICON_MAP[cat.iconName] || Sparkles;
            return (
              <article
                key={cat.id}
                className="glass-panel rounded-2xl p-5 flex flex-col justify-between hover:border-[#20D9F2]/50 transition-all group"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#7548F5]/30 to-[#20D9F2]/15 border border-[#7548F5]/40 flex items-center justify-center shrink-0">
                        <Icon className="h-5 w-5 text-[#20D9F2]" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white">{cat.title}</h3>
                        <p className="text-[11px] text-slate-400">
                          Recommended template:{' '}
                          <span className="text-[#20D9F2] capitalize">
                            {cat.defaultTemplate.replace(/-/g, ' ')}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{cat.shortDesc}</p>

                  {/* Mini Example Resume Preview Card */}
                  <div className="rounded-xl bg-white/95 text-slate-900 p-3.5 border border-slate-200 space-y-1.5 shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                      <span className="text-[11px] font-bold text-slate-900">
                        Example: {cat.sampleTitle}
                      </span>
                      <span className="text-[10px] font-semibold text-[#7548F5]">Sample</span>
                    </div>
                    <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                      {cat.sampleSummary}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {cat.sampleHighlights.map((h) => (
                        <span
                          key={h}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-5 pt-4 border-t border-slate-800/80">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setPreviewCategory(cat)}
                    className="shrink-0"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => handleSelectCategory(cat)}
                  >
                    Select Category
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <Modal
        isOpen={Boolean(previewCategory)}
        onClose={() => setPreviewCategory(null)}
        title={previewCategory?.title || ''}
        subtitle="Career-specific resume blueprint & adaptive sections"
      >
        {previewCategory && (
          <div className="space-y-4">
            <div className="rounded-xl bg-white text-slate-900 p-5 space-y-3">
              <div className="border-b border-slate-200 pb-2">
                <h4 className="text-lg font-bold">{previewCategory.sampleTitle}</h4>
                <p className="text-xs text-[#7548F5] font-semibold">
                  Template: {previewCategory.defaultTemplate.replace(/-/g, ' ')}
                </p>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {previewCategory.sampleSummary}
              </p>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Tailored Focus Areas
                </p>
                <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1">
                  {previewCategory.sampleHighlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Suggested Role Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {previewCategory.skillSuggestions.map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-medium text-slate-800"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setPreviewCategory(null)}>
                Close
              </Button>
              <Button onClick={() => handleSelectCategory(previewCategory)}>
                Start {previewCategory.title}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}

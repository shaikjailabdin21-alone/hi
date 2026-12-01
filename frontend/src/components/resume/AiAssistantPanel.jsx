import React, { useState } from 'react';
import {
  Sparkles,
  Gauge,
  AlertTriangle,
  CheckCircle2,
  Wand2,
  Copy,
  Check,
} from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { Textarea } from '../ui/Input.jsx';
import { aiApi } from '../../api/aiApi.js';
import { useToast } from '../../context/ToastContext.jsx';

export function AiAssistantPanel({ resume, onApplySummary, onAddSkill }) {
  const toast = useToast();

  const [tab, setTab] = useState('ats');
  const [jobDescription, setJobDescription] = useState('');
  const [atsResult, setAtsResult] = useState(null);
  const [atsLoading, setAtsLoading] = useState(false);

  const [aiAction, setAiAction] = useState('improve');
  const [aiMode, setAiMode] = useState('summary');
  const [customInput, setCustomInput] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleRunAts() {
    setAtsLoading(true);
    try {
      const data = await aiApi.analyzeAts({
        resumeId: resume?._id || undefined,
        resume,
        jobDescription,
      });
      setAtsResult(data);
      toast.success(`ATS Clarity Score: ${data.overallScore}/100`);
    } catch (err) {
      toast.error(err.message || 'ATS analysis failed');
    } finally {
      setAtsLoading(false);
    }
  }

  async function handleRunAi() {
    setAiLoading(true);
    setCopied(false);
    try {
      let result;
      if (aiMode === 'summary') {
        const sourceText =
          customInput.trim() ||
          resume?.summary?.description ||
          resume?.summary?.careerObjective ||
          resume?.personalInformation?.profileSummary ||
          '';
        if (!sourceText) {
          toast.error('Please enter summary or objective text first.');
          setAiLoading(false);
          return;
        }
        result = await aiApi.improveSummary({
          text: sourceText,
          action: aiAction,
          category: resume?.category || 'custom',
          targetRole: resume?.personalInformation?.professionalTitle || '',
        });
      } else if (aiMode === 'skills') {
        result = await aiApi.generateSuggestions({
          mode: 'skills',
          category: resume?.category || 'custom',
          targetRole: resume?.personalInformation?.professionalTitle || '',
          existingSkills: (resume?.skills || []).map((s) => s.name),
        });
      } else if (aiMode === 'missing_sections') {
        result = await aiApi.generateSuggestions({
          mode: 'missing_sections',
          category: resume?.category || 'custom',
          resumeSnapshot: resume,
        });
      } else if (aiMode === 'achievements') {
        result = await aiApi.generateSuggestions({
          mode: 'achievements',
          category: resume?.category || 'custom',
          targetRole: resume?.personalInformation?.professionalTitle || '',
        });
      } else {
        const sourceText = customInput.trim();
        if (!sourceText) {
          toast.error('Paste draft text below so AI can rewrite or polish grammar.');
          setAiLoading(false);
          return;
        }
        result = await aiApi.generateSuggestions({
          mode: aiMode,
          category: resume?.category || 'custom',
          text: sourceText,
        });
      }
      setAiResult(result);
    } catch (err) {
      toast.error(err.message || 'AI request failed');
    } finally {
      setAiLoading(false);
    }
  }

  function handleCopy(text) {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#20D9F2]" />
          <h3 className="text-sm font-bold text-white">AI Assistant &amp; ATS Checker</h3>
        </div>
        <div className="flex gap-1 bg-[#0D1426] p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setTab('ats')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'ats' ? 'bg-[#7548F5] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            ATS Score
          </button>
          <button
            type="button"
            onClick={() => setTab('writer')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'writer' ? 'bg-[#7548F5] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            AI Writer
          </button>
        </div>
      </div>

      {tab === 'ats' ? (
        <div className="space-y-4">
          <Textarea
            label="Target Job Description (Optional)"
            rows={3}
            placeholder="Paste a job posting to check keyword alignment..."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
          />
          <Button onClick={handleRunAts} loading={atsLoading} className="w-full" size="sm">
            <Gauge className="h-4 w-4" />
            Analyze Resume &amp; ATS Readiness
          </Button>

          {atsResult && (
            <div className="space-y-4 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between p-4 rounded-xl bg-[#0D1426] border border-slate-800">
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
                    ATS Clarity Score
                  </p>
                  <p className="text-3xl font-extrabold text-[#20D9F2] mt-0.5">
                    {atsResult.overallScore}
                    <span className="text-sm text-slate-400 font-normal"> / 100</span>
                  </p>
                </div>
                <div className="text-right text-xs text-slate-300 space-y-1">
                  <p>Contact: {atsResult.breakdown?.contactInformation}%</p>
                  <p>Completeness: {atsResult.breakdown?.sectionCompleteness}%</p>
                  <p>Keywords: {atsResult.breakdown?.keywordRelevance}%</p>
                </div>
              </div>

              <div className="space-y-2">
                {atsResult.sectionFeedback?.map((fb) => (
                  <div
                    key={fb.section}
                    className="p-3 rounded-xl bg-[#0D1426] border border-slate-800/80 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{fb.section}</span>
                      <span
                        className={`font-semibold ${
                          fb.status === 'strong'
                            ? 'text-emerald-400'
                            : fb.status === 'good'
                            ? 'text-[#20D9F2]'
                            : 'text-amber-400'
                        }`}
                      >
                        {fb.score}%
                      </span>
                    </div>
                    <p className="text-slate-400">{fb.feedback}</p>
                  </div>
                ))}
              </div>

              {atsResult.missingInformation?.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1">
                  <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Missing Information
                  </p>
                  <ul className="list-disc pl-4 text-xs text-amber-200/90 space-y-0.5">
                    {atsResult.missingInformation.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              {atsResult.keywordAnalysis && (
                <div className="space-y-2 text-xs">
                  {atsResult.keywordAnalysis.matchedKeywords?.length > 0 && (
                    <div>
                      <p className="font-semibold text-emerald-300 mb-1">Matched Keywords</p>
                      <div className="flex flex-wrap gap-1">
                        {atsResult.keywordAnalysis.matchedKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {atsResult.keywordAnalysis.missingKeywords?.length > 0 && (
                    <div>
                      <p className="font-semibold text-slate-300 mb-1">
                        Suggested Keywords (add only if genuinely true)
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {atsResult.keywordAnalysis.missingKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {atsResult.improvementSuggestions?.length > 0 && (
                <div className="space-y-1 text-xs">
                  <p className="font-bold text-white">Recommendations</p>
                  <ul className="list-disc pl-4 text-slate-300 space-y-1">
                    {atsResult.improvementSuggestions.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-[11px] text-slate-400 italic border-t border-slate-800 pt-2">
                {atsResult.disclaimer}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={aiMode}
              onChange={(e) => setAiMode(e.target.value)}
              aria-label="AI assistance mode"
              className="rounded-xl bg-[#0D1426] border border-slate-700/80 px-3 py-2 text-xs text-white"
            >
              <option value="summary">Summary / Objective</option>
              <option value="skills">Suggest Role Skills</option>
              <option value="achievements">Achievement Ideas</option>
              <option value="project_description">Improve Project Text</option>
              <option value="grammar">Grammar &amp; Clarity</option>
              <option value="ats_wording">ATS-Friendly Wording</option>
              <option value="missing_sections">Check Missing Sections</option>
            </select>

            {aiMode === 'summary' && (
              <select
                value={aiAction}
                onChange={(e) => setAiAction(e.target.value)}
                aria-label="AI rewrite action"
                className="rounded-xl bg-[#0D1426] border border-slate-700/80 px-3 py-2 text-xs text-white"
              >
                <option value="improve">Improve</option>
                <option value="rewrite">Rewrite</option>
                <option value="shorten">Shorten</option>
                <option value="expand">Expand</option>
                <option value="professionalize">Professionalize</option>
              </select>
            )}
          </div>

          {!['skills', 'missing_sections', 'achievements'].includes(aiMode) && (
            <Textarea
              label={
                aiMode === 'summary'
                  ? 'Draft Summary (leave blank to use current resume summary)'
                  : 'Draft Text to Polish'
              }
              rows={3}
              placeholder="Paste your draft bullet points, summary, or project description..."
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
            />
          )}

          <Button onClick={handleRunAi} loading={aiLoading} size="sm" className="w-full">
            <Wand2 className="h-4 w-4" />
            Generate Ethical AI Suggestions
          </Button>

          {aiResult && (
            <div className="space-y-3 p-3.5 rounded-xl bg-[#0D1426] border border-[#7548F5]/40">
              {aiResult.improvedText && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#20D9F2]">AI Output</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(aiResult.improvedText)}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white"
                    >
                      {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">
                    {aiResult.improvedText}
                  </p>
                  {aiMode === 'summary' && onApplySummary && (
                    <Button
                      size="sm"
                      variant="cyan"
                      onClick={() => {
                        onApplySummary(aiResult.improvedText);
                        toast.success('Applied to summary — please verify wording.');
                      }}
                    >
                      Apply to Resume Summary
                    </Button>
                  )}
                </div>
              )}

              {aiMode === 'skills' && aiResult.suggestions?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-300">
                    Click verified skills to add them:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {aiResult.suggestions.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => {
                          if (onAddSkill) onAddSkill(skill);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#151D32] hover:bg-[#7548F5]/30 border border-slate-700 text-xs text-[#20D9F2]"
                      >
                        + {skill}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {aiMode !== 'skills' && aiResult.suggestions?.length > 0 && (
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-300">
                  {aiResult.suggestions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}

              <div className="flex items-start gap-2 pt-2 border-t border-slate-800 text-[11px] text-amber-300/90">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{aiResult.verificationNotice}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

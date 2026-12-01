import React from 'react';
import {
  getResumeDisplayData,
  ExperienceList,
  EducationList,
  ProjectsList,
} from './SectionBlocks.jsx';

export function CreativeTemplate({ resume }) {
  const data = getResumeDisplayData(resume);
  const initials = (data.personal.fullName || 'FL')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="a4-paper font-sans grid grid-cols-12 overflow-hidden">
      {/* Left Deep Navy Sidebar */}
      <aside className="col-span-4 bg-[#101A35] text-white p-6 space-y-6">
        <div className="space-y-3">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#7548F5] to-[#20D9F2] flex items-center justify-center text-lg font-extrabold text-white">
            {initials}
          </div>
          <div>
            <h1 className="text-xl font-extrabold leading-tight">
              {data.personal.fullName || 'Your Name'}
            </h1>
            {data.personal.professionalTitle && (
              <p className="text-xs font-semibold text-[#20D9F2] mt-1">
                {data.personal.professionalTitle}
              </p>
            )}
          </div>
        </div>

        {data.contactItems.length > 0 && (
          <section className="space-y-1.5">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#20D9F2] border-b border-slate-700 pb-1">
              Contact
            </h3>
            <div className="space-y-1 text-[10.5px] text-slate-300 break-words">
              {data.contactItems.map((item, i) => (
                <p key={i}>{item}</p>
              ))}
            </div>
          </section>
        )}

        {data.skills.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#20D9F2] border-b border-slate-700 pb-1">
              Skills
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {data.skills.map((s) => (
                <span
                  key={s.id}
                  className="px-2 py-0.5 rounded bg-[#1B284D] border border-[#7548F5]/50 text-[10px] text-slate-100"
                >
                  {s.name}
                </span>
              ))}
            </div>
          </section>
        )}

        {data.languages.length > 0 && (
          <section className="space-y-1.5">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#20D9F2] border-b border-slate-700 pb-1">
              Languages
            </h3>
            <ul className="space-y-1 text-[10.5px] text-slate-300">
              {data.languages.map((l) => (
                <li key={l.id}>
                  {l.name} {l.proficiency ? `— ${l.proficiency}` : ''}
                </li>
              ))}
            </ul>
          </section>
        )}

        {data.certifications.length > 0 && (
          <section className="space-y-1.5">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#20D9F2] border-b border-slate-700 pb-1">
              Certifications
            </h3>
            <ul className="space-y-1 text-[10.5px] text-slate-300">
              {data.certifications.map((c) => (
                <li key={c.id}>
                  <strong className="text-white">{c.name}</strong>
                  {c.issuer ? ` (${c.issuer})` : ''}
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>

      {/* Right Content Canvas */}
      <div className="col-span-8 p-7 space-y-5 text-slate-800 bg-white">
        {data.summaryBody && (
          <section className="space-y-1.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7548F5] flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#20D9F2]" />
              About &amp; Focus
            </h3>
            <p className="text-[11px] text-slate-700 leading-relaxed">{data.summaryBody}</p>
          </section>
        )}

        {data.experience.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7548F5] flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#20D9F2]" />
              Experience
            </h3>
            <ExperienceList experience={data.experience} accentColor="#7548F5" category={data.category} />
          </section>
        )}

        {data.projects.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7548F5] flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#20D9F2]" />
              Projects
            </h3>
            <ProjectsList projects={data.projects} accentColor="#7548F5" />
          </section>
        )}

        {data.education.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7548F5] flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#20D9F2]" />
              Education
            </h3>
            <EducationList education={data.education} accentColor="#7548F5" />
          </section>
        )}

        {data.achievements.length > 0 && (
          <section className="space-y-1.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7548F5] flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#20D9F2]" />
              Achievements
            </h3>
            <ul className="space-y-1 text-[11px] text-slate-700">
              {data.achievements.map((a) => (
                <li key={a.id}>
                  <strong>{a.title}</strong>
                  {a.description ? ` — ${a.description}` : ''}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

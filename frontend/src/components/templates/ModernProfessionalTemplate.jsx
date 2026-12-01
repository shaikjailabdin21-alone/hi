import React from 'react';
import {
  getResumeDisplayData,
  ExperienceList,
  EducationList,
  ProjectsList,
  GroupedSkills,
} from './SectionBlocks.jsx';

export function ModernProfessionalTemplate({ resume }) {
  const data = getResumeDisplayData(resume);

  return (
    <div className="a4-paper font-sans text-slate-800 overflow-hidden">
      {/* Indigo-Navy Header */}
      <header className="bg-[#101A35] text-white px-9 py-7 border-b-4 border-[#7548F5]">
        <h1 className="text-2xl font-extrabold tracking-tight">
          {data.personal.fullName || 'Your Name'}
        </h1>
        {data.personal.professionalTitle && (
          <p className="text-sm font-semibold text-[#20D9F2] mt-0.5">
            {data.personal.professionalTitle}
          </p>
        )}
        {data.contactItems.length > 0 && (
          <p className="text-[10.5px] text-slate-300 mt-3 flex flex-wrap gap-x-3 gap-y-1">
            {data.contactItems.map((item, idx) => (
              <span key={idx}>{item}</span>
            ))}
          </p>
        )}
      </header>

      {/* Two-Column Asymmetric Body */}
      <div className="grid grid-cols-12 gap-6 px-9 py-6">
        <div className="col-span-8 space-y-5">
          {data.summaryBody && (
            <section className="space-y-1.5">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7548F5] border-b border-slate-200 pb-1">
                Professional Summary
              </h3>
              {data.summary.headline && (
                <p className="text-[11.5px] font-bold text-slate-900">{data.summary.headline}</p>
              )}
              <p className="text-[11px] text-slate-700 leading-relaxed">{data.summaryBody}</p>
            </section>
          )}

          {data.experience.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7548F5] border-b border-slate-200 pb-1">
                Work Experience
              </h3>
              <ExperienceList
                experience={data.experience}
                accentColor="#7548F5"
                category={data.category}
              />
            </section>
          )}

          {data.projects.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7548F5] border-b border-slate-200 pb-1">
                Key Projects
              </h3>
              <ProjectsList projects={data.projects} accentColor="#7548F5" />
            </section>
          )}

          {data.additionalSections.map((sec) => (
            <section key={sec.id} className="space-y-1">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7548F5] border-b border-slate-200 pb-1">
                {sec.title || sec.type?.replace(/_/g, ' ')}
              </h3>
              {sec.subtitle && <p className="text-[11px] font-bold text-slate-900">{sec.subtitle}</p>}
              {sec.description && <p className="text-[11px] text-slate-700">{sec.description}</p>}
              {sec.items?.length > 0 && <p className="text-[10.5px] text-slate-600">{sec.items.join(' • ')}</p>}
            </section>
          ))}
        </div>

        <aside className="col-span-4 space-y-5 bg-slate-50/90 rounded-lg p-4 border border-slate-100 h-fit">
          {data.skills.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#101A35] border-b border-slate-200 pb-1">
                Skills
              </h3>
              <GroupedSkills skills={data.skills} />
            </section>
          )}

          {data.education.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#101A35] border-b border-slate-200 pb-1">
                Education
              </h3>
              <EducationList education={data.education} accentColor="#7548F5" />
            </section>
          )}

          {data.certifications.length > 0 && (
            <section className="space-y-1.5">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#101A35] border-b border-slate-200 pb-1">
                Certifications
              </h3>
              <ul className="space-y-1 text-[10.5px] text-slate-700">
                {data.certifications.map((c) => (
                  <li key={c.id}>
                    <strong className="text-slate-900">{c.name}</strong>
                    {c.issuer ? ` · ${c.issuer}` : ''}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.achievements.length > 0 && (
            <section className="space-y-1.5">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#101A35] border-b border-slate-200 pb-1">
                Achievements
              </h3>
              <ul className="space-y-1 text-[10.5px] text-slate-700">
                {data.achievements.map((a) => (
                  <li key={a.id}>
                    <strong className="text-slate-900">{a.title}</strong>
                    {a.description ? ` — ${a.description}` : ''}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.languages.length > 0 && (
            <section className="space-y-1.5">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#101A35] border-b border-slate-200 pb-1">
                Languages
              </h3>
              <ul className="space-y-0.5 text-[10.5px] text-slate-700">
                {data.languages.map((l) => (
                  <li key={l.id}>
                    {l.name} {l.proficiency ? `(${l.proficiency})` : ''}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

import React from 'react';
import {
  getResumeDisplayData,
  EducationList,
  ProjectsList,
  ExperienceList,
  GroupedSkills,
  CredentialsAndExtras,
} from './SectionBlocks.jsx';

export function FresherTemplate({ resume }) {
  const data = getResumeDisplayData(resume);

  return (
    <div className="a4-paper font-sans text-slate-800 px-10 py-8 space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#7548F5] pb-3.5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950">
            {data.personal.fullName || 'Your Name'}
          </h1>
          {data.personal.professionalTitle && (
            <p className="text-sm font-semibold text-[#7548F5]">
              {data.personal.professionalTitle}
            </p>
          )}
        </div>
        {data.contactItems.length > 0 && (
          <div className="text-right text-[10px] text-slate-600 space-y-0.5">
            {data.contactItems.map((c, idx) => (
              <p key={idx}>{c}</p>
            ))}
          </div>
        )}
      </header>

      {data.summaryBody && (
        <section className="rounded-lg bg-slate-50 border border-[#7548F5]/25 p-3.5 space-y-1">
          <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-[#7548F5]">
            Career Objective
          </h3>
          <p className="text-[11px] text-slate-700 leading-relaxed">{data.summaryBody}</p>
        </section>
      )}

      {data.skills.length > 0 && (
        <section className="space-y-1.5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
            Skills &amp; Competencies
          </h3>
          <GroupedSkills skills={data.skills} />
        </section>
      )}

      {data.projects.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
            Projects
          </h3>
          <ProjectsList projects={data.projects} accentColor="#7548F5" />
        </section>
      )}

      {data.experience.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
            Internships &amp; Training
          </h3>
          <ExperienceList experience={data.experience} accentColor="#7548F5" category={data.category} />
        </section>
      )}

      {data.education.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
            Education
          </h3>
          <EducationList education={data.education} accentColor="#7548F5" />
        </section>
      )}

      <CredentialsAndExtras data={data} />
    </div>
  );
}

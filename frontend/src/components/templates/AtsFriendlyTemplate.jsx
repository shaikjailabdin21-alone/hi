import React from 'react';
import {
  getResumeDisplayData,
  ExperienceList,
  EducationList,
  ProjectsList,
  GroupedSkills,
  CredentialsAndExtras,
} from './SectionBlocks.jsx';

export function AtsFriendlyTemplate({ resume }) {
  const data = getResumeDisplayData(resume);

  return (
    <div className="a4-paper font-sans text-slate-900 px-10 py-9 space-y-4">
      <header className="border-b-2 border-slate-900 pb-3 space-y-1">
        <h1 className="text-2xl font-bold text-slate-950">
          {data.personal.fullName || 'Your Name'}
        </h1>
        {data.personal.professionalTitle && (
          <p className="text-sm font-semibold text-slate-800">
            {data.personal.professionalTitle}
          </p>
        )}
        {data.contactItems.length > 0 && (
          <p className="text-[10.5px] text-slate-700">
            {data.contactItems.join(' | ')}
          </p>
        )}
      </header>

      {data.summaryBody && (
        <section className="space-y-1">
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-950 border-b border-slate-300 pb-0.5">
            Summary
          </h3>
          <p className="text-[11px] text-slate-800 leading-relaxed">{data.summaryBody}</p>
        </section>
      )}

      {data.skills.length > 0 && (
        <section className="space-y-1">
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-950 border-b border-slate-300 pb-0.5">
            Skills
          </h3>
          <GroupedSkills skills={data.skills} variant="plain" />
        </section>
      )}

      {data.experience.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-950 border-b border-slate-300 pb-0.5">
            Work Experience
          </h3>
          <ExperienceList experience={data.experience} accentColor="#111827" category={data.category} />
        </section>
      )}

      {data.projects.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-950 border-b border-slate-300 pb-0.5">
            Projects
          </h3>
          <ProjectsList projects={data.projects} accentColor="#111827" />
        </section>
      )}

      {data.education.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-950 border-b border-slate-300 pb-0.5">
            Education
          </h3>
          <EducationList education={data.education} accentColor="#111827" />
        </section>
      )}

      <CredentialsAndExtras data={data} />
    </div>
  );
}

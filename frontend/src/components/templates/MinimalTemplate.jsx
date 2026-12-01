import React from 'react';
import {
  getResumeDisplayData,
  ExperienceList,
  EducationList,
  ProjectsList,
  GroupedSkills,
  CredentialsAndExtras,
} from './SectionBlocks.jsx';

export function MinimalTemplate({ resume }) {
  const data = getResumeDisplayData(resume);

  return (
    <div className="a4-paper font-sans text-slate-800 px-11 py-10 space-y-5">
      <header className="space-y-1.5 pb-4 border-b border-slate-300">
        <h1 className="text-2xl font-light tracking-wide text-slate-950 uppercase">
          {data.personal.fullName || 'Your Name'}
        </h1>
        {data.personal.professionalTitle && (
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            {data.personal.professionalTitle}
          </p>
        )}
        {data.contactItems.length > 0 && (
          <p className="text-[10.5px] text-slate-500 pt-1">
            {data.contactItems.join('  /  ')}
          </p>
        )}
      </header>

      {data.summaryBody && (
        <section className="space-y-1">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
            Summary
          </h3>
          <p className="text-[11px] text-slate-700 leading-relaxed">{data.summaryBody}</p>
        </section>
      )}

      {data.experience.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 border-b border-slate-100 pb-1">
            Experience
          </h3>
          <ExperienceList experience={data.experience} accentColor="#334155" category={data.category} />
        </section>
      )}

      {data.projects.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 border-b border-slate-100 pb-1">
            Projects
          </h3>
          <ProjectsList projects={data.projects} accentColor="#334155" />
        </section>
      )}

      {data.education.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 border-b border-slate-100 pb-1">
            Education
          </h3>
          <EducationList education={data.education} accentColor="#334155" />
        </section>
      )}

      {data.skills.length > 0 && (
        <section className="space-y-1.5">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 border-b border-slate-100 pb-1">
            Skills
          </h3>
          <GroupedSkills skills={data.skills} variant="plain" />
        </section>
      )}

      <CredentialsAndExtras data={data} />
    </div>
  );
}

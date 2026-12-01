import React from 'react';
import {
  getResumeDisplayData,
  ExperienceList,
  ProjectsList,
  EducationList,
  GroupedSkills,
  CredentialsAndExtras,
} from './SectionBlocks.jsx';

export function TechnicalTemplate({ resume }) {
  const data = getResumeDisplayData(resume);

  return (
    <div className="a4-paper font-sans text-slate-800 px-10 py-8 space-y-4">
      <header className="border-b-2 border-[#0891B2] pb-3.5 space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-bold text-slate-950 font-mono tracking-tight">
            {data.personal.fullName || 'Your Name'}
          </h1>
          {data.personal.professionalTitle && (
            <span className="font-mono text-xs font-semibold text-[#0891B2]">
              // {data.personal.professionalTitle}
            </span>
          )}
        </div>
        {data.contactItems.length > 0 && (
          <p className="font-mono text-[10px] text-slate-600">
            {data.contactItems.join('  |  ')}
          </p>
        )}
      </header>

      {data.summaryBody && (
        <section className="space-y-1">
          <h3 className="font-mono text-[11px] font-bold uppercase text-[#0891B2]">
            01 // Technical Summary
          </h3>
          <p className="text-[11px] text-slate-700 leading-relaxed">{data.summaryBody}</p>
        </section>
      )}

      {data.skills.length > 0 && (
        <section className="space-y-1.5">
          <h3 className="font-mono text-[11px] font-bold uppercase text-[#0891B2]">
            02 // Technical Stack
          </h3>
          <GroupedSkills skills={data.skills} variant="plain" />
        </section>
      )}

      {data.experience.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-mono text-[11px] font-bold uppercase text-[#0891B2]">
            03 // Engineering Experience
          </h3>
          <ExperienceList experience={data.experience} accentColor="#0891B2" category={data.category} />
        </section>
      )}

      {data.projects.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-mono text-[11px] font-bold uppercase text-[#0891B2]">
            04 // Systems &amp; Projects
          </h3>
          <ProjectsList projects={data.projects} accentColor="#0891B2" monoTags />
        </section>
      )}

      {data.education.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-mono text-[11px] font-bold uppercase text-[#0891B2]">
            05 // Education
          </h3>
          <EducationList education={data.education} accentColor="#0891B2" />
        </section>
      )}

      <CredentialsAndExtras data={data} />
    </div>
  );
}

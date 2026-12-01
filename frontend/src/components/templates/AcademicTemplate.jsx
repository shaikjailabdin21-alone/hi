import React from 'react';
import {
  getResumeDisplayData,
  EducationList,
  ExperienceList,
  ProjectsList,
  GroupedSkills,
  CredentialsAndExtras,
} from './SectionBlocks.jsx';

export function AcademicTemplate({ resume }) {
  const data = getResumeDisplayData(resume);

  return (
    <div className="a4-paper font-serif text-slate-900 px-11 py-9 space-y-4">
      <header className="text-center border-b border-slate-400 pb-3.5 space-y-1">
        <h1 className="text-2xl font-bold text-slate-950">
          {data.personal.fullName || 'Your Name'}
        </h1>
        {data.personal.professionalTitle && (
          <p className="text-sm text-slate-700 italic">{data.personal.professionalTitle}</p>
        )}
        {data.contactItems.length > 0 && (
          <p className="font-sans text-[10px] text-slate-600">
            {data.contactItems.join('  •  ')}
          </p>
        )}
      </header>

      {data.summaryBody && (
        <section className="space-y-1 font-sans">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-0.5">
            Teaching &amp; Research Statement
          </h3>
          <p className="text-[11px] text-slate-700 leading-relaxed">{data.summaryBody}</p>
        </section>
      )}

      {data.education.length > 0 && (
        <section className="space-y-2 font-sans">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-0.5">
            Educational Qualifications
          </h3>
          <EducationList education={data.education} accentColor="#334155" />
        </section>
      )}

      {data.experience.length > 0 && (
        <section className="space-y-2 font-sans">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-0.5">
            Teaching &amp; Academic Appointments
          </h3>
          <ExperienceList experience={data.experience} accentColor="#334155" category={data.category} />
        </section>
      )}

      {data.projects.length > 0 && (
        <section className="space-y-2 font-sans">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-0.5">
            Research &amp; Curriculum Initiatives
          </h3>
          <ProjectsList projects={data.projects} accentColor="#334155" />
        </section>
      )}

      {data.skills.length > 0 && (
        <section className="space-y-1.5 font-sans">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-0.5">
            Methodologies &amp; Subject Expertise
          </h3>
          <GroupedSkills skills={data.skills} variant="plain" />
        </section>
      )}

      <div className="font-sans">
        <CredentialsAndExtras data={data} />
      </div>
    </div>
  );
}

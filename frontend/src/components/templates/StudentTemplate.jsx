import React from 'react';
import {
  getResumeDisplayData,
  EducationList,
  ProjectsList,
  ExperienceList,
  GroupedSkills,
  CredentialsAndExtras,
} from './SectionBlocks.jsx';

export function StudentTemplate({ resume }) {
  const data = getResumeDisplayData(resume);

  return (
    <div className="a4-paper font-sans text-slate-800 px-10 py-8 space-y-4">
      <header className="border-l-4 border-[#0284C7] pl-4 pb-2">
        <h1 className="text-2xl font-extrabold text-slate-950">
          {data.personal.fullName || 'Your Name'}
        </h1>
        {data.personal.professionalTitle && (
          <p className="text-xs font-semibold text-[#0284C7] mt-0.5">
            {data.personal.professionalTitle}
          </p>
        )}
        {data.contactItems.length > 0 && (
          <p className="text-[10.5px] text-slate-600 mt-1.5">
            {data.contactItems.join('  |  ')}
          </p>
        )}
      </header>

      {data.summaryBody && (
        <section className="space-y-1">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7] border-b border-sky-100 pb-1">
            Academic Objective
          </h3>
          <p className="text-[11px] text-slate-700 leading-relaxed">{data.summaryBody}</p>
        </section>
      )}

      {/* Education First */}
      {data.education.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7] border-b border-sky-100 pb-1">
            Education &amp; Academic Standing
          </h3>
          <EducationList education={data.education} accentColor="#0284C7" />
        </section>
      )}

      {data.projects.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7] border-b border-sky-100 pb-1">
            Academic Projects
          </h3>
          <ProjectsList projects={data.projects} accentColor="#0284C7" />
        </section>
      )}

      {data.experience.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7] border-b border-sky-100 pb-1">
            Internships &amp; Campus Roles
          </h3>
          <ExperienceList experience={data.experience} accentColor="#0284C7" category={data.category} />
        </section>
      )}

      {data.skills.length > 0 && (
        <section className="space-y-1.5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7] border-b border-sky-100 pb-1">
            Technical &amp; Core Skills
          </h3>
          <GroupedSkills skills={data.skills} />
        </section>
      )}

      <CredentialsAndExtras data={data} />
    </div>
  );
}

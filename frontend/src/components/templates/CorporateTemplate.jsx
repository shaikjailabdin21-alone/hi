import React from 'react';
import {
  getResumeDisplayData,
  ExperienceList,
  EducationList,
  ProjectsList,
  GroupedSkills,
  CredentialsAndExtras,
} from './SectionBlocks.jsx';

export function CorporateTemplate({ resume }) {
  const data = getResumeDisplayData(resume);

  return (
    <div className="a4-paper font-sans text-slate-800">
      <header className="bg-[#1E3A8A] text-white px-10 py-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {data.personal.fullName || 'Your Name'}
          </h1>
          {data.personal.professionalTitle && (
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-200 mt-1">
              {data.personal.professionalTitle}
            </p>
          )}
        </div>
        {data.contactItems.length > 0 && (
          <div className="text-right text-[10.5px] text-blue-100 space-y-0.5">
            {data.contactItems.slice(0, 4).map((c, i) => (
              <p key={i}>{c}</p>
            ))}
          </div>
        )}
      </header>

      <div className="px-10 py-6 space-y-5">
        {data.summaryBody && (
          <section className="space-y-1.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-[#1E3A8A] px-2.5 py-1 border-l-4 border-[#1E3A8A]">
              Executive Summary
            </h3>
            <p className="text-[11px] text-slate-700 leading-relaxed">{data.summaryBody}</p>
          </section>
        )}

        {data.experience.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-[#1E3A8A] px-2.5 py-1 border-l-4 border-[#1E3A8A]">
              Professional Experience
            </h3>
            <ExperienceList experience={data.experience} accentColor="#1E3A8A" category={data.category} />
          </section>
        )}

        {data.education.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-[#1E3A8A] px-2.5 py-1 border-l-4 border-[#1E3A8A]">
              Education
            </h3>
            <EducationList education={data.education} accentColor="#1E3A8A" />
          </section>
        )}

        {data.projects.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-[#1E3A8A] px-2.5 py-1 border-l-4 border-[#1E3A8A]">
              Key Initiatives &amp; Projects
            </h3>
            <ProjectsList projects={data.projects} accentColor="#1E3A8A" />
          </section>
        )}

        {data.skills.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-[#1E3A8A] px-2.5 py-1 border-l-4 border-[#1E3A8A]">
              Core Competencies
            </h3>
            <GroupedSkills skills={data.skills} />
          </section>
        )}

        <CredentialsAndExtras data={data} />
      </div>
    </div>
  );
}

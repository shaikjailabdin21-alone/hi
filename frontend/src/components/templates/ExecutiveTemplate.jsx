import React from 'react';
import {
  getResumeDisplayData,
  ExperienceList,
  EducationList,
  ProjectsList,
  GroupedSkills,
  CredentialsAndExtras,
} from './SectionBlocks.jsx';

export function ExecutiveTemplate({ resume }) {
  const data = getResumeDisplayData(resume);

  return (
    <div className="a4-paper font-serif text-slate-900 px-11 py-9 space-y-5">
      <header className="text-center border-b-2 border-slate-900 pb-4 space-y-1.5">
        <h1 className="text-2xl font-bold tracking-wide text-slate-950">
          {data.personal.fullName || 'Your Name'}
        </h1>
        {data.personal.professionalTitle && (
          <p className="text-sm italic text-[#4338CA] font-medium">
            {data.personal.professionalTitle}
          </p>
        )}
        {data.contactItems.length > 0 && (
          <p className="font-sans text-[10.5px] text-slate-600 pt-1">
            {data.contactItems.join('  •  ')}
          </p>
        )}
      </header>

      {data.summaryBody && (
        <section className="space-y-1.5">
          <h3 className="font-sans text-[11px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5">
            Executive Profile
          </h3>
          {data.summary.headline && (
            <p className="font-sans text-[11.5px] font-bold text-slate-900">{data.summary.headline}</p>
          )}
          <p className="font-sans text-[11px] text-slate-700 leading-relaxed">{data.summaryBody}</p>
        </section>
      )}

      {data.experience.length > 0 && (
        <section className="space-y-2 font-sans">
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5">
            Leadership &amp; Career Experience
          </h3>
          <ExperienceList experience={data.experience} accentColor="#4338CA" category={data.category} />
        </section>
      )}

      {data.achievements.length > 0 && (
        <section className="space-y-1.5 font-sans">
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5">
            Key Executive Achievements
          </h3>
          <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-700">
            {data.achievements.map((a) => (
              <li key={a.id}>
                <strong>{a.title}</strong>
                {a.description ? ` — ${a.description}` : ''}
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.education.length > 0 && (
        <section className="space-y-2 font-sans">
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5">
            Education
          </h3>
          <EducationList education={data.education} accentColor="#4338CA" />
        </section>
      )}

      {data.projects.length > 0 && (
        <section className="space-y-2 font-sans">
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5">
            Strategic Initiatives
          </h3>
          <ProjectsList projects={data.projects} accentColor="#4338CA" />
        </section>
      )}

      {data.skills.length > 0 && (
        <section className="space-y-1.5 font-sans">
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-900 border-b border-slate-300 pb-0.5">
            Boardroom &amp; Domain Expertise
          </h3>
          <GroupedSkills skills={data.skills} variant="plain" />
        </section>
      )}

      <div className="font-sans">
        <CredentialsAndExtras
          data={{ ...data, achievements: [] }}
        />
      </div>
    </div>
  );
}

import React from 'react';

export function getResumeDisplayData(resume) {
  const p = resume?.personalInformation || {};
  const s = resume?.summary || {};
  const summaryBody = s.description?.trim() || s.careerObjective?.trim() || p.profileSummary?.trim() || '';
  const contactItems = [p.email, p.phone, p.location, p.linkedin, p.github, p.website].filter(
    (v) => v && String(v).trim()
  );

  return {
    personal: p,
    summary: s,
    summaryBody,
    contactItems,
    education: resume?.education || [],
    experience: resume?.experience || [],
    projects: resume?.projects || [],
    skills: resume?.skills || [],
    certifications: resume?.certifications || [],
    achievements: resume?.achievements || [],
    languages: resume?.languages || [],
    additionalSections: resume?.additionalSections || [],
    category: resume?.category || 'custom',
  };
}

export function splitLines(text = '') {
  return String(text || '')
    .split('\n')
    .map((line) => line.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean);
}

export function ExperienceList({ experience, accentColor = '#1E293B', category = 'custom' }) {
  if (!experience?.length) return null;
  return (
    <div className="space-y-3.5">
      {experience.map((exp) => {
        const dates = [exp.startDate, exp.current ? 'Present' : exp.endDate]
          .filter(Boolean)
          .join(' – ');
        const bullets = splitLines(exp.responsibilities);
        return (
          <div key={exp.id} className="space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="text-[12.5px] font-bold text-slate-900">
                {exp.jobTitle || 'Role'}
                {exp.company ? <span className="font-semibold" style={{ color: accentColor }}> · {exp.company}</span> : null}
              </h4>
              {dates && <span className="text-[10.5px] font-medium text-slate-500">{dates}</span>}
            </div>
            {(exp.employmentType || exp.location) && (
              <p className="text-[10.5px] text-slate-500">
                {[exp.employmentType, exp.location].filter(Boolean).join(' · ')}
              </p>
            )}
            {exp.teachingSubjects && (
              <p className="text-[11px] text-slate-700">
                <strong>Subjects:</strong> {exp.teachingSubjects}
              </p>
            )}
            {exp.teachingMethods && (
              <p className="text-[11px] text-slate-700">
                <strong>Pedagogy:</strong> {exp.teachingMethods}
              </p>
            )}
            {bullets.length > 0 && (
              <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700 leading-relaxed">
                {bullets.map((b, i) => (
                  <li key={`${exp.id}_b_${i}`}>{b}</li>
                ))}
              </ul>
            )}
            {exp.achievements && (
              <p className="text-[11px] text-slate-800">
                <strong>Key Achievements:</strong> {exp.achievements}
              </p>
            )}
            {(exp.businessImpact || category === 'data-analyst') && exp.businessImpact && (
              <p className="text-[11px] text-slate-800">
                <strong>Business Impact:</strong> {exp.businessImpact}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function EducationList({ education, accentColor = '#1E293B' }) {
  if (!education?.length) return null;
  return (
    <div className="space-y-2.5">
      {education.map((edu) => {
        const dates = [edu.startDate, edu.current ? 'Present' : edu.endDate]
          .filter(Boolean)
          .join(' – ');
        return (
          <div key={edu.id} className="space-y-0.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="text-[12px] font-bold text-slate-900">
                {edu.institution || 'Institution'}
              </h4>
              {dates && <span className="text-[10.5px] text-slate-500">{dates}</span>}
            </div>
            <p className="text-[11px] font-medium" style={{ color: accentColor }}>
              {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(' in ')}
              {edu.grade ? ` · Grade/GPA: ${edu.grade}` : ''}
            </p>
            {edu.description && (
              <p className="text-[10.5px] text-slate-600 leading-relaxed">{edu.description}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ProjectsList({ projects, accentColor = '#1E293B', monoTags = false }) {
  if (!projects?.length) return null;
  return (
    <div className="space-y-3">
      {projects.map((proj) => (
        <div key={proj.id} className="space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-[12px] font-bold text-slate-900">
              {proj.name || 'Project'}
              {proj.role ? <span className="font-normal text-slate-600"> — {proj.role}</span> : null}
            </h4>
            {proj.url && (
              <span className="text-[10px] underline text-slate-500 break-all">{proj.url}</span>
            )}
          </div>
          {proj.technologies?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {proj.technologies.map((tech, idx) => (
                <span
                  key={`${proj.id}_t_${idx}`}
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 ${
                    monoTags ? 'font-mono' : ''
                  }`}
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
          {proj.description && (
            <p className="text-[11px] text-slate-700 leading-relaxed">{proj.description}</p>
          )}
          {proj.contributions && (
            <p className="text-[11px] text-slate-700">
              <strong style={{ color: accentColor }}>Contributions:</strong> {proj.contributions}
            </p>
          )}
          {proj.metrics && (
            <p className="text-[10.5px] text-slate-600 italic">Outcome: {proj.metrics}</p>
          )}
        </div>
      ))}
    </div>
  );
}

export function GroupedSkills({ skills, variant = 'pills' }) {
  if (!skills?.length) return null;

  if (variant === 'plain') {
    const grouped = skills.reduce((acc, s) => {
      const key = s.category || 'technical';
      if (!acc[key]) acc[key] = [];
      acc[key].push(s.name);
      return acc;
    }, {});

    return (
      <div className="space-y-1 text-[11px] text-slate-700">
        {Object.entries(grouped).map(([cat, names]) => (
          <p key={cat}>
            <strong className="text-slate-900 capitalize">{cat.replace(/_/g, ' ')}:</strong>{' '}
            {names.join(', ')}
          </p>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {skills.map((skill) => (
        <span
          key={skill.id}
          className={`px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-800 border border-slate-200 ${
            variant === 'mono' ? 'font-mono' : ''
          }`}
        >
          {skill.name}
        </span>
      ))}
    </div>
  );
}

export function CredentialsAndExtras({ data }) {
  return (
    <>
      {data.certifications?.length > 0 && (
        <section className="space-y-1.5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
            Certifications
          </h3>
          <ul className="space-y-1 text-[11px] text-slate-700">
            {data.certifications.map((c) => (
              <li key={c.id}>
                <strong className="text-slate-900">{c.name}</strong>
                {c.issuer ? ` · ${c.issuer}` : ''}
                {c.issueDate ? ` (${c.issueDate})` : ''}
                {c.credentialId ? ` · ID: ${c.credentialId}` : ''}
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.achievements?.length > 0 && (
        <section className="space-y-1.5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
            Achievements
          </h3>
          <ul className="space-y-1 text-[11px] text-slate-700">
            {data.achievements.map((a) => (
              <li key={a.id}>
                <strong className="text-slate-900">{a.title}</strong>
                {a.date ? ` (${a.date})` : ''}
                {a.description ? ` — ${a.description}` : ''}
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.languages?.length > 0 && (
        <section className="space-y-1">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
            Languages
          </h3>
          <p className="text-[11px] text-slate-700">
            {data.languages
              .map((l) => (l.proficiency ? `${l.name} (${l.proficiency})` : l.name))
              .join('  •  ')}
          </p>
        </section>
      )}

      {data.additionalSections?.length > 0 &&
        data.additionalSections.map((sec) => (
          <section key={sec.id} className="space-y-1">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
              {sec.title || sec.type?.replace(/_/g, ' ') || 'Additional'}
            </h3>
            {(sec.subtitle || sec.organization || sec.date) && (
              <p className="text-[11px] font-semibold text-slate-800">
                {[sec.subtitle, sec.organization, sec.date].filter(Boolean).join(' · ')}
              </p>
            )}
            {sec.description && <p className="text-[11px] text-slate-700">{sec.description}</p>}
            {sec.items?.length > 0 && (
              <p className="text-[11px] text-slate-700">{sec.items.join(' • ')}</p>
            )}
          </section>
        ))}
    </>
  );
}

import React, { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../api.js';
import { ADDITIONAL_GROUPS, groupSkillsByCategory, normalizeResumeData } from '../utils/resumeModel.js';

export function AuthenticatedImage({ src, alt = 'Profile portrait', className = '' }) {
  const resolved = resolveMediaUrl(src);
  const [displaySrc, setDisplaySrc] = useState(resolved);

  useEffect(() => {
    setDisplaySrc(resolved);
    let revokedUrl = null;
    let active = true;

    if (!resolved || /^data:image\/|^blob:/i.test(resolved)) {
      return undefined;
    }

    // Fetch with credentials so owner-scoped /api/uploads/profile-image/:token renders
    // cleanly across cross-origin Netlify/Render deployments and strict browsers.
    if (resolved.includes('/uploads/profile-image/')) {
      fetch(resolved, { credentials: 'include' })
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => {
          if (!active || !blob) return;
          revokedUrl = URL.createObjectURL(blob);
          setDisplaySrc(revokedUrl);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [resolved]);

  if (!displaySrc) return null;
  return <img src={displaySrc} alt={alt} className={className} crossOrigin="use-credentials" />;
}

export default function ResumePaper({ resume, template }) {
  const data = normalizeResumeData(resume);
  const p = data.personalInformation;
  const tpl = template || data.selectedTemplate || data.templateId || 'modern';
  const skillGroups = groupSkillsByCategory(data.skills);

  const contactLine = [p.email, p.phone, p.location].filter(Boolean).join('  ·  ');
  const linksLine = [p.linkedin, p.github, p.website].filter(Boolean).join('  ·  ');
  const summaryText = data.summary || p.summary || '';

  return (
    <article className={`resume-paper template-${tpl}`}>
      <header className={`paper-header ${data.profileImage ? 'has-photo' : ''}`}>
        {data.profileImage && (
          <div className="paper-avatar-wrap">
            <AuthenticatedImage src={data.profileImage} alt={p.fullName || 'Profile'} className="paper-avatar" />
          </div>
        )}
        <div className="paper-head-text">
          <h2>{p.fullName || 'Your name'}</h2>
          <p>{p.professionalTitle || 'Professional title'}</p>
          <div className="paper-contact">{contactLine || 'Email  ·  Phone  ·  Location'}</div>
          {linksLine && <div className="paper-links">{linksLine}</div>}
        </div>
      </header>

      {summaryText && (
        <section className="paper-section">
          <h3>PROFESSIONAL SUMMARY</h3>
          <p>{summaryText}</p>
        </section>
      )}

      {data.experience.length > 0 && (
        <section className="paper-section">
          <h3>WORK EXPERIENCE</h3>
          {data.experience.map((e, i) => (
            <div className="paper-entry" key={i}>
              <div>
                <b>
                  {e.jobTitle || e.title || 'Role title'}
                  {e.employmentType ? ` · ${e.employmentType}` : ''}
                </b>
                <span>{[e.startDate || 'Start', e.endDate || 'Present'].filter(Boolean).join(' – ')}</span>
              </div>
              <i>{e.company || 'Company'}</i>
              {(e.responsibilities || e.description) && <p>{e.responsibilities || e.description}</p>}
              {e.achievements && <p className="paper-subnote">Achievements: {e.achievements}</p>}
            </div>
          ))}
        </section>
      )}

      {data.education.length > 0 && (
        <section className="paper-section">
          <h3>EDUCATION</h3>
          {data.education.map((e, i) => {
            const dept = e.department || e.fieldOfStudy;
            const dates = [e.startYear || e.startDate, e.endYear || e.endDate].filter(Boolean).join(' – ');
            return (
              <div className="paper-entry" key={i}>
                <div>
                  <b>
                    {e.degree || 'Degree'}
                    {dept ? ` — ${dept}` : ''}
                  </b>
                  <span>{dates}</span>
                </div>
                <i>
                  {e.institution || 'Institution'}
                  {e.grade ? ` · ${e.grade}` : ''}
                </i>
                {e.description && <p>{e.description}</p>}
              </div>
            );
          })}
        </section>
      )}

      {skillGroups.length > 0 && (
        <section className="paper-section">
          <h3>TECHNICAL SKILLS</h3>
          <div className="paper-skill-groups">
            {skillGroups.map((group) => (
              <div className="paper-skill-row" key={group.category}>
                <strong>{group.category}:</strong> <span>{group.items.join(', ')}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.projects.length > 0 && (
        <section className="paper-section">
          <h3>PROJECTS</h3>
          {data.projects.map((x, i) => (
            <div className="paper-entry" key={i}>
              <div>
                <b>{x.name || 'Project'}</b>
                <span>{[x.projectUrl || x.url, x.githubUrl].filter(Boolean).join(' · ')}</span>
              </div>
              {x.technologies && <i>{x.technologies}</i>}
              {x.description && <p>{x.description}</p>}
              {x.contributions && <p className="paper-subnote">Key contributions: {x.contributions}</p>}
            </div>
          ))}
        </section>
      )}

      {data.certifications.length > 0 && (
        <section className="paper-section">
          <h3>CERTIFICATIONS</h3>
          {data.certifications.map((x, i) => (
            <div className="paper-entry" key={i}>
              <div>
                <b>{x.name || 'Certification'}</b>
                <span>{x.issueDate || ''}</span>
              </div>
              <i>
                {x.organization}
                {x.credentialId ? ` · ID: ${x.credentialId}` : ''}
              </i>
              {(x.credentialUrl || x.url) && <p className="paper-subnote">{x.credentialUrl || x.url}</p>}
            </div>
          ))}
        </section>
      )}

      {ADDITIONAL_GROUPS.some((g) => (data.additionalInformation[g.key] || []).length > 0) && (
        <section className="paper-section">
          <h3>ADDITIONAL INFORMATION</h3>
          <div className="paper-skill-groups">
            {ADDITIONAL_GROUPS.map((g) => {
              const items = data.additionalInformation[g.key] || [];
              if (!items.length) return null;
              return (
                <div className="paper-skill-row" key={g.key}>
                  <strong>{g.label}:</strong> <span>{items.join(' · ')}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
}

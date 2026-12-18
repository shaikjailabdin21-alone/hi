import React, { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../api.js';
import { ADDITIONAL_GROUPS, groupSkillsByCategory, normalizeResumeData, resolvePurpose } from '../utils/resumeModel.js';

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

function ResumePaper({ resume, template }) {
  const data = normalizeResumeData(resume);
  const p = data.personalInformation;
  const tpl = template || data.selectedTemplate || data.templateId || 'modern';
  const purpose = resolvePurpose(data.resumePurpose || data.category);
  const skillGroups = groupSkillsByCategory(data.skills);

  const contactItems = [p.email, p.phone, p.location].filter(Boolean);
  const linkItems = [p.linkedin, p.github, p.website].filter(Boolean);
  const summaryText = data.summary || p.summary || '';
  const summaryHeading =
    purpose.summaryLabel === 'Career Objective'
      ? 'CAREER OBJECTIVE'
      : purpose.summaryLabel === 'Academic Statement'
        ? 'ACADEMIC STATEMENT'
        : 'PROFESSIONAL SUMMARY';

  const summaryBlock = summaryText ? (
    <section className="paper-section paper-summary-block" key="summary">
      <h3>{summaryHeading}</h3>
      <p>{summaryText}</p>
    </section>
  ) : null;

  const experienceBlock = data.experience.length > 0 ? (
    <section className="paper-section" key="experience">
      <h3>{purpose.id === 'academic' ? 'TEACHING & RESEARCH EXPERIENCE' : 'WORK EXPERIENCE'}</h3>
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
  ) : null;

  const educationBlock = data.education.length > 0 ? (
    <section className="paper-section" key="education">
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
  ) : null;

  const skillsBlock = skillGroups.length > 0 ? (
    <section className="paper-section" key="skills">
      <h3>TECHNICAL SKILLS</h3>
      <div className="paper-skill-groups">
        {skillGroups.map((group) => (
          <div className="paper-skill-row" key={group.category}>
            <strong>{group.category}:</strong> <span>{group.items.join(', ')}</span>
          </div>
        ))}
      </div>
    </section>
  ) : null;

  const projectsBlock = data.projects.length > 0 ? (
    <section className="paper-section" key="projects">
      <h3>{purpose.id === 'student' ? 'ACADEMIC PROJECTS' : purpose.id === 'academic' ? 'PUBLICATIONS & RESEARCH' : 'PROJECTS'}</h3>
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
  ) : null;

  const certsBlock = data.certifications.length > 0 ? (
    <section className="paper-section" key="certs">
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
  ) : null;

  const activeAdditional = ADDITIONAL_GROUPS.filter((g) => (data.additionalInformation[g.key] || []).length > 0);
  const additionalBlock = activeAdditional.length > 0 ? (
    <section className="paper-section" key="additional">
      <h3>ADDITIONAL INFORMATION</h3>
      <div className="paper-skill-groups">
        {activeAdditional.map((g) => (
          <div className="paper-skill-row" key={g.key}>
            <strong>{g.label}:</strong> <span>{(data.additionalInformation[g.key] || []).join(' · ')}</span>
          </div>
        ))}
      </div>
    </section>
  ) : null;

  // Distinct two-column sidebar templates (`creative` & `fresher`)
  if (tpl === 'creative' || tpl === 'fresher') {
    const railAdditional = ADDITIONAL_GROUPS.filter((g) =>
      ['languages', 'interests'].includes(g.key) && (data.additionalInformation[g.key] || []).length > 0
    );
    const mainAdditional = ADDITIONAL_GROUPS.filter((g) =>
      !['languages', 'interests'].includes(g.key) && (data.additionalInformation[g.key] || []).length > 0
    );

    return (
      <article className={`resume-paper template-${tpl} layout-sidebar`}>
        <aside className="paper-sidebar">
          {data.profileImage && (
            <div className="paper-sidebar-photo">
              <AuthenticatedImage src={data.profileImage} alt={p.fullName || 'Profile'} className="paper-avatar" />
            </div>
          )}

          <div className="sidebar-block">
            <h4>CONTACT</h4>
            {(contactItems.length ? contactItems : ['Email', 'Phone', 'Location']).map((line) => (
              <p key={line}>{line}</p>
            ))}
            {linkItems.map((url) => (
              <p key={url}>{url}</p>
            ))}
          </div>

          {skillGroups.length > 0 && (
            <div className="sidebar-block">
              <h4>SKILLS</h4>
              {skillGroups.map((g) => (
                <div className="sidebar-skill-group" key={g.category}>
                  <b>{g.category}</b>
                  <span>{g.items.join(', ')}</span>
                </div>
              ))}
            </div>
          )}

          {railAdditional.map((g) => (
            <div className="sidebar-block" key={g.key}>
              <h4>{g.label.toUpperCase()}</h4>
              <p>{(data.additionalInformation[g.key] || []).join(' · ')}</p>
            </div>
          ))}
        </aside>

        <div className="paper-main-col">
          <header className="paper-header sidebar-main-header">
            <h2>{p.fullName || 'Your name'}</h2>
            <p>{p.professionalTitle || 'Professional title'}</p>
          </header>

          {summaryBlock}
          {tpl === 'fresher' ? (
            <>
              {educationBlock}
              {projectsBlock}
              {experienceBlock}
              {certsBlock}
            </>
          ) : (
            <>
              {experienceBlock}
              {projectsBlock}
              {educationBlock}
              {certsBlock}
            </>
          )}

          {mainAdditional.length > 0 && (
            <section className="paper-section">
              <h3>ADDITIONAL INFORMATION</h3>
              <div className="paper-skill-groups">
                {mainAdditional.map((g) => (
                  <div className="paper-skill-row" key={g.key}>
                    <strong>{g.label}:</strong> <span>{(data.additionalInformation[g.key] || []).join(' · ')}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>
    );
  }

  // Purpose-aware / template-aware section ordering for single-column templates
  const educationFirst = ['student', 'internship', 'fresher', 'academic'].includes(purpose.id) || ['student', 'academic'].includes(tpl);
  const skillsFirst = ['software', 'engineering'].includes(purpose.id) || tpl === 'technical';

  const orderedSections = [
    summaryBlock,
    skillsFirst ? skillsBlock : null,
    educationFirst ? educationBlock : experienceBlock,
    educationFirst ? (tpl === 'student' || purpose.id === 'student' ? projectsBlock : experienceBlock) : educationBlock,
    !skillsFirst ? skillsBlock : null,
    !(educationFirst && (tpl === 'student' || purpose.id === 'student')) ? projectsBlock : experienceBlock,
    certsBlock,
    additionalBlock,
  ];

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
          <div className="paper-contact">{contactItems.join('  ·  ') || 'Email  ·  Phone  ·  Location'}</div>
          {linkItems.length > 0 && <div className="paper-links">{linkItems.join('  ·  ')}</div>}
        </div>
      </header>
      {orderedSections}
    </article>
  );
}

export default React.memo(ResumePaper);

import { jsPDF } from 'jspdf';
import { getTemplateMeta } from '../constants/templates.js';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_X = 44;
const MARGIN_TOP = 46;
const MARGIN_BOTTOM = 46;
const CONTENT_WIDTH = A4_WIDTH - MARGIN_X * 2;

function hexToRgb(hex = '#1E293B') {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [30, 41, 59];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getPdfFontFamily(templateId) {
  if (templateId === 'executive' || templateId === 'academic') return 'times';
  if (templateId === 'technical') return 'courier';
  return 'helvetica';
}

export function generateResumePdf(resume, { download = true } = {}) {
  const templateId = resume?.templateId || 'modern-professional';
  const tpl = getTemplateMeta(templateId);
  const accentRgb = hexToRgb(tpl.accentColor);
  const secondaryRgb = hexToRgb(tpl.secondaryColor);
  const fontFamily = getPdfFontFamily(templateId);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
    compress: true,
  });

  let y = MARGIN_TOP;

  function ensureSpace(needed = 24) {
    if (y + needed > A4_HEIGHT - MARGIN_BOTTOM) {
      doc.addPage();
      y = MARGIN_TOP;
      if (templateId === 'creative') {
        doc.setFillColor(...secondaryRgb);
        doc.rect(0, 0, 14, A4_HEIGHT, 'F');
      }
    }
  }

  function drawWrappedLines(
    text,
    {
      x = MARGIN_X,
      maxWidth = CONTENT_WIDTH,
      fontSize = 10,
      lineHeight = 14,
      style = 'normal',
      color = [30, 41, 59],
      font = fontFamily,
    } = {}
  ) {
    if (!text || !String(text).trim()) return;
    doc.setFont(font, style);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text).trim(), maxWidth);
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, x, y);
      y += lineHeight;
    }
  }

  function drawSectionHeading(title) {
    ensureSpace(34);
    y += 8;
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...(templateId === 'ats-friendly' ? [17, 24, 39] : accentRgb));
    doc.text(title.toUpperCase(), MARGIN_X, y);
    y += 5;
    doc.setDrawColor(...(templateId === 'ats-friendly' ? [148, 163, 184] : accentRgb));
    doc.setLineWidth(templateId === 'minimal' ? 0.6 : 1.1);
    doc.line(MARGIN_X, y, A4_WIDTH - MARGIN_X, y);
    y += 13;
  }

  // Creative left vertical strip on page 1
  if (templateId === 'creative') {
    doc.setFillColor(...secondaryRgb);
    doc.rect(0, 0, 14, A4_HEIGHT, 'F');
  }

  const p = resume?.personalInformation || {};
  const fullName = p.fullName?.trim() || 'Untitled Resume';
  const profTitle = p.professionalTitle?.trim() || '';
  const contactParts = [p.email, p.phone, p.location, p.linkedin, p.github, p.website].filter(
    (v) => v && String(v).trim()
  );

  // Header styled per template
  if (templateId === 'corporate' || templateId === 'modern-professional') {
    doc.setFillColor(...secondaryRgb);
    doc.rect(0, 0, A4_WIDTH, 96, 'F');
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(22);
    doc.setTextColor(255, 255, 255);
    doc.text(fullName, MARGIN_X, 42);

    if (profTitle) {
      doc.setFont(fontFamily, 'normal');
      doc.setFontSize(11.5);
      doc.setTextColor(32, 217, 242);
      doc.text(profTitle, MARGIN_X, 60);
    }

    if (contactParts.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(226, 232, 240);
      const contactLine = doc.splitTextToSize(contactParts.join('  |  '), CONTENT_WIDTH);
      doc.text(contactLine[0] || '', MARGIN_X, 78);
    }
    y = 118;
  } else if (templateId === 'executive' || templateId === 'academic') {
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text(fullName, A4_WIDTH / 2, y + 6, { align: 'center' });
    y += 24;

    if (profTitle) {
      doc.setFont(fontFamily, 'italic');
      doc.setFontSize(11.5);
      doc.setTextColor(...accentRgb);
      doc.text(profTitle, A4_WIDTH / 2, y, { align: 'center' });
      y += 16;
    }

    if (contactParts.length > 0) {
      doc.setFont(fontFamily, 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      const lines = doc.splitTextToSize(contactParts.join('  •  '), CONTENT_WIDTH);
      for (const l of lines) {
        doc.text(l, A4_WIDTH / 2, y, { align: 'center' });
        y += 12;
      }
    }
    doc.setDrawColor(...accentRgb);
    doc.setLineWidth(1.2);
    doc.line(MARGIN_X, y + 2, A4_WIDTH - MARGIN_X, y + 2);
    y += 18;
  } else {
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text(fullName, MARGIN_X, y + 6);
    y += 22;

    if (profTitle) {
      doc.setFont(fontFamily, 'bold');
      doc.setFontSize(11.5);
      doc.setTextColor(...accentRgb);
      doc.text(profTitle, MARGIN_X, y);
      y += 16;
    }

    if (contactParts.length > 0) {
      drawWrappedLines(contactParts.join('  |  '), {
        fontSize: 9,
        lineHeight: 13,
        color: [71, 85, 105],
      });
    }
    doc.setDrawColor(...accentRgb);
    doc.setLineWidth(templateId === 'ats-friendly' ? 0.8 : 1.5);
    doc.line(MARGIN_X, y + 2, A4_WIDTH - MARGIN_X, y + 2);
    y += 14;
  }

  // Summary / Objective
  const summaryText =
    resume?.summary?.description ||
    resume?.summary?.careerObjective ||
    p.profileSummary ||
    '';

  if (summaryText.trim()) {
    drawSectionHeading(
      resume?.category === 'fresher' || resume?.category === 'student'
        ? 'Career Objective'
        : 'Professional Summary'
    );
    if (resume?.summary?.headline?.trim()) {
      drawWrappedLines(resume.summary.headline, {
        fontSize: 10.5,
        lineHeight: 14,
        style: 'bold',
        color: [15, 23, 42],
      });
    }
    drawWrappedLines(summaryText, { fontSize: 9.8, lineHeight: 14 });
  }

  const renderEducationSection = () => {
    const education = resume?.education || [];
    if (!education.length) return;
    drawSectionHeading('Education');
    for (const edu of education) {
      ensureSpace(38);
      const titleLine = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(' — ');
      const dateStr = [edu.startDate, edu.current ? 'Present' : edu.endDate]
        .filter(Boolean)
        .join(' – ');

      doc.setFont(fontFamily, 'bold');
      doc.setFontSize(10.2);
      doc.setTextColor(15, 23, 42);
      doc.text(edu.institution || 'Institution', MARGIN_X, y);
      if (dateStr) {
        doc.setFont(fontFamily, 'normal');
        doc.setFontSize(9.2);
        doc.setTextColor(100, 116, 139);
        doc.text(dateStr, A4_WIDTH - MARGIN_X, y, { align: 'right' });
      }
      y += 13;

      if (titleLine || edu.grade) {
        drawWrappedLines([titleLine, edu.grade ? `Grade/GPA: ${edu.grade}` : ''].filter(Boolean).join(' | '), {
          fontSize: 9.5,
          lineHeight: 13,
          style: 'italic',
          color: [51, 65, 85],
        });
      }
      if (edu.description) {
        drawWrappedLines(edu.description, { fontSize: 9.3, lineHeight: 13 });
      }
      y += 4;
    }
  };

  const renderExperienceSection = () => {
    const experience = resume?.experience || [];
    if (!experience.length) return;
    drawSectionHeading(
      resume?.category === 'teacher' || resume?.category === 'professor'
        ? 'Teaching & Academic Experience'
        : 'Work Experience'
    );
    for (const exp of experience) {
      ensureSpace(44);
      const roleHeader = [exp.jobTitle, exp.company].filter(Boolean).join(' · ');
      const dateStr = [exp.startDate, exp.current ? 'Present' : exp.endDate]
        .filter(Boolean)
        .join(' – ');

      doc.setFont(fontFamily, 'bold');
      doc.setFontSize(10.3);
      doc.setTextColor(15, 23, 42);
      doc.text(roleHeader || 'Experience', MARGIN_X, y);

      if (dateStr) {
        doc.setFont(fontFamily, 'normal');
        doc.setFontSize(9.2);
        doc.setTextColor(100, 116, 139);
        doc.text(dateStr, A4_WIDTH - MARGIN_X, y, { align: 'right' });
      }
      y += 13;

      const metaLine = [exp.employmentType, exp.location].filter(Boolean).join(' · ');
      if (metaLine) {
        drawWrappedLines(metaLine, {
          fontSize: 9,
          lineHeight: 12,
          color: [100, 116, 139],
        });
      }

      if (exp.teachingSubjects) {
        drawWrappedLines(`Subjects: ${exp.teachingSubjects}`, {
          fontSize: 9.4,
          lineHeight: 13,
          style: 'bold',
          color: [51, 65, 85],
        });
      }

      if (exp.responsibilities) {
        const bullets = exp.responsibilities
          .split('\n')
          .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
          .filter(Boolean);
        for (const bullet of bullets) {
          drawWrappedLines(`• ${bullet}`, {
            x: MARGIN_X + 6,
            maxWidth: CONTENT_WIDTH - 6,
            fontSize: 9.5,
            lineHeight: 13.5,
          });
        }
      }

      if (exp.achievements) {
        drawWrappedLines(`Key Achievements: ${exp.achievements}`, {
          x: MARGIN_X + 6,
          maxWidth: CONTENT_WIDTH - 6,
          fontSize: 9.4,
          lineHeight: 13.5,
          color: [30, 41, 59],
        });
      }

      if (exp.businessImpact) {
        drawWrappedLines(`Business Impact: ${exp.businessImpact}`, {
          x: MARGIN_X + 6,
          maxWidth: CONTENT_WIDTH - 6,
          fontSize: 9.4,
          lineHeight: 13.5,
          color: [30, 41, 59],
        });
      }

      y += 5;
    }
  };

  const renderProjectsSection = () => {
    const projects = resume?.projects || [];
    if (!projects.length) return;
    drawSectionHeading('Projects');
    for (const proj of projects) {
      ensureSpace(36);
      const header = [proj.name, proj.role].filter(Boolean).join(' — ');
      drawWrappedLines(header || 'Project', {
        fontSize: 10.2,
        lineHeight: 13,
        style: 'bold',
        color: [15, 23, 42],
      });
      if (proj.technologies?.length) {
        drawWrappedLines(`Technologies: ${proj.technologies.join(', ')}`, {
          fontSize: 9,
          lineHeight: 12.5,
          style: 'italic',
          color: accentRgb,
        });
      }
      if (proj.description) {
        drawWrappedLines(proj.description, { fontSize: 9.4, lineHeight: 13.5 });
      }
      if (proj.contributions) {
        drawWrappedLines(`Contributions: ${proj.contributions}`, {
          x: MARGIN_X + 6,
          maxWidth: CONTENT_WIDTH - 6,
          fontSize: 9.3,
          lineHeight: 13,
        });
      }
      if (proj.url) {
        drawWrappedLines(`URL: ${proj.url}`, {
          fontSize: 8.8,
          lineHeight: 12,
          color: [71, 85, 105],
        });
      }
      y += 4;
    }
  };

  const renderSkillsSection = () => {
    const skills = resume?.skills || [];
    if (!skills.length) return;
    drawSectionHeading('Skills');

    const grouped = skills.reduce((acc, item) => {
      const key = item.category || 'technical';
      if (!acc[key]) acc[key] = [];
      acc[key].push(item.name);
      return acc;
    }, {});

    for (const [cat, names] of Object.entries(grouped)) {
      const label = cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      drawWrappedLines(`${label}: ${names.join(', ')}`, {
        fontSize: 9.5,
        lineHeight: 14,
      });
    }
  };

  // Order sections appropriately for Student / Academic vs Experienced
  if (templateId === 'student' || templateId === 'academic' || resume?.category === 'student') {
    renderEducationSection();
    renderExperienceSection();
    renderProjectsSection();
    renderSkillsSection();
  } else {
    renderExperienceSection();
    renderProjectsSection();
    renderEducationSection();
    renderSkillsSection();
  }

  // Certifications
  if (resume?.certifications?.length) {
    drawSectionHeading('Certifications');
    for (const cert of resume.certifications) {
      const line = [cert.name, cert.issuer, cert.issueDate].filter(Boolean).join(' — ');
      drawWrappedLines(`• ${line}`, { fontSize: 9.4, lineHeight: 13.5 });
    }
  }

  // Achievements
  if (resume?.achievements?.length) {
    drawSectionHeading('Achievements');
    for (const ach of resume.achievements) {
      const line = [ach.title, ach.date ? `(${ach.date})` : '', ach.description]
        .filter(Boolean)
        .join(' — ');
      drawWrappedLines(`• ${line}`, { fontSize: 9.4, lineHeight: 13.5 });
    }
  }

  // Languages
  if (resume?.languages?.length) {
    drawSectionHeading('Languages');
    const langText = resume.languages
      .map((l) => (l.proficiency ? `${l.name} (${l.proficiency})` : l.name))
      .filter(Boolean)
      .join('  •  ');
    drawWrappedLines(langText, { fontSize: 9.5, lineHeight: 14 });
  }

  // Additional Sections
  if (resume?.additionalSections?.length) {
    for (const sec of resume.additionalSections) {
      drawSectionHeading(sec.title || sec.type?.replace(/_/g, ' ') || 'Additional');
      const meta = [sec.subtitle, sec.organization, sec.date].filter(Boolean).join(' · ');
      if (meta) {
        drawWrappedLines(meta, {
          fontSize: 9.5,
          lineHeight: 13,
          style: 'bold',
          color: [51, 65, 85],
        });
      }
      if (sec.description) {
        drawWrappedLines(sec.description, { fontSize: 9.4, lineHeight: 13.5 });
      }
      if (sec.items?.length) {
        drawWrappedLines(sec.items.join(' • '), { fontSize: 9.3, lineHeight: 13 });
      }
    }
  }

  if (download) {
    const safeName = (resume?.title || p.fullName || 'fullness-labs-resume')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    doc.save(`${safeName || 'resume'}.pdf`);
  }

  return doc;
}

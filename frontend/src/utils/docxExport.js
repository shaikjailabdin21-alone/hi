import { resolveMediaUrl } from '../api.js';
import { ADDITIONAL_GROUPS, groupSkillsByCategory, normalizeResumeData } from './resumeModel.js';

const encoder = new TextEncoder();

// Standard IEEE 802.3 CRC32 table for ZIP archive construction
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const nameBytes = encoder.encode(name);
    const payload = data instanceof Uint8Array ? data : encoder.encode(data);
    const crc = crc32(payload);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE compression
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, payload.length, true);
    lv.setUint32(22, payload.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, payload);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, payload.length, true);
    cv.setUint32(24, payload.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + payload.length;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const archive = new Uint8Array(totalSize);
  let cursor = 0;
  for (const part of localParts) {
    archive.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    archive.set(part, cursor);
    cursor += part.length;
  }
  archive.set(eocd, cursor);
  return archive;
}

function xmlEscape(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function run(text, { bold = false, italic = false, size = 21, color = '2D3440' } = {}) {
  return `<w:r><w:rPr>${bold ? '<w:b/>' : ''}${italic ? '<w:i/>' : ''}<w:color w:val="${color}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr><w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r>`;
}

function paragraph(runsXml, { spaceBefore = 0, spaceAfter = 80, borderBottomColor = '' } = {}) {
  const borderXml = borderBottomColor
    ? `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="${borderBottomColor}"/></w:pBdr>`
    : '';
  return `<w:p><w:pPr>${borderXml}<w:spacing w:before="${spaceBefore}" w:after="${spaceAfter}"/></w:pPr>${runsXml}</w:p>`;
}

function sectionHeading(title, accentHex) {
  return paragraph(run(title, { bold: true, size: 22, color: accentHex }), {
    spaceBefore: 200,
    spaceAfter: 90,
    borderBottomColor: 'D9DCE4',
  });
}

function imageParagraph(relId) {
  const cx = 914400; // 1 inch square (72pt) in EMUs
  const cy = 914400;
  return `<w:p><w:pPr><w:spacing w:after="100"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="1" name="Profile Picture"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="profile"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${relId}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

const TEMPLATE_ACCENT = {
  modern: '6847ED',
  minimal: '2F6570',
  corporate: '27466D',
  creative: 'D68157',
  executive: '8B7247',
  student: '467B67',
  fresher: '725C90',
  technical: '355B92',
  academic: '795854',
  ats: '354B57',
};

async function fetchProfileImageBytes(profileImage) {
  const url = resolveMediaUrl(profileImage);
  if (!url) return null;
  try {
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || 'image/jpeg').toLowerCase();
    const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
    const buffer = new Uint8Array(await res.arrayBuffer());
    return buffer.length ? { ext, mime: contentType, data: buffer } : null;
  } catch {
    return null;
  }
}

export async function generateResumeDocxBytes(rawResume) {
  const resume = normalizeResumeData(rawResume);
  const p = resume.personalInformation;
  const tpl = resume.selectedTemplate || resume.templateId || 'modern';
  const accent = TEMPLATE_ACCENT[tpl] || '6847ED';
  const imageAsset = await fetchProfileImageBytes(resume.profileImage);

  const paragraphs = [];

  if (imageAsset) {
    paragraphs.push(imageParagraph('rIdImg1'));
  }

  paragraphs.push(
    paragraph(run(p.fullName || 'Untitled Resume', { bold: true, size: 38, color: '1F2937' }), {
      spaceAfter: 40,
    })
  );

  if (p.professionalTitle) {
    paragraphs.push(
      paragraph(run(p.professionalTitle, { bold: true, size: 24, color: accent }), {
        spaceAfter: 70,
      })
    );
  }

  const contactParts = [p.email, p.phone, p.location].filter(Boolean);
  if (contactParts.length) {
    paragraphs.push(
      paragraph(run(contactParts.join('  |  '), { size: 19, color: '59616E' }), { spaceAfter: 40 })
    );
  }

  const linkParts = [p.linkedin, p.github, p.website].filter(Boolean);
  if (linkParts.length) {
    paragraphs.push(
      paragraph(run(linkParts.join('  |  '), { size: 18, color: '59616E' }), {
        spaceAfter: 120,
        borderBottomColor: 'D9DCE4',
      })
    );
  }

  const summary = resume.summary || p.summary;
  if (summary) {
    paragraphs.push(sectionHeading('PROFESSIONAL SUMMARY', accent));
    paragraphs.push(paragraph(run(summary, { size: 20 }), { spaceAfter: 100 }));
  }

  if (resume.experience.length) {
    paragraphs.push(sectionHeading('WORK EXPERIENCE', accent));
    for (const exp of resume.experience) {
      const titleLine = [exp.jobTitle || exp.title || 'Role', exp.employmentType].filter(Boolean).join(' · ');
      const dateLine = [exp.startDate, exp.endDate || 'Present'].filter(Boolean).join(' – ');
      paragraphs.push(
        paragraph(
          run(titleLine, { bold: true, size: 21 }) +
            (dateLine ? run(`   (${dateLine})`, { size: 19, color: '6B7280' }) : ''),
          { spaceBefore: 80, spaceAfter: 30 }
        )
      );
      if (exp.company) {
        paragraphs.push(paragraph(run(exp.company, { italic: true, size: 20, color: accent }), { spaceAfter: 40 }));
      }
      if (exp.responsibilities || exp.description) {
        paragraphs.push(paragraph(run(exp.responsibilities || exp.description, { size: 20 }), { spaceAfter: 40 }));
      }
      if (exp.achievements) {
        paragraphs.push(
          paragraph(run(`Achievements: ${exp.achievements}`, { size: 19, color: '4B5563' }), { spaceAfter: 80 })
        );
      }
    }
  }

  if (resume.education.length) {
    paragraphs.push(sectionHeading('EDUCATION', accent));
    for (const edu of resume.education) {
      const dept = edu.department || edu.fieldOfStudy;
      const heading = [edu.degree, dept].filter(Boolean).join(' — ');
      const dates = [edu.startYear || edu.startDate, edu.endYear || edu.endDate].filter(Boolean).join(' – ');
      paragraphs.push(
        paragraph(
          run(heading || 'Education', { bold: true, size: 21 }) +
            (dates ? run(`   (${dates})`, { size: 19, color: '6B7280' }) : ''),
          { spaceBefore: 80, spaceAfter: 30 }
        )
      );
      const sub = [edu.institution, edu.grade].filter(Boolean).join(' · ');
      if (sub) {
        paragraphs.push(paragraph(run(sub, { italic: true, size: 20, color: accent }), { spaceAfter: 40 }));
      }
      if (edu.description) {
        paragraphs.push(paragraph(run(edu.description, { size: 20 }), { spaceAfter: 80 }));
      }
    }
  }

  const skillGroups = groupSkillsByCategory(resume.skills);
  if (skillGroups.length) {
    paragraphs.push(sectionHeading('TECHNICAL SKILLS', accent));
    for (const group of skillGroups) {
      paragraphs.push(
        paragraph(
          run(`${group.category}: `, { bold: true, size: 20 }) + run(group.items.join(', '), { size: 20 }),
          { spaceAfter: 50 }
        )
      );
    }
  }

  if (resume.projects.length) {
    paragraphs.push(sectionHeading('PROJECTS', accent));
    for (const proj of resume.projects) {
      const urls = [proj.projectUrl || proj.url, proj.githubUrl].filter(Boolean).join(' | ');
      paragraphs.push(
        paragraph(
          run(proj.name || 'Project', { bold: true, size: 21 }) +
            (urls ? run(`   (${urls})`, { size: 18, color: '6B7280' }) : ''),
          { spaceBefore: 80, spaceAfter: 30 }
        )
      );
      if (proj.technologies) {
        paragraphs.push(paragraph(run(proj.technologies, { italic: true, size: 19, color: accent }), { spaceAfter: 40 }));
      }
      if (proj.description) {
        paragraphs.push(paragraph(run(proj.description, { size: 20 }), { spaceAfter: 40 }));
      }
      if (proj.contributions) {
        paragraphs.push(
          paragraph(run(`Key contributions: ${proj.contributions}`, { size: 19, color: '4B5563' }), { spaceAfter: 80 })
        );
      }
    }
  }

  if (resume.certifications.length) {
    paragraphs.push(sectionHeading('CERTIFICATIONS', accent));
    for (const cert of resume.certifications) {
      paragraphs.push(
        paragraph(
          run(cert.name || 'Certification', { bold: true, size: 21 }) +
            (cert.issueDate ? run(`   (${cert.issueDate})`, { size: 19, color: '6B7280' }) : ''),
          { spaceBefore: 60, spaceAfter: 30 }
        )
      );
      const meta = [cert.organization, cert.credentialId ? `ID: ${cert.credentialId}` : '', cert.credentialUrl || cert.url]
        .filter(Boolean)
        .join(' · ');
      if (meta) {
        paragraphs.push(paragraph(run(meta, { size: 19, color: '4B5563' }), { spaceAfter: 60 }));
      }
    }
  }

  const additionalItems = ADDITIONAL_GROUPS.filter((g) => (resume.additionalInformation[g.key] || []).length > 0);
  if (additionalItems.length) {
    paragraphs.push(sectionHeading('ADDITIONAL INFORMATION', accent));
    for (const group of additionalItems) {
      const items = resume.additionalInformation[group.key] || [];
      paragraphs.push(
        paragraph(
          run(`${group.label}: `, { bold: true, size: 20 }) + run(items.join(' · '), { size: 20 }),
          { spaceAfter: 50 }
        )
      );
    }
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${paragraphs.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1008" w:right="1008" w:bottom="1008" w:left="1008"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const imageExtType = imageAsset
    ? `<Default Extension="${imageAsset.ext}" ContentType="${imageAsset.mime}"/>`
    : '';

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  ${imageExtType}
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const entries = [
    { name: '[Content_Types].xml', data: contentTypesXml },
    { name: '_rels/.rels', data: rootRelsXml },
    { name: 'word/document.xml', data: documentXml },
  ];

  if (imageAsset) {
    const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdImg1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/profile.${imageAsset.ext}"/>
</Relationships>`;
    entries.push({ name: 'word/_rels/document.xml.rels', data: docRelsXml });
    entries.push({ name: `word/media/profile.${imageAsset.ext}`, data: imageAsset.data });
  }

  return buildZip(entries);
}

export async function downloadResumeDocx(resume) {
  const bytes = await generateResumeDocxBytes(resume);
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const baseName = (resume?.personalInformation?.fullName || resume?.title || 'resume')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'resume';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${baseName}.docx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

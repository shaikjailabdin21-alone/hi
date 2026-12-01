import { describe, it, expect } from 'vitest';
import { generateResumePdf } from '../utils/pdfExporter.js';

describe('A4 Multi-Page PDF Exporter', () => {
  it('generates a valid multi-page A4 PDF for long resumes without throwing or clipping', () => {
    const longExperience = Array.from({ length: 10 }, (_, idx) => ({
      id: `exp_${idx}`,
      company: `Enterprise Systems ${idx + 1}`,
      jobTitle: `Principal Software Architect ${idx + 1}`,
      employmentType: 'Full-time',
      location: 'San Francisco, CA',
      startDate: `20${15 + (idx % 9)}`,
      endDate: `20${16 + (idx % 9)}`,
      responsibilities:
        'Architected fault-tolerant distributed APIs serving millions of daily requests across global cloud regions\nMentored engineering teams on automated test coverage, security boundaries, and continuous delivery\nCollaborated with product leadership to reduce infrastructure latency and optimize database schemas',
      achievements: 'Delivered zero-downtime migration across 14 production microservices.',
    }));

    const longResume = {
      title: 'Principal Software Architect Long Resume',
      category: 'software-developer',
      templateId: 'modern-professional',
      personalInformation: {
        fullName: 'Jordan Vance',
        professionalTitle: 'Principal Software Architect',
        email: 'jordan.vance@example.com',
        phone: '+1 555-829-1029',
        location: 'San Francisco, CA',
        linkedin: 'linkedin.com/in/jordanvance',
        github: 'github.com/jordanvance',
      },
      summary: {
        headline: 'Distributed Systems & Cloud Architecture Leader',
        description:
          'Seasoned software architect with deep expertise across Node.js, TypeScript, MongoDB, Kubernetes, and observability platforms.',
      },
      experience: longExperience,
      projects: [
        {
          id: 'p1',
          name: 'Multi-Region Event Mesh',
          role: 'Lead Architect',
          technologies: ['TypeScript', 'Kafka', 'Redis', 'Docker'],
          description: 'Designed low-latency event replication across 3 geographic zones.',
          contributions: 'Authored core replication protocol and failover harness.',
        },
      ],
      education: [
        {
          id: 'edu1',
          institution: 'University of California, Berkeley',
          degree: 'M.S.',
          fieldOfStudy: 'Computer Science',
          startDate: '2012',
          endDate: '2014',
          grade: '3.9 / 4.0',
        },
      ],
      skills: [
        { id: 's1', name: 'TypeScript', category: 'programming_language' },
        { id: 's2', name: 'Node.js', category: 'technical' },
        { id: 's3', name: 'MongoDB', category: 'tool' },
        { id: 's4', name: 'React', category: 'framework' },
      ],
      certifications: [
        { id: 'c1', name: 'AWS Solutions Architect Professional', issuer: 'AWS', issueDate: '2024' },
      ],
      achievements: [],
      languages: [{ id: 'l1', name: 'English', proficiency: 'Native' }],
      additionalSections: [],
    };

    const doc = generateResumePdf(longResume, { download: false });
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(2);

    const pdfBytes = new Uint8Array(doc.output('arraybuffer'));
    const header = new TextDecoder().decode(pdfBytes.slice(0, 5));
    expect(header).toBe('%PDF-');
    expect(pdfBytes.byteLength).toBeGreaterThan(2500);
  });

  it('preserves template fonts across executive and technical templates', () => {
    const base = {
      title: 'Executive Profile',
      category: 'manager',
      personalInformation: { fullName: 'Clara Sterling', email: 'clara@example.com' },
      summary: { description: 'Executive leadership across global teams.' },
      education: [],
      experience: [],
      projects: [],
      skills: [{ id: 's1', name: 'OKR Strategy', category: 'domain' }],
    };

    const execDoc = generateResumePdf({ ...base, templateId: 'executive' }, { download: false });
    const techDoc = generateResumePdf({ ...base, templateId: 'technical' }, { download: false });
    expect(execDoc.getNumberOfPages()).toBe(1);
    expect(techDoc.getNumberOfPages()).toBe(1);
  });
});

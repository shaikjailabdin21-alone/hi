import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from '../App.jsx';
import { generateResumeDocxBytes } from '../utils/docxExport.js';
import {
  RESUME_PURPOSES,
  TEMPLATES,
  getWizardStepsForPurpose,
  resolvePurpose,
} from '../utils/resumeModel.js';

describe('Smart Purpose, Template Selection, Step-by-Step Wizard & Exports', () => {
  const originalFetch = globalThis.fetch;
  const originalScrollTo = window.scrollTo;
  const originalPrint = window.print;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    window.scrollTo = vi.fn();
    window.print = vi.fn();
    URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
    window.scrollTo = originalScrollTo;
    window.print = originalPrint;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.restoreAllMocks();
  });

  it('provides all 10 resume purposes with tailored dynamic step forms and distinct templates', () => {
    expect(RESUME_PURPOSES.map((p) => p.title)).toEqual([
      'Student Resume',
      'Internship Resume',
      'Engineering Resume',
      'IT & Software Developer Resume',
      'Fresher Resume',
      'Professional Job Resume',
      'Academic Resume',
      'Government Job Resume',
      'Experienced Candidate Resume',
      'Custom Resume',
    ]);
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(6);

    const studentSteps = getWizardStepsForPurpose('student');
    expect(studentSteps.some((s) => s.title === 'Academic Projects')).toBe(true);
    expect(resolvePurpose('student').summaryLabel).toBe('Career Objective');

    const internshipSteps = getWizardStepsForPurpose('internship');
    expect(internshipSteps.some((s) => /Coursework/i.test(s.title))).toBe(true);

    const engineeringSteps = getWizardStepsForPurpose('engineering');
    expect(engineeringSteps.some((s) => /Engineering Skills/i.test(s.title))).toBe(true);

    const itSteps = getWizardStepsForPurpose('software');
    expect(itSteps[2].key).toBe('skills');
    expect(itSteps[3].key).toBe('experience');

    const profSteps = getWizardStepsForPurpose('professional');
    expect(profSteps[2].key).toBe('experience');
    expect(profSteps.find((s) => s.key === 'projects')).toBeUndefined();
  });

  it('walks through Purpose Selection -> Template Selection -> Dynamic Wizard -> Live Preview -> Save & PDF/DOCX Export', async () => {
    let savedDoc = null;
    let createCount = 0;
    let updateCount = 0;

    globalThis.fetch = vi.fn(async (url, opts) => {
      const target = String(url);
      const method = opts?.method || 'GET';
      const body = opts?.body ? JSON.parse(opts.body) : null;

      if (target.endsWith('/auth/me')) {
        return new Response(
          JSON.stringify({ success: true, data: { name: 'Jordan Morgan', email: 'jordan@example.com' } }),
          { status: 200 }
        );
      }
      if (target.endsWith('/resumes') && method === 'GET') {
        return new Response(JSON.stringify({ success: true, data: savedDoc ? [savedDoc] : [] }), { status: 200 });
      }
      if (target.endsWith('/uploads/profile-image') && method === 'POST') {
        return new Response(
          JSON.stringify({
            success: true,
            data: { id: 'a'.repeat(48), url: `/api/uploads/profile-image/${'a'.repeat(48)}`, mimeType: 'image/png', size: 64 },
          }),
          { status: 201 }
        );
      }
      if (target.includes('/uploads/profile-image/') && method === 'GET') {
        return new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), {
          status: 200,
          headers: { 'Content-Type': 'image/png' },
        });
      }
      if (target.endsWith('/resumes') && method === 'POST') {
        createCount += 1;
        savedDoc = {
          _id: 'res123456789012345678901',
          updatedAt: new Date().toISOString(),
          ...body,
        };
        return new Response(JSON.stringify({ success: true, data: savedDoc }), { status: 201 });
      }
      if (target.endsWith('/resumes/res123456789012345678901') && method === 'PATCH') {
        updateCount += 1;
        savedDoc = {
          ...savedDoc,
          ...body,
          updatedAt: new Date().toISOString(),
        };
        return new Response(JSON.stringify({ success: true, data: savedDoc }), { status: 200 });
      }
      if (target.endsWith('/resumes/res123456789012345678901') && method === 'GET') {
        return new Response(JSON.stringify({ success: true, data: savedDoc }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true, data: {} }), { status: 200 });
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Good to see you, Jordan\./i)).toBeTruthy();
    });

    // 1. Dashboard Create Resume -> Purpose Selection ("What type of resume do you want to create?")
    const topActions = document.querySelector('.top-actions');
    const createBtn = Array.from(topActions.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Create Resume')
    );
    fireEvent.click(createBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /What type of resume do you want to create\?/i })).toBeTruthy();
      expect(screen.getAllByText('Student Resume').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Internship Resume').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Government Job Resume').length).toBeGreaterThan(0);
      expect(screen.getAllByText('IT & Software Developer Resume').length).toBeGreaterThan(0);
    });

    // Bottom setup bar & scroll arrow buttons should not exist; clicking a purpose immediately navigates
    expect(document.querySelector('.setup-action-bar')).toBeNull();
    expect(document.querySelector('.scroll-controls')).toBeNull();
    expect(screen.queryByRole('button', { name: /Back to Dashboard/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Next: Choose Template/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Scroll to top/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Scroll to bottom/i })).toBeNull();

    // Select IT & Software Developer Resume -> immediately navigates to Template Selection
    const itCard = screen.getByText('IT & Software Developer Resume').closest('button');
    fireEvent.click(itCard);

    // 2. Template Selection with categories, Preview modal, and immediate Select Template navigation
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Choose a template for your IT & Software Developer Resume/i })).toBeTruthy();
    });
    expect(document.querySelector('.setup-action-bar')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Next$/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Previous$/i })).toBeNull();
    expect(screen.getByRole('tab', { name: 'ATS-Friendly' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Creative' })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'ATS-Friendly' }));
    const previewButtons = screen.getAllByRole('button', { name: /^Preview$/i });
    fireEvent.click(previewButtons[0]);
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeTruthy();
    });
    fireEvent.click(screen.getByLabelText(/Close preview/i));

    // Switch to Executive tab and click Select Template -> immediately enters Wizard
    fireEvent.click(screen.getByRole('tab', { name: 'Executive' }));
    const selectTplBtn = screen.getAllByRole('button', { name: /Select Template/i })[0];
    fireEvent.click(selectTplBtn);

    // 3. Dynamic Wizard: IT & Software Step 1 (Personal Information)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Personal Information & Developer Links/i })).toBeTruthy();
    });

    // Validate required Professional Title
    fireEvent.change(screen.getByLabelText(/Full Name \*/i), { target: { value: 'Jordan Morgan' } });
    fireEvent.change(screen.getByLabelText(/Professional Title \*/i), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/Please enter your professional title\./i).length).toBeGreaterThan(0);
    });

    // Fill Personal Info & advance
    fireEvent.change(screen.getByLabelText(/Professional Title \*/i), { target: { value: 'Senior Software Engineer' } });
    fireEvent.change(screen.getByLabelText(/^Email \*$/i), { target: { value: 'jordan@example.com' } });
    fireEvent.change(screen.getByLabelText(/Professional Summary/i), {
      target: { value: 'Building reliable full-stack applications.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 2: Profile Picture (upload + save + Previous navigation test)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Profile Picture/i })).toBeTruthy();
      expect(createCount).toBe(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /^Previous$/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Professional Title \*/i).value).toBe('Senior Software Engineer');
    });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Profile Picture/i })).toBeTruthy();
    });

    const fileInput = screen.getByLabelText(/Upload profile picture/i);
    const pngFile = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'avatar.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [pngFile] } });
    await waitFor(() => {
      expect(screen.getByText(/Crop & Reposition Picture/i)).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Cropped Picture/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Change Picture/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 3 (IT & Software order): Programming Languages & Technical Stack
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Programming Languages & Technical Stack/i })).toBeTruthy();
    });
    const langInput = screen.getByLabelText('Programming Languages');
    fireEvent.change(langInput, { target: { value: 'Rust' } });
    fireEvent.keyDown(langInput, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 4: Work Experience (add + remove test)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Work Experience/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Experience/i }));
    fireEvent.click(screen.getByRole('button', { name: /Add Experience/i }));
    fireEvent.click(screen.getByLabelText(/Remove Experience 2/i));
    fireEvent.change(screen.getByLabelText(/Company Name \*/i), { target: { value: 'Acme Labs' } });
    fireEvent.change(screen.getByLabelText(/Job Title \*/i), { target: { value: 'Lead Developer' } });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 5: Projects
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Projects/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Project/i }));
    fireEvent.change(screen.getByLabelText(/Project Name \*/i), { target: { value: 'Portfolio Engine' } });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 6: Education
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Education/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Education/i }));
    fireEvent.change(screen.getByLabelText(/Institution Name \*/i), { target: { value: 'State University' } });
    fireEvent.change(screen.getByLabelText(/Degree \*/i), { target: { value: 'B.Tech' } });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 7: Certifications (skip optional section cleanly)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Certifications/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 8: Additional Information -> Preview
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Additional Information/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 9: Final Resume Preview + All Final Actions
    await waitFor(() => {
      expect(screen.getByText(/FINAL RESUME PREVIEW/i)).toBeTruthy();
      const bar = document.querySelector('.final-actions-bar');
      expect(bar.textContent).toContain('Edit Resume');
      expect(bar.textContent).toContain('Preview Resume');
      expect(bar.textContent).toContain('Save Resume');
      expect(bar.textContent).toContain('Download PDF');
      expect(bar.textContent).toContain('Download DOCX');
      expect(bar.textContent).toContain('Back to Dashboard');
      expect(document.querySelector('.resume-paper.template-executive')).toBeTruthy();
    });

    expect(createCount).toBe(1);
    expect(updateCount).toBeGreaterThan(0);

    // Switch template to Creative two-column layout without losing content
    fireEvent.change(screen.getByLabelText(/Resume template/i), { target: { value: 'creative' } });
    await waitFor(() => {
      expect(document.querySelector('.resume-paper.template-creative.layout-sidebar')).toBeTruthy();
      expect(screen.getByText('Jordan Morgan')).toBeTruthy();
      expect(screen.getByText('Portfolio Engine')).toBeTruthy();
    });

    const finalBar = document.querySelector('.final-actions-bar');
    const barButtons = Array.from(finalBar.querySelectorAll('button'));

    // Preview Resume modal opens cleanly
    fireEvent.click(barButtons.find((b) => b.textContent.includes('Preview Resume')));
    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: /Full resume preview/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByLabelText(/Close resume preview/i));

    // Save Resume, Download PDF, Download DOCX, and Back to Dashboard -> Reopen saved resume
    fireEvent.click(barButtons.find((b) => b.textContent.includes('Save Resume')));
    fireEvent.click(barButtons.find((b) => b.textContent.includes('Download PDF')));
    expect(window.print).toHaveBeenCalled();

    fireEvent.click(barButtons.find((b) => b.textContent.includes('Download DOCX')));
    await waitFor(() => {
      expect(URL.createObjectURL).toHaveBeenCalled();
    });

    fireEvent.click(barButtons.find((b) => b.textContent.includes('Back to Dashboard')));
    await waitFor(() => {
      expect(screen.getByText(/Good to see you, Jordan\./i)).toBeTruthy();
      expect(screen.getByText('Jordan Morgan Resume')).toBeTruthy();
    });

    // Floating vertical scroll UP and DOWN controls remain absent
    expect(document.querySelector('.scroll-controls')).toBeNull();
    expect(screen.queryByRole('button', { name: /Scroll to top/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Scroll to bottom/i })).toBeNull();

    // Reopening saved resume restores saved purpose & content
    fireEvent.click(screen.getByRole('button', { name: /Continue editing/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Personal Information & Developer Links/i })).toBeTruthy();
      expect(screen.getByLabelText(/Full Name \*/i).value).toBe('Jordan Morgan');
    });
  }, 15000);

  it('generates a valid ZIP-formatted DOCX file containing resume content including coursework', async () => {
    const bytes = await generateResumeDocxBytes({
      resumePurpose: 'internship',
      personalInformation: {
        fullName: 'Jordan Morgan',
        professionalTitle: 'Software Intern',
        email: 'jordan@example.com',
      },
      summary: 'CS student seeking software internship.',
      experience: [{ company: 'Fullness', jobTitle: 'Intern', startDate: '2025', endDate: 'Present', responsibilities: 'Built API.' }],
      education: [{ institution: 'MIT', degree: 'B.S.', department: 'CS', endYear: '2026' }],
      skills: [{ category: 'Programming Languages', name: 'Go' }],
      projects: [{ name: 'DocBuilder', technologies: 'TypeScript' }],
      certifications: [{ name: 'CKA', organization: 'CNCF' }],
      additionalInformation: {
        relevantCoursework: ['Algorithms', 'Distributed Systems'],
        extracurricularActivities: ['Robotics Club'],
        languages: ['English'],
      },
    });

    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain('word/document.xml');
    expect(decoded).toContain('Jordan Morgan');
    expect(decoded).toContain('Algorithms');
    expect(decoded).toContain('Robotics Club');
  });

  it('immediately navigates when clicking any resume purpose and when selecting a template in preview modal', async () => {
    globalThis.fetch = vi.fn(async (url, opts) => {
      const target = String(url);
      const method = opts?.method || 'GET';
      if (target.endsWith('/auth/me')) {
        return new Response(
          JSON.stringify({ success: true, data: { name: 'Jordan Morgan', email: 'jordan@example.com' } }),
          { status: 200 }
        );
      }
      if (target.endsWith('/resumes') && method === 'GET') {
        return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true, data: {} }), { status: 200 });
    });

    render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/Good to see you, Jordan\./i)).toBeTruthy();
    });

    const topActions = document.querySelector('.top-actions');
    const createBtn = Array.from(topActions.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Create Resume')
    );
    fireEvent.click(createBtn);

    for (const purpose of RESUME_PURPOSES) {
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /What type of resume do you want to create\?/i })).toBeTruthy();
      });
      expect(document.querySelector('.setup-action-bar')).toBeNull();
      fireEvent.click(screen.getByText(purpose.title).closest('button'));
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: new RegExp(`Choose a template for your ${purpose.title}`, 'i') })).toBeTruthy();
      });
      expect(document.querySelector('.setup-action-bar')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: /Change resume purpose/i }));
    }

    // Select a purpose and verify Select Template inside preview modal immediately enters the wizard
    fireEvent.click(screen.getByText('Engineering Resume').closest('button'));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Choose a template for your Engineering Resume/i })).toBeTruthy();
    });
    fireEvent.click(screen.getAllByRole('button', { name: /^Preview$/i })[0]);
    const modal = await waitFor(() => screen.getByRole('dialog'));
    const modalSelectBtn = Array.from(modal.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Select Template')
    );
    fireEvent.click(modalSelectBtn);
    await waitFor(() => {
      expect(screen.getByText(/STEP 1 OF \d+ · ENGINEERING RESUME/i)).toBeTruthy();
    });
  });
});

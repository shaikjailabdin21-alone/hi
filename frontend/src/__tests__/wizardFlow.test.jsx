import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from '../App.jsx';
import { generateResumeDocxBytes } from '../utils/docxExport.js';

describe('Step-by-Step Resume Builder Wizard & Exports', () => {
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

  it('walks through all 9 steps, validates inputs, auto-saves without duplicating records, switches templates, and exports PDF & DOCX', async () => {
    let savedDoc = null;
    let createCount = 0;
    let updateCount = 0;
    const calls = [];

    globalThis.fetch = vi.fn(async (url, opts) => {
      const target = String(url);
      const method = opts?.method || 'GET';
      const body = opts?.body ? JSON.parse(opts.body) : null;
      calls.push({ url: target, method, body });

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
      return new Response(JSON.stringify({ success: true, data: {} }), { status: 200 });
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Good to see you, Jordan\./i)).toBeTruthy();
    });

    // Dashboard top-actions Create Resume button -> opens Step 1 Personal Information immediately
    const topActions = document.querySelector('.top-actions');
    const createBtn = Array.from(topActions.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Create Resume')
    );
    expect(createBtn).toBeTruthy();
    fireEvent.click(createBtn);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Personal Information/i })).toBeTruthy();
    });

    // Step 1 validation rejects blank Professional Title
    fireEvent.change(screen.getByLabelText(/Full Name \*/i), { target: { value: 'Jordan Morgan' } });
    fireEvent.change(screen.getByLabelText(/Professional Title \*/i), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/Please enter your professional title\./i).length).toBeGreaterThan(0);
    });

    // Fill Step 1 and advance -> creates resume once via POST /resumes
    fireEvent.change(screen.getByLabelText(/Professional Title \*/i), { target: { value: 'Senior Engineer' } });
    fireEvent.change(screen.getByLabelText(/^Email \*$/i), { target: { value: 'jordan@example.com' } });
    fireEvent.change(screen.getByLabelText(/Professional Summary/i), {
      target: { value: 'Building reliable web applications.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Profile Picture/i })).toBeTruthy();
      expect(createCount).toBe(1);
    });

    // Test Previous button returns to Step 1 preserving entered data
    fireEvent.click(screen.getByRole('button', { name: /^Previous$/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Professional Title \*/i).value).toBe('Senior Engineer');
    });

    // Advance back to Step 2 (Photo - optional -> can upload or skip)
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Profile Picture/i })).toBeTruthy();
    });

    // Upload a valid PNG file -> shows Crop & Reposition panel -> Save Cropped Picture -> stored persistently
    const fileInput = screen.getByLabelText(/Upload profile picture/i);
    const pngFile = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'avatar.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [pngFile] } });
    await waitFor(() => {
      expect(screen.getByText(/Crop & Reposition Picture/i)).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Cropped Picture/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Change Picture/i })).toBeTruthy();
      expect(screen.getByRole('button', { name: /Remove Picture/i })).toBeTruthy();
    });

    // Step 2 -> Step 3 (Education)
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Education/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Education/i }));
    fireEvent.click(screen.getByRole('button', { name: /Add Education/i }));
    fireEvent.click(screen.getByLabelText(/Remove Education 2/i));
    fireEvent.change(screen.getByLabelText(/Institution Name \*/i), { target: { value: 'State University' } });
    fireEvent.change(screen.getByLabelText(/Degree \*/i), { target: { value: 'B.Tech' } });
    fireEvent.change(screen.getByLabelText(/Department/i), { target: { value: 'Computer Science' } });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 4 (Work Experience)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Work Experience/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Experience/i }));
    fireEvent.change(screen.getByLabelText(/Company Name \*/i), { target: { value: 'Acme Labs' } });
    fireEvent.change(screen.getByLabelText(/Job Title \*/i), { target: { value: 'Lead Developer' } });
    fireEvent.change(screen.getByLabelText(/Responsibilities/i), { target: { value: 'Designed core APIs' } });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 5 (Technical Skills)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Technical Skills/i })).toBeTruthy();
    });
    const langInput = screen.getByLabelText('Programming Languages');
    fireEvent.change(langInput, { target: { value: 'Rust' } });
    fireEvent.keyDown(langInput, { key: 'Enter' });
    expect(screen.getAllByText('Rust').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 6 (Projects)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Projects/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Project/i }));
    fireEvent.change(screen.getByLabelText(/Project Name \*/i), { target: { value: 'Portfolio Engine' } });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 7 (Certifications)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Certifications/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Certification/i }));
    fireEvent.change(screen.getByLabelText(/Certification Name \*/i), { target: { value: 'AWS Architect' } });
    fireEvent.change(screen.getByLabelText(/Issuing Organization \*/i), { target: { value: 'AWS' } });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 8 (Additional Information) -> Preview Resume
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Additional Information/i })).toBeTruthy();
    });
    const interestsInput = screen.getByLabelText('Interests');
    fireEvent.change(interestsInput, { target: { value: 'Distributed systems' } });
    fireEvent.keyDown(interestsInput, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    // Step 9: Final Resume Preview + 5 Final Action Buttons
    await waitFor(() => {
      expect(screen.getByText(/FINAL RESUME PREVIEW/i)).toBeTruthy();
      const bar = document.querySelector('.final-actions-bar');
      expect(bar).toBeTruthy();
      expect(bar.textContent).toContain('Edit Resume');
      expect(bar.textContent).toContain('Save Resume');
      expect(bar.textContent).toContain('Download PDF');
      expect(bar.textContent).toContain('Download DOCX');
      expect(bar.textContent).toContain('Back to Dashboard');
    });

    // Ensure no duplicate records were created; subsequent saves used PATCH
    expect(createCount).toBe(1);
    expect(updateCount).toBeGreaterThan(0);

    // Switch template preserving content
    fireEvent.change(screen.getByLabelText(/Resume template/i), { target: { value: 'executive' } });
    await waitFor(() => {
      expect(document.querySelector('.resume-paper.template-executive')).toBeTruthy();
      expect(screen.getByText('Jordan Morgan')).toBeTruthy();
      expect(screen.getByText('Portfolio Engine')).toBeTruthy();
    });

    // Trigger Save Resume, Download PDF, Download DOCX from the final action bar
    const finalBar = document.querySelector('.final-actions-bar');
    const barButtons = Array.from(finalBar.querySelectorAll('button'));
    fireEvent.click(barButtons.find((b) => b.textContent.includes('Save Resume')));
    fireEvent.click(barButtons.find((b) => b.textContent.includes('Download PDF')));
    expect(window.print).toHaveBeenCalled();

    fireEvent.click(barButtons.find((b) => b.textContent.includes('Download DOCX')));
    await waitFor(() => {
      expect(URL.createObjectURL).toHaveBeenCalled();
    });
  });

  it('generates a valid ZIP-formatted DOCX file containing resume content', async () => {
    const bytes = await generateResumeDocxBytes({
      personalInformation: {
        fullName: 'Jordan Morgan',
        professionalTitle: 'Staff Engineer',
        email: 'jordan@example.com',
      },
      summary: 'Architectural leader in cloud systems.',
      experience: [{ company: 'Fullness', jobTitle: 'Principal', startDate: '2022', endDate: 'Present', responsibilities: 'Led platform.' }],
      education: [{ institution: 'MIT', degree: 'B.S.', department: 'CS', endYear: '2020' }],
      skills: [{ category: 'Programming Languages', name: 'Go' }],
      projects: [{ name: 'DocBuilder', technologies: 'TypeScript' }],
      certifications: [{ name: 'CKA', organization: 'CNCF' }],
      additionalInformation: { languages: ['English'], awards: ['Inventor Award'] },
    });

    expect(bytes[0]).toBe(0x50); // 'P'
    expect(bytes[1]).toBe(0x4b); // 'K'
    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain('word/document.xml');
    expect(decoded).toContain('Jordan Morgan');
    expect(decoded).toContain('Staff Engineer');
    expect(decoded).toContain('DocBuilder');
    expect(decoded).toContain('Inventor Award');
  });
});

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { ResumeEditorPage } from '../pages/resume-editor/ResumeEditorPage.jsx';
import { TemplatesPage } from '../pages/templates/TemplatesPage.jsx';
import { ResumeRenderer } from '../components/templates/ResumeRenderer.jsx';
import { RESUME_TEMPLATES } from '../constants/templates.js';
import { resumeApi } from '../api/resumeApi.js';
import { aiApi } from '../api/aiApi.js';
import * as client from '../api/client.js';

vi.mock('../api/resumeApi.js', () => ({
  resumeApi: {
    list: vi.fn(),
    create: vi.fn(),
    getById: vi.fn(),
    update: vi.fn(),
    duplicate: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('../api/aiApi.js', () => ({
  aiApi: {
    improveSummary: vi.fn(),
    rewriteExperience: vi.fn(),
    generateSuggestions: vi.fn(),
    analyzeAts: vi.fn(),
  },
}));

describe('Resume Editor, Live Preview, and 10 Templates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(client, 'performRefresh').mockResolvedValue({
      user: {
        id: 'u1',
        name: 'Samir Rao',
        email: 'samir@test.com',
        emailVerified: true,
        profile: {},
        preferences: {},
      },
      accessToken: 'tok_abc',
    });
  });

  it('updates live resume preview immediately as user edits form fields and switches templates', async () => {
    const user = userEvent.setup();
    resumeApi.create.mockResolvedValue({
      resume: {
        _id: 'res_99',
        title: 'Data Analyst Resume — Draft',
        category: 'data-analyst',
        templateId: 'ats-friendly',
        status: 'draft',
        personalInformation: { fullName: 'Samir Rao Updated', professionalTitle: 'Lead Data Analyst' },
      },
    });

    render(
      <MemoryRouter initialEntries={['/resume-editor/new?category=data-analyst']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/resume-editor/new" element={<ResumeEditorPage />} />
              <Route path="/resume-editor/:id" element={<ResumeEditorPage />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    const titleInput = await screen.findByLabelText(/professional title/i);
    await user.type(titleInput, 'Lead Data Analyst');

    // Verify live preview shows entered professional title immediately
    expect(await screen.findByText('Lead Data Analyst')).toBeInTheDocument();

    // Switch template and verify entered content is preserved
    const templateSelect = screen.getByLabelText(/select template/i);
    await user.selectOptions(templateSelect, 'creative');
    expect(screen.getByText('Lead Data Analyst')).toBeInTheDocument();

    // Save resume to backend API
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    await waitFor(() => expect(resumeApi.create).toHaveBeenCalled());
  });

  it('triggers all 5 AI Summary Enhancement actions and supports Career Objective and Undo', async () => {
    const user = userEvent.setup();
    aiApi.improveSummary.mockImplementation(async ({ text, action }) => ({
      improvedText: `[${action.toUpperCase()}] ${text}`,
      verificationNotice: 'Verify AI output against real experience.',
      source: 'engine',
    }));

    render(
      <MemoryRouter initialEntries={['/resume-editor/new?category=student']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/resume-editor/new" element={<ResumeEditorPage />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    const step2Btn = await screen.findByRole('button', { name: /2\./i });
    await user.click(step2Btn);

    const objectiveBox = await screen.findByLabelText(/career objective/i);
    await user.type(objectiveBox, 'CS student building React apps');

    for (const label of ['Improve', 'Rewrite', 'Shorten', 'Expand', 'Professionalize']) {
      await user.click(screen.getByRole('button', { name: new RegExp(`^${label}$`, 'i') }));
      await waitFor(() =>
        expect(objectiveBox.value).toContain(`[${label.toUpperCase()}]`)
      );
    }

    expect(aiApi.improveSummary).toHaveBeenCalledTimes(5);
    await user.click(screen.getByRole('button', { name: /undo last change/i }));
    expect(objectiveBox.value).not.toContain('[PROFESSIONALIZE]');
  });

  it('renders all 10 distinct resume templates with real entered user data', () => {
    const sampleUserResume = {
      title: 'Test Resume',
      category: 'software-developer',
      personalInformation: {
        fullName: 'Priya Nair',
        professionalTitle: 'Staff Engineer',
        email: 'priya@nair.dev',
      },
      summary: { description: 'Distributed systems architect.' },
      education: [{ id: 'e1', institution: 'IIT Delhi', degree: 'B.Tech', startDate: '2015', endDate: '2019' }],
      experience: [{ id: 'x1', company: 'ScaleCorp', jobTitle: 'Staff Engineer', startDate: '2022', current: true }],
      projects: [{ id: 'p1', name: 'EdgeRouter', technologies: ['Go', 'Redis'] }],
      skills: [{ id: 's1', name: 'Go', category: 'programming_language' }],
      certifications: [],
      achievements: [],
      languages: [],
      additionalSections: [],
    };

    expect(RESUME_TEMPLATES).toHaveLength(10);

    for (const tpl of RESUME_TEMPLATES) {
      const { unmount } = render(
        <ResumeRenderer resume={sampleUserResume} templateId={tpl.id} zoom={0.6} />
      );
      expect(screen.getByText('Priya Nair')).toBeInTheDocument();
      expect(screen.getByText('EdgeRouter')).toBeInTheDocument();
      unmount();
    }
  });

  it('displays all 10 templates on the Templates Gallery page', async () => {
    render(
      <MemoryRouter initialEntries={['/templates']}>
        <ToastProvider>
          <AuthProvider>
            <TemplatesPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Modern Professional' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'ATS-Friendly' })).toBeInTheDocument();
    const selectBtns = screen.getAllByRole('button', { name: /select template/i });
    expect(selectBtns).toHaveLength(10);
  });
});

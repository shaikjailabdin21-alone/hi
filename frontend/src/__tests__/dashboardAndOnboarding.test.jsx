import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { DashboardOverviewPage } from '../pages/dashboard/DashboardOverviewPage.jsx';
import { OnboardingPage } from '../pages/onboarding/OnboardingPage.jsx';
import { resumeApi } from '../api/resumeApi.js';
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

describe('Dashboard Loading & 21 Career Categories Onboarding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(client, 'performRefresh').mockResolvedValue({
      user: {
        id: 'u1',
        name: 'Elena Vance',
        email: 'elena@test.com',
        emailVerified: true,
        profile: {},
        preferences: {},
      },
      accessToken: 'tok_123',
    });
  });

  it('loads real authenticated dashboard stats and resumes from backend API', async () => {
    resumeApi.list.mockResolvedValue({
      resumes: [
        {
          _id: 'r1',
          title: 'Backend Engineer 2026',
          category: 'backend-developer',
          templateId: 'technical',
          status: 'completed',
          updatedAt: '2026-11-28T10:00:00.000Z',
          personalInformation: { fullName: 'Elena Vance' },
        },
      ],
      stats: {
        totalResumes: 1,
        draftResumes: 0,
        completedResumes: 1,
        recentlyEditedCount: 1,
      },
      recentActivity: [
        {
          _id: 'a1',
          action: 'resume_created',
          details: 'Created backend developer resume',
          createdAt: '2026-11-28T10:00:00.000Z',
        },
      ],
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ToastProvider>
          <AuthProvider>
            <DashboardOverviewPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Hello, Elena Vance!/i)).toBeInTheDocument();
    expect(screen.getByText('Backend Engineer 2026')).toBeInTheDocument();
    expect(screen.getByText('Created backend developer resume')).toBeInTheDocument();
  });

  it('displays career categories on onboarding and navigates to editor on selection', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/onboarding']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route
                path="/resume-editor/new"
                element={<div>New Resume Editor Loaded</div>}
              />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/What type of resume do you want to create\?/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Student Resume')).toBeInTheDocument();
    expect(screen.getByText('Data Analyst Resume')).toBeInTheDocument();
    expect(screen.getByText('Teacher Resume')).toBeInTheDocument();

    const selectButtons = screen.getAllByRole('button', { name: /select category/i });
    expect(selectButtons.length).toBe(21);

    await user.click(selectButtons[0]);
    await waitFor(() => {
      expect(screen.getByText('New Resume Editor Loaded')).toBeInTheDocument();
    });
  });
});

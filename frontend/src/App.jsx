import React from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { LandingPage } from './pages/landing/LandingPage.jsx';
import { LoginPage } from './pages/auth/LoginPage.jsx';
import { SignupPage } from './pages/auth/SignupPage.jsx';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.jsx';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage.jsx';
import { OnboardingPage } from './pages/onboarding/OnboardingPage.jsx';
import { DashboardOverviewPage } from './pages/dashboard/DashboardOverviewPage.jsx';
import { MyResumesPage } from './pages/dashboard/MyResumesPage.jsx';
import { ResumeEditorPage } from './pages/resume-editor/ResumeEditorPage.jsx';
import { TemplatesPage } from './pages/templates/TemplatesPage.jsx';
import { PreviewPage } from './pages/preview/PreviewPage.jsx';
import { AiAssistantPage } from './pages/ai-assistant/AiAssistantPage.jsx';
import { ProfilePage } from './pages/profile/ProfilePage.jsx';
import { SettingsPage } from './pages/settings/SettingsPage.jsx';
import { HelpPage } from './pages/help/HelpPage.jsx';

function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[#080D1B] text-white space-y-4">
      <p className="text-sm font-bold uppercase tracking-widest text-[#20D9F2]">404</p>
      <h1 className="text-3xl font-extrabold">Page not found</h1>
      <p className="text-sm text-slate-400 max-w-md">
        The requested Fullness Labs resume page does not exist.
      </p>
      <Link
        to="/"
        className="px-5 py-2.5 rounded-xl btn-primary-gradient text-sm font-semibold text-white"
      >
        Return Home
      </Link>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/verify-otp" element={<Navigate to="/login" replace />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/templates" element={<TemplatesPage />} />

      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <OnboardingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resume-selection"
        element={
          <ProtectedRoute>
            <OnboardingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardOverviewPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/resumes"
        element={
          <ProtectedRoute>
            <MyResumesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resume-editor/new"
        element={
          <ProtectedRoute>
            <ResumeEditorPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resume-editor/:id"
        element={
          <ProtectedRoute>
            <ResumeEditorPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/preview/:id"
        element={
          <ProtectedRoute>
            <PreviewPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai-assistant"
        element={
          <ProtectedRoute>
            <AiAssistantPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/help"
        element={
          <ProtectedRoute>
            <HelpPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

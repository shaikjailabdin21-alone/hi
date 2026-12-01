import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight } from 'lucide-react';
import { AuthShell } from './AuthShell.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { authApi } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function SignupPage() {
  const navigate = useNavigate();
  const { setAuthenticatedSession } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) {
      next.name = 'Full name must be at least 2 characters';
    }
    if (!form.email.trim() || !form.email.includes('@')) {
      next.email = 'Please enter a valid email address';
    }
    if (
      form.password.length < 8 ||
      !/[A-Z]/.test(form.password) ||
      !/[a-z]/.test(form.password) ||
      !/[0-9]/.test(form.password)
    ) {
      next.password =
        'Use at least 8 characters with uppercase, lowercase, and a number';
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match';
    }
    if (!form.acceptedTerms) {
      next.acceptedTerms = 'Please accept the Terms & Privacy Policy';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const data = await authApi.register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        acceptedTerms: form.acceptedTerms,
      });
      setAuthenticatedSession(data);
      toast.success(`Welcome to Fullness Labs, ${data.user.name}! Choose your career track to begin.`);
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Registration failed');
      if (err.details?.length) {
        const mapped = {};
        for (const item of err.details) {
          if (item.field) mapped[item.field] = item.message;
        }
        setErrors((prev) => ({ ...prev, ...mapped }));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start building career-focused resumes with AI assistance."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
          >
            {serverError}
          </div>
        )}

        <Input
          label="Full Name"
          name="name"
          icon={User}
          placeholder="Jordan Rivera"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          error={errors.name}
          required
        />

        <Input
          label="Email Address"
          name="email"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          error={errors.email}
          required
        />

        <Input
          label="Password"
          name="password"
          type="password"
          icon={Lock}
          placeholder="Min 8 chars, upper, lower & number"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          error={errors.password}
          required
        />

        <Input
          label="Confirm Password"
          name="confirmPassword"
          type="password"
          icon={Lock}
          placeholder="Re-enter your password"
          value={form.confirmPassword}
          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          error={errors.confirmPassword}
          required
        />

        <div className="space-y-1">
          <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.acceptedTerms}
              onChange={(e) => setForm({ ...form, acceptedTerms: e.target.checked })}
              className="mt-0.5 rounded border-slate-600 bg-[#0D1426] text-[#7548F5] focus:ring-[#20D9F2]"
            />
            <span>
              I agree to the Fullness Labs Terms of Service and Privacy Policy for storing my
              resume data securely.
            </span>
          </label>
          {errors.acceptedTerms && (
            <p className="text-xs text-rose-400">{errors.acceptedTerms}</p>
          )}
        </div>

        <Button type="submit" loading={submitting} className="w-full">
          Create Account
          <ArrowRight className="h-4 w-4" />
        </Button>

        <p className="text-center text-xs text-slate-400 pt-2">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#20D9F2] hover:underline">
            Login
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, KeyRound, Lock, RefreshCw } from 'lucide-react';
import { AuthShell } from './AuthShell.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { authApi } from '../../api/authApi.js';
import { useToast } from '../../context/ToastContext.jsx';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    email: searchParams.get('email') || '',
    otp: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(form.otp)) {
      setError('Please enter the 6-digit reset code.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword({
        email: form.email.trim().toLowerCase(),
        otp: form.otp.trim(),
        newPassword: form.newPassword,
        confirmPassword: form.confirmPassword,
      });
      toast.success('Password updated! Please log in with your new password.');
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Password reset failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (cooldown > 0 || !form.email.trim()) return;
    try {
      await authApi.resendOtp({
        email: form.email.trim().toLowerCase(),
        purpose: 'password_reset',
      });
      setCooldown(60);
      toast.success('Reset code sent.');
    } catch (err) {
      setError(err.message || 'Unable to resend code');
    }
  }

  return (
    <AuthShell
      title="Create a new password"
      subtitle="Verify your reset code and set a strong new password."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
          >
            {error}
          </div>
        )}

        <Input
          label="Email Address"
          name="email"
          type="email"
          icon={Mail}
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />

        <Input
          label="6-Digit Reset Code"
          name="otp"
          icon={KeyRound}
          placeholder="123456"
          maxLength={6}
          value={form.otp}
          onChange={(e) =>
            setForm({ ...form, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })
          }
          className="tracking-[0.35em] font-mono text-center"
          required
        />

        <Input
          label="New Password"
          name="newPassword"
          type="password"
          icon={Lock}
          placeholder="Min 8 chars, upper, lower & number"
          value={form.newPassword}
          onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
          required
        />

        <Input
          label="Confirm New Password"
          name="confirmPassword"
          type="password"
          icon={Lock}
          value={form.confirmPassword}
          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          required
        />

        <Button type="submit" loading={submitting} className="w-full">
          Reset Password
        </Button>

        <div className="flex items-center justify-between pt-2 text-xs">
          <button
            type="button"
            disabled={cooldown > 0 || !form.email.trim()}
            onClick={handleResend}
            className="inline-flex items-center gap-1.5 font-semibold text-[#20D9F2] disabled:text-slate-500"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
          </button>
          <Link to="/login" className="text-slate-400 hover:text-white">
            Back to Login
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}

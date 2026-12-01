import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, KeyRound, RefreshCw } from 'lucide-react';
import { AuthShell } from './AuthShell.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { authApi } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function VerifyOtpPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuthenticatedSession } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleVerify(e) {
    e.preventDefault();
    setError('');

    if (!email.trim() || !/^\d{6}$/.test(otp.trim())) {
      setError('Enter your email and the 6-digit numeric verification code.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.verifyOtp({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      setAuthenticatedSession(data);
      toast.success('Email verified! Choose your career track to begin.');
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setError(err.message || 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (cooldown > 0 || !email.trim()) return;
    setError('');
    setResending(true);
    try {
      const meta = await authApi.resendOtp({
        email: email.trim().toLowerCase(),
        purpose: 'email_verification',
      });
      setCooldown(meta.resendCooldownSeconds || 60);
      toast.success('A fresh 6-digit verification code has been sent.');
    } catch (err) {
      const retryAfter = err.details?.[0]?.retryAfter;
      if (retryAfter) setCooldown(retryAfter);
      setError(err.message || 'Unable to resend code');
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthShell
      title="Verify your email"
      subtitle="Enter the 6-digit code sent to your inbox to activate your Fullness Labs account."
    >
      <form onSubmit={handleVerify} className="space-y-4">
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Input
          label="6-Digit Verification Code"
          name="otp"
          icon={KeyRound}
          placeholder="123456"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          className="tracking-[0.35em] font-mono text-center text-base"
          required
        />

        <Button type="submit" loading={submitting} className="w-full">
          Verify &amp; Continue
        </Button>

        <div className="flex items-center justify-between pt-2 text-xs">
          <button
            type="button"
            disabled={cooldown > 0 || resending || !email.trim()}
            onClick={handleResend}
            className="inline-flex items-center gap-1.5 font-semibold text-[#20D9F2] disabled:text-slate-500 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend OTP'}
          </button>

          <Link to="/login" className="text-slate-400 hover:text-white">
            Back to Login
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}

import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Mail, Save } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { DashboardSkeleton } from '../../components/ui/Skeleton.jsx';
import { userApi } from '../../api/userApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CAREER_CATEGORIES } from '../../constants/careerCategories.js';

export function ProfilePage() {
  const { setUser } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userRecord, setUserRecord] = useState(null);
  const [form, setForm] = useState({
    name: '',
    avatarUrl: '',
    headline: '',
    defaultCareerCategory: 'software-developer',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    website: '',
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await userApi.getProfile();
        if (!active) return;
        const u = data.user;
        setUserRecord(u);
        setForm({
          name: u.name || '',
          avatarUrl: u.profile?.avatarUrl || '',
          headline: u.profile?.headline || '',
          defaultCareerCategory: u.profile?.defaultCareerCategory || 'software-developer',
          phone: u.profile?.phone || '',
          location: u.profile?.location || '',
          linkedin: u.profile?.linkedin || '',
          github: u.profile?.github || '',
          website: u.profile?.website || '',
        });
      } catch (err) {
        if (active) toast.error(err.message || 'Unable to load profile');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [toast]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error('Full name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const data = await userApi.updateProfile({
        name: form.name.trim(),
        profile: {
          avatarUrl: form.avatarUrl.trim(),
          headline: form.headline.trim(),
          defaultCareerCategory: form.defaultCareerCategory,
          phone: form.phone.trim(),
          location: form.location.trim(),
          linkedin: form.linkedin.trim(),
          github: form.github.trim(),
          website: form.website.trim(),
        },
      });
      setUserRecord(data.user);
      setUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  }

  const initials = (form.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <DashboardLayout pageTitle="Profile">
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="max-w-4xl space-y-6">
          <div className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center gap-5">
            {form.avatarUrl ? (
              <img
                src={form.avatarUrl}
                alt={form.name}
                className="h-20 w-20 rounded-2xl object-cover border-2 border-[#20D9F2]/50"
              />
            ) : (
              <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-[#7548F5] to-[#20D9F2] flex items-center justify-center text-2xl font-extrabold text-white shrink-0">
                {initials}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-bold text-white">{userRecord?.name}</h2>
                {userRecord?.emailVerified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-300 flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#20D9F2]" />
                {userRecord?.email}
              </p>
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Account created{' '}
                {userRecord?.createdAt
                  ? new Date(userRecord.createdAt).toLocaleDateString()
                  : 'N/A'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-5">
            <h3 className="text-lg font-bold text-white">Default Resume Contact Profile</h3>
            <p className="text-xs text-slate-400">
              Information saved here pre-fills Step 1 when you create a new resume.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <Input
                label="Professional Headline"
                placeholder="e.g. Full Stack Engineer"
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
              />
              <Input
                label="Phone"
                placeholder="+1 (555) 123-4567"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <Input
                label="Location"
                placeholder="City, State / Country"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
              <Input
                label="LinkedIn URL"
                placeholder="https://linkedin.com/in/..."
                value={form.linkedin}
                onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
              />
              <Input
                label="GitHub URL"
                placeholder="https://github.com/..."
                value={form.github}
                onChange={(e) => setForm({ ...form, github: e.target.value })}
              />
              <Input
                label="Personal Website (Optional)"
                placeholder="https://..."
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
              />
              <Input
                label="Avatar Image URL (Optional)"
                placeholder="https://..."
                value={form.avatarUrl}
                onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Default Career Category
              </label>
              <select
                value={form.defaultCareerCategory}
                onChange={(e) =>
                  setForm({ ...form, defaultCareerCategory: e.target.value })
                }
                className="w-full sm:w-80 rounded-xl bg-[#0D1426] border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#20D9F2]"
              >
                {CAREER_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" />
                Save Profile Changes
              </Button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}

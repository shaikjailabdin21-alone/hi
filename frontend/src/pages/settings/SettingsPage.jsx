import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Bell, LogOut, Trash2, ShieldAlert, Save } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { DashboardSkeleton } from '../../components/ui/Skeleton.jsx';
import { userApi } from '../../api/userApi.js';
import { authApi } from '../../api/authApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { RESUME_TEMPLATES } from '../../constants/templates.js';

export function SettingsPage() {
  const { setUser, logout, clearAuth } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState([]);
  const [prefs, setPrefs] = useState({
    emailNotifications: true,
    productUpdates: true,
    atsReminders: true,
    defaultTemplateId: 'modern-professional',
    compactPreview: false,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteForm, setDeleteForm] = useState({ password: '', confirmation: '' });
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await userApi.getProfile();
        if (!active) return;
        setSessions(data.activeSessions || []);
        if (data.user?.preferences) {
          setPrefs((prev) => ({ ...prev, ...data.user.preferences }));
        }
      } catch (err) {
        if (active) toast.error(err.message || 'Unable to load settings');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [toast]);

  async function handleSavePreferences(e) {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const data = await userApi.updateProfile({ preferences: prefs });
      setUser(data.user);
      toast.success('Preferences saved');
    } catch (err) {
      toast.error(err.message || 'Unable to save preferences');
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPw(true);
    try {
      await userApi.changePassword(pwForm);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated. Active refresh sessions have been reset.');
    } catch (err) {
      toast.error(err.message || 'Unable to update password');
    } finally {
      setSavingPw(false);
    }
  }

  async function handleLogoutAll() {
    try {
      await authApi.logoutAll();
      clearAuth();
      toast.info('Signed out from all devices');
      navigate('/login');
    } catch (err) {
      toast.error(err.message || 'Failed to revoke sessions');
    }
  }

  async function handleDeleteAccount(e) {
    e.preventDefault();
    setDeleting(true);
    try {
      await userApi.deleteAccount(deleteForm);
      clearAuth();
      toast.info('Your account and all resumes have been permanently deleted.');
      navigate('/');
    } catch (err) {
      toast.error(err.message || 'Account deletion failed');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <DashboardLayout pageTitle="Account Settings">
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="max-w-4xl space-y-6">
          {/* Appearance Theme */}
          <div className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">Appearance</h2>
              <p className="text-xs text-slate-400">
                Choose between Dark Navy and crisp Light Mode across the workspace (exported A4 resume PDFs always stay print-white).
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-[#0D1426] border border-slate-800 p-1 shrink-0">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  theme === 'dark' ? 'bg-[#7548F5] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Dark Mode
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  theme === 'light' ? 'bg-[#7548F5] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Light Mode
              </button>
            </div>
          </div>

          {/* Preferences */}
          <form onSubmit={handleSavePreferences} className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#20D9F2]" />
              <h2 className="text-lg font-bold text-white">Account &amp; Notification Preferences</h2>
            </div>

            <div className="space-y-3 pt-1">
              {[
                {
                  key: 'emailNotifications',
                  label: 'Email notifications for account & security events',
                },
                {
                  key: 'atsReminders',
                  label: 'ATS completeness reminders inside resume editor',
                },
                {
                  key: 'productUpdates',
                  label: 'New resume template & AI assistant updates',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[#0D1426] border border-slate-800 cursor-pointer"
                >
                  <span className="text-sm text-slate-200">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs[item.key])}
                    onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                    className="rounded border-slate-600 bg-[#151D32] text-[#7548F5]"
                  />
                </label>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Default Resume Template
              </label>
              <select
                value={prefs.defaultTemplateId}
                onChange={(e) => setPrefs({ ...prefs, defaultTemplateId: e.target.value })}
                className="w-full sm:w-80 rounded-xl bg-[#0D1426] border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100"
              >
                {RESUME_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name} ({tpl.layoutBadge})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={savingPrefs}>
                <Save className="h-4 w-4" />
                Save Preferences
              </Button>
            </div>
          </form>

          {/* Change Password */}
          <form onSubmit={handleChangePassword} className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-[#20D9F2]" />
              <h2 className="text-lg font-bold text-white">Change Password</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Current Password"
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                required
              />
              <Input
                label="New Password"
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                required
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={savingPw}>
                Update Password
              </Button>
            </div>
          </form>

          {/* Sessions */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">Session Management</h2>
                <p className="text-xs text-slate-400">
                  Rotating refresh tokens stored securely in MongoDB ({sessions.length} active).
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await logout();
                    navigate('/login');
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </Button>
                <Button variant="outline" size="sm" onClick={handleLogoutAll}>
                  Logout All Devices
                </Button>
              </div>
            </div>

            {sessions.length > 0 && (
              <div className="space-y-2">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#0D1426] border border-slate-800 text-xs"
                  >
                    <span className="text-slate-200 truncate max-w-md">{s.userAgent}</span>
                    <span className="text-slate-400">
                      Started {new Date(s.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Danger Zone */}
          <div className="rounded-2xl border border-rose-500/40 bg-rose-950/15 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-rose-200 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-400" />
                Delete Account Permanently
              </h2>
              <p className="text-xs text-rose-200/75">
                Removes your profile, all saved resumes, active sessions, and activity logs.
              </p>
            </div>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" />
              Delete Account
            </Button>
          </div>
        </div>
      )}

      <Modal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Confirm Account Deletion"
        subtitle="Permanent and irreversible action"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <p className="text-xs text-slate-300">
            Enter your password and type <strong className="text-rose-300">DELETE</strong> to
            permanently remove your account and all saved resumes.
          </p>
          <Input
            label="Password"
            type="password"
            value={deleteForm.password}
            onChange={(e) => setDeleteForm({ ...deleteForm, password: e.target.value })}
            required
          />
          <Input
            label='Type "DELETE" to confirm'
            value={deleteForm.confirmation}
            onChange={(e) => setDeleteForm({ ...deleteForm, confirmation: e.target.value })}
            required
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={deleting}>
              Permanently Delete Account
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

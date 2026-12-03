import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Loader2, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import type { User } from '../types';

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [farm, setFarm] = useState(user?.farm || '');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    if (name.trim().length < 2) {
      setProfileErr('Name must be at least 2 characters.');
      return;
    }

    setProfileBusy(true);
    try {
      const res = await api<{ user: User }>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim(), farm: farm.trim() || undefined })
      });
      setUser(res.user);
      setProfileMsg('Profile updated.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setProfileBusy(false);
    }
  };

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');

    if (!currentPassword) {
      setPwErr('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPwErr('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwErr('New passwords do not match.');
      return;
    }

    setPwBusy(true);
    try {
      const res = await api<{ message: string }>('/users/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword })
      });
      setPwMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : 'Unable to change password.');
    } finally {
      setPwBusy(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-4xl font-medium sm:text-5xl">Profile & Account</h1>
        <p className="mt-1 text-bark-600">Manage your grower account details and password.</p>
      </div>

      <div className="card flex flex-wrap items-center gap-4 p-6">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-forest-700 font-display text-2xl text-white">
          {user?.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-2xl font-medium">{user?.name}</h2>
            <span className="rounded-full bg-forest-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-forest-700 ring-1 ring-forest-200">
              {user?.role}
            </span>
          </div>
          <p className="truncate text-sm text-bark-500">{user?.email}</p>
          {user?.createdAt && (
            <p className="mt-0.5 text-xs text-bark-500">Member since {formatDate(user.createdAt)}</p>
          )}
        </div>
      </div>

      <form onSubmit={saveProfile} className="card space-y-4 p-6">
        <h2 className="text-2xl font-medium">Account settings</h2>

        <div>
          <label htmlFor="profile-name" className="block text-sm font-medium text-forest-900">
            Full name
          </label>
          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="profile-farm" className="block text-sm font-medium text-forest-900">
            Farm or organization
          </label>
          <input
            id="profile-farm"
            type="text"
            value={farm}
            onChange={(e) => setFarm(e.target.value)}
            placeholder="Optional farm name"
            className="input-field mt-1.5"
          />
        </div>

        {profileErr && <p className="text-sm font-medium text-alert">{profileErr}</p>}
        {profileMsg && (
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-700">
            <CheckCircle2 size={16} />
            {profileMsg}
          </p>
        )}

        <div className="pt-1">
          <button type="submit" disabled={profileBusy} className="btn-primary">
            {profileBusy ? <Loader2 size={16} className="animate-spin" /> : 'Save changes'}
          </button>
        </div>
      </form>

      <form onSubmit={changePassword} className="card space-y-4 p-6">
        <h2 className="text-2xl font-medium">Change password</h2>

        <div>
          <label htmlFor="pw-current" className="block text-sm font-medium text-forest-900">
            Current password
          </label>
          <div className="relative mt-1.5">
            <input
              id="pw-current"
              type={showCurrent ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-field pr-10"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              aria-label={showCurrent ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-bark-500 hover:text-forest-800"
            >
              {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="pw-new" className="block text-sm font-medium text-forest-900">
            New password
          </label>
          <div className="relative mt-1.5">
            <input
              id="pw-new"
              type={showNew ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="input-field pr-10"
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              aria-label={showNew ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-bark-500 hover:text-forest-800"
            >
              {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="pw-confirm" className="block text-sm font-medium text-forest-900">
            Confirm new password
          </label>
          <input
            id="pw-confirm"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>

        {pwErr && <p className="text-sm font-medium text-alert">{pwErr}</p>}
        {pwMsg && (
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-700">
            <CheckCircle2 size={16} />
            {pwMsg}
          </p>
        )}

        <div className="pt-1">
          <button type="submit" disabled={pwBusy} className="btn-primary">
            {pwBusy ? <Loader2 size={16} className="animate-spin" /> : 'Update password'}
          </button>
        </div>
      </form>

      <button type="button" onClick={handleLogout} className="btn-ghost w-full !text-alert">
        <LogOut size={17} />
        Sign out of MycoShield
      </button>
    </div>
  );
}

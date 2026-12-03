import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [farm, setFarm] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (name.trim().length < 2) nextErrors.name = 'Enter your name (at least 2 characters).';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (password.length < 8) nextErrors.password = 'Password must be at least 8 characters.';
    if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords do not match.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      await register({
        name: name.trim(),
        farm: farm.trim() || undefined,
        email: email.trim(),
        password
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Registration failed.' });
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-bark-50 px-4 py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <Link to="/" className="flex items-center justify-center gap-2.5 text-forest-900">
          <Logo size={34} className="text-forest-700" />
          <span className="font-display text-3xl font-medium">MycoShield</span>
        </Link>

        <h1 className="mt-6 text-center text-3xl font-medium">Create your account</h1>
        <p className="mt-1 text-center text-sm text-bark-500">
          Start screening oyster mushroom batches in minutes.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label className="block text-sm font-medium text-forest-900" htmlFor="reg-name">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="input-field mt-1.5"
            />
            {errors.name && <p className="mt-1 text-xs font-medium text-alert">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-forest-900" htmlFor="reg-farm">
              Farm or organization (optional)
            </label>
            <input
              id="reg-farm"
              type="text"
              autoComplete="organization"
              value={farm}
              onChange={(e) => setFarm(e.target.value)}
              placeholder="Oyster cultivation unit"
              className="input-field mt-1.5"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-forest-900" htmlFor="reg-email">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="grower@farm.com"
              className="input-field mt-1.5"
            />
            {errors.email && <p className="mt-1 text-xs font-medium text-alert">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-forest-900" htmlFor="reg-password">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="input-field pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-bark-500 hover:text-forest-800"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs font-medium text-alert">{errors.password}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-forest-900" htmlFor="reg-confirm">
              Confirm password
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-confirm"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat your password"
                className="input-field pr-10"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-bark-500 hover:text-forest-800"
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-alert">{errors.confirmPassword}</p>
            )}
          </div>

          {errors.form && (
            <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-alert">
              {errors.form}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full !py-3">
            {busy ? <Loader2 size={18} className="animate-spin" /> : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-bark-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-forest-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

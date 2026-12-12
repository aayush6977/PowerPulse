import React, { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { loginSchema, registerSchema } from '@powerpulse/shared';
import { useAuth } from '../context/AuthContext';
import { ApiClientError } from '../lib/api';

function SculptedEnergyArtwork() {
  return (
    <svg
      viewBox="0 0 520 380"
      className="w-full h-auto select-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="sageAura" cx="50%" cy="44%" r="50%">
          <stop offset="0%" stopColor="#f7f4ee" stopOpacity="0.32" />
          <stop offset="55%" stopColor="#7da398" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#1f2f2c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="duneSage" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#a6c0b7" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#3b5b54" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="duneTerracotta" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e5b183" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#aa622c" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id="ivoryArc" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f7f4ee" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#f7f4ee" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#f7f4ee" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id="terracottaNode" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fbfaf7" stopOpacity="1" />
          <stop offset="45%" stopColor="#d9945b" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#d9945b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft Aura & Sculpted Rings */}
      <circle cx="260" cy="172" r="156" fill="url(#sageAura)" />
      <circle
        cx="260"
        cy="172"
        r="138"
        fill="none"
        stroke="#cadbd4"
        strokeOpacity="0.22"
        strokeWidth="1.2"
      />
      <ellipse
        cx="260"
        cy="172"
        rx="138"
        ry="52"
        fill="none"
        stroke="#cadbd4"
        strokeOpacity="0.16"
        strokeWidth="1"
      />
      <ellipse
        cx="260"
        cy="172"
        rx="68"
        ry="138"
        fill="none"
        stroke="#cadbd4"
        strokeOpacity="0.16"
        strokeWidth="1"
      />

      {/* Luminous Energy Arcs connecting meter consoles */}
      <path
        d="M 88 260 Q 170 60 260 220"
        fill="none"
        stroke="url(#ivoryArc)"
        strokeWidth="2.2"
      />
      <path
        d="M 432 260 Q 350 60 260 220"
        fill="none"
        stroke="url(#ivoryArc)"
        strokeWidth="2.2"
      />
      <path
        d="M 88 260 Q 260 26 432 260"
        fill="none"
        stroke="url(#ivoryArc)"
        strokeWidth="1.8"
        strokeOpacity="0.8"
      />

      {/* Glowing Terracotta & Ivory Nodes */}
      <circle cx="260" cy="52" r="14" fill="url(#terracottaNode)" />
      <circle cx="158" cy="112" r="11" fill="url(#terracottaNode)" />
      <circle cx="362" cy="112" r="11" fill="url(#terracottaNode)" />
      <circle cx="212" cy="144" r="8" fill="url(#terracottaNode)" />
      <circle cx="308" cy="144" r="8" fill="url(#terracottaNode)" />

      {/* Sculpted Wave Hills (Echoing Image 2) */}
      <path
        d="M 24 316 Q 115 215 208 265 T 390 232 T 496 316 Z"
        fill="url(#duneSage)"
      />
      <path
        d="M 52 316 Q 155 245 258 278 T 456 262 L 496 316 Z"
        fill="url(#duneTerracotta)"
      />

      {/* Center Tactile Bento Display Console */}
      <g transform="translate(174, 186)">
        <rect
          x="6"
          y="0"
          width="160"
          height="104"
          rx="16"
          fill="#f7f4ee"
          stroke="#ffffff"
          strokeWidth="1.5"
        />
        <circle cx="22" cy="16" r="4" fill="#d9945b" />
        <rect x="34" y="13" width="52" height="6" rx="3" fill="#cadbd4" />
        {/* Mini Pie Dial + Sculpted Bars inside card */}
        <circle cx="52" cy="58" r="22" fill="#e7efec" />
        <path d="M 52 58 L 52 36 A 22 22 0 0 1 74 58 Z" fill="#d9945b" />
        <path d="M 52 58 L 74 58 A 22 22 0 0 1 36 74 Z" fill="#5e8b80" />
        <rect x="88" y="60" width="12" height="24" rx="4" fill="#7da398" />
        <rect x="106" y="48" width="12" height="36" rx="4" fill="#5e8b80" />
        <rect x="124" y="38" width="12" height="46" rx="4" fill="#d9945b" />
        <rect x="142" y="54" width="12" height="30" rx="4" fill="#7da398" />
      </g>

      {/* Left Mini Console */}
      <g transform="translate(48, 232)">
        <rect
          x="0"
          y="0"
          width="76"
          height="52"
          rx="12"
          fill="#e7efec"
          stroke="#ffffff"
          strokeWidth="1.2"
        />
        <circle cx="14" cy="14" r="3.5" fill="#d9945b" />
        <rect x="14" y="26" width="48" height="6" rx="3" fill="#5e8b80" />
        <rect x="14" y="36" width="32" height="5" rx="2.5" fill="#a6c0b7" />
      </g>

      {/* Right Mini Console */}
      <g transform="translate(396, 232)">
        <rect
          x="0"
          y="0"
          width="76"
          height="52"
          rx="12"
          fill="#f7f4ee"
          stroke="#ffffff"
          strokeWidth="1.2"
        />
        <circle cx="14" cy="14" r="3.5" fill="#5e8b80" />
        <rect x="14" y="26" width="48" height="6" rx="3" fill="#d9945b" />
        <rect x="14" y="36" width="36" height="5" rx="2.5" fill="#cadbd4" />
      </g>

      <line
        x1="24"
        y1="316"
        x2="496"
        y2="316"
        stroke="#f7f4ee"
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function AuthPage() {
  const { user, login, register } = useAuth();
  const [searchParams] = useSearchParams();
  const initialMode =
    searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(searchParams.get('mode') === 'register' ? 'register' : 'login');
  }, [searchParams]);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'login') {
      const parsed = loginSchema.safeParse({ email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Please check your login details.');
        return;
      }
      setSubmitting(true);
      try {
        await login(parsed.data.email, parsed.data.password);
      } catch (err) {
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'Unable to sign in. Please try again.'
        );
      } finally {
        setSubmitting(false);
      }
    } else {
      const parsed = registerSchema.safeParse({ name, email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Please check your account details.');
        return;
      }
      setSubmitting(true);
      try {
        await register(parsed.data.name, parsed.data.email, parsed.data.password);
      } catch (err) {
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'Unable to create account. Please try again.'
        );
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="min-h-screen sage-sculpt-backdrop flex items-center justify-center p-4 sm:p-8 lg:p-10">
      <div className="w-full max-w-5xl rounded-3xl overflow-hidden shadow-2xl border border-white/75 bg-ivory-100 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Sculpted Sage Showcase Panel (Image 1 structure + Image 2 palette) */}
        <div className="lg:col-span-6 sage-showcase-panel text-ivory-50 p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden min-h-[260px] lg:min-h-[540px]">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2.5">
              <span className="tactile-pin" />
              <span className="text-xl sm:text-2xl font-bold tracking-tight text-ivory-50">
                PowerPulse
              </span>
            </div>
            <span className="rounded-full bg-white/10 border border-white/15 px-3 py-0.5 text-[11px] font-semibold text-terracotta-200">
              Energy Ledger
            </span>
          </div>

          <div className="my-4 lg:my-2">
            <SculptedEnergyArtwork />
          </div>

          <div className="flex items-center justify-between text-xs text-sage-200">
            <span className="font-semibold tracking-wide uppercase text-ivory-100">
              PowerPulse Tracker
            </span>
            <span className="text-sage-300 hidden sm:inline">
              Manual &amp; CSV Meter Analysis
            </span>
          </div>
        </div>

        {/* Right Warm Ivory Form Panel (Image 1 form structure + Image 2 tactile ivory) */}
        <div className="lg:col-span-6 bg-ivory-100 px-6 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-12 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="inline-flex items-center gap-2">
                <span className="tactile-pin" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-sage-600">
                  Account Access
                </span>
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-sage-700 hover:text-sage-950 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Home</span>
              </Link>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-sage-950 tracking-tight">
              {mode === 'login' ? 'Login' : 'Create Account'}
            </h1>
            <p className="text-xs sm:text-sm text-sage-600 mt-1">
              {mode === 'login' ? (
                <>
                  Welcome To <span className="font-semibold text-sage-800">PowerPulse</span> Website
                </>
              ) : (
                <>
                  Create your <span className="font-semibold text-sage-800">PowerPulse</span> energy ledger account
                </>
              )}
            </p>

            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="mt-7 space-y-4"
            >
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700"
                >
                  {error}
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-sm font-medium text-sage-800 mb-1.5"
                  >
                    Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Oak Street Residence"
                    className="w-full rounded-xl border border-sage-200 bg-ivory-50 px-3.5 py-2.5 text-sm text-sage-950 placeholder:text-sage-400 shadow-inner focus:bg-white focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-500/20"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-medium text-sage-800 mb-1.5"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-sage-200 bg-ivory-50 px-3.5 py-2.5 text-sm text-sage-950 placeholder:text-sage-400 shadow-inner focus:bg-white focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-medium text-sage-800 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                  className="w-full rounded-xl border border-sage-200 bg-ivory-50 px-3.5 py-2.5 text-sm text-sage-950 placeholder:text-sage-400 shadow-inner focus:bg-white focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-500/20"
                />
                <p className="mt-1.5 text-[11px] text-sage-600">
                  {mode === 'login'
                    ? 'Private per-user readings & bill estimates.'
                    : 'Minimum 8 characters. Passwords are hashed securely.'}
                </p>
              </div>

              {/* Reference-matched Dark Primary + Ivory Outlined Secondary */}
              <div className="pt-3 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sage-950 px-7 py-2.5 text-sm font-semibold text-ivory-50 shadow-pill hover:bg-sage-900 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-900"
                >
                  {submitting
                    ? mode === 'login'
                      ? 'Signing in...'
                      : 'Creating...'
                    : mode === 'login'
                    ? 'Login'
                    : 'Create Account'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode((prev) => (prev === 'login' ? 'register' : 'login'));
                    setError(null);
                  }}
                  className="flex-1 min-w-[150px] rounded-xl border border-sage-300 bg-ivory-50 px-5 py-2.5 text-sm font-medium text-sage-900 shadow-pill hover:bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
                >
                  {mode === 'login' ? 'Create Account' : 'Back to Login'}
                </button>
              </div>
            </form>
          </div>

          <div className="mt-8 pt-4 border-t border-sage-200/70 text-xs text-sage-700 space-y-1">
            <div className="flex items-center gap-4">
              <span className="font-semibold text-sage-900 w-20">Input Mode</span>
              <span className="text-sage-600">Manual entry &amp; CSV (`date,kwh,note`)</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-semibold text-sage-900 w-20">Scope</span>
              <span className="text-sage-600">Does not measure live electricity hardware</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

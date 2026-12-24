import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { ASSETS } from '../data/catalog';
import { registerLocalAccount, signInLocalAccount } from '../utils/storage';
import type { UserProfileState } from '../types/reelboost';
import { BrandMark } from './BrandMark';

interface AuthScreenProps {
  onAuthenticated: (profile: UserProfileState) => void;
  onContinueGuest: () => void;
}

export function AuthScreen({ onAuthenticated, onContinueGuest }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [niche, setNiche] = useState('Reels & Short-Form Video');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response =
        mode === 'signup'
          ? await registerLocalAccount({ name, email, password, niche })
          : await signInLocalAccount({ email, password });

      if (response.error || !response.profile) {
        setError(response.error || 'Could not complete authentication.');
        return;
      }
      onAuthenticated(response.profile);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#080B14] text-slate-100 grid lg:grid-cols-12">
      {/* Left Visual Editorial Panel on Desktop */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-[#0C1020] flex-col justify-between p-10">
        <img
          src={ASSETS.heroStudio}
          alt="ReelBoost AI creator filming studio setup"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#080B14] via-[#080B14]/65 to-[#080B14]/35"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <BrandMark size="md" />
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="text-xs font-medium text-violet-300 tracking-wide mb-3">
            Built for Instagram Reels · Facebook · YouTube · BGMI
          </p>
          <h2 className="font-display text-4xl font-bold leading-tight text-white">
            Write hooks, bilingual captions, and full reel scripts faster.
          </h2>
          <p className="mt-4 text-sm text-slate-300 leading-relaxed">
            Ten focused AI creator tools powered by Gemini on the server—paired with video upload analysis, daily usage tracking, and ready-to-paste Hindi and English outputs.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-6 border-t border-white/10 pt-6">
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">10</p>
              <p className="text-xs text-slate-400 mt-1">Creator tools</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">4</p>
              <p className="text-xs text-slate-400 mt-1">Language modes</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">12 MB</p>
              <p className="text-xs text-slate-400 mt-1">Video clip upload</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="lg:col-span-6 flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md animate-enter">
          <div className="lg:hidden mb-8">
            <BrandMark size="md" />
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {mode === 'login' ? 'Welcome back' : 'Create your studio account'}
          </h1>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            {mode === 'login'
              ? 'Sign in to access your saved history, daily credits, and creator profile on this device.'
              : 'Set up your local creator profile. Your password is salted and hashed before saving on this device.'}
          </p>

          {/* Segmented Mode Toggle */}
          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-[#101524] p-1 border border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                mode === 'login'
                  ? 'brand-gradient text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                mode === 'signup'
                  ? 'brand-gradient text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Creator Name
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Verma"
                    className="w-full min-h-[48px] rounded-xl border border-white/10 bg-[#101524] pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 transition-colors"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[48px] rounded-xl border border-white/10 bg-[#101524] pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                  className="w-full min-h-[48px] rounded-xl border border-white/10 bg-[#101524] pl-10 pr-12 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-niche" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Primary Niche
                </label>
                <select
                  id="auth-niche"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-white/10 bg-[#101524] px-3.5 text-sm text-white focus:border-violet-500 transition-colors"
                >
                  <option value="Reels & Short-Form Video">Reels & Short-Form Video</option>
                  <option value="BGMI & Mobile Gaming">BGMI & Mobile Gaming</option>
                  <option value="Tech & Gadgets">Tech & Gadgets</option>
                  <option value="Fitness & Lifestyle">Fitness & Lifestyle</option>
                  <option value="Food & Travel">Food & Travel</option>
                  <option value="Motivation & Finance">Motivation & Finance</option>
                </select>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl brand-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60 shadow-lg shadow-violet-950/50"
            >
              <span>{submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs text-slate-500">or</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            onClick={onContinueGuest}
            className="w-full min-h-[48px] rounded-xl border border-white/10 bg-[#101524] hover:bg-[#151C2F] text-sm font-medium text-slate-200 transition-colors"
          >
            Continue as Guest
          </button>

          <p className="mt-5 text-xs text-slate-500 leading-relaxed text-center">
            Cloud sync and Google sign-in are turned off because Firebase setup was skipped. Accounts, credits, and saved outputs are stored locally on this device while AI requests run securely on the server.
          </p>
        </div>
      </div>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { CreditCard, History, Save, Settings } from 'lucide-react';
import { getPlanById } from '../data/catalog';
import type { AppPage, HistoryItem, UserProfileState } from '../types/reelboost';

interface ProfileViewProps {
  profile: UserProfileState;
  history: HistoryItem[];
  onUpdateProfile: (patch: Partial<UserProfileState>) => void;
  onNavigate: (page: AppPage) => void;
  onToast: (text: string, variant?: 'success' | 'error' | 'info') => void;
}

export function ProfileView({
  profile,
  history,
  onUpdateProfile,
  onNavigate,
  onToast,
}: ProfileViewProps) {
  const [name, setName] = useState(profile.name);
  const [handle, setHandle] = useState(profile.handle);
  const [niche, setNiche] = useState(profile.niche);
  const plan = getPlanById(profile.planId);

  function handleSave(e: FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      onToast('Display name must be at least 2 characters.', 'error');
      return;
    }
    onUpdateProfile({
      name: cleanName,
      handle: handle.trim() || '@creator',
      niche: niche.trim() || 'Reels & Short-Form Video',
    });
    onToast('Creator profile updated', 'success');
  }

  return (
    <div className="space-y-6 animate-enter max-w-4xl">
      {/* Header Card */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#101524] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6">
        <img
          src={profile.avatarUrl}
          alt={profile.name}
          referrerPolicy="no-referrer"
          className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl object-cover border border-white/10 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white truncate">
            {profile.name}
          </h2>
          <p className="mt-1 text-sm text-violet-300 truncate">{profile.handle}</p>
          <p className="mt-1.5 text-xs text-slate-400">
            {profile.email} · {plan.name} · {profile.isGuest ? 'Guest session' : 'Local account'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="min-h-[42px] px-4 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-white flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Settings className="h-4 w-4" />
          <span>Settings</span>
        </button>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#101524] p-4">
          <p className="text-xs text-slate-400">Total Runs</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {profile.totalGenerated}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#101524] p-4">
          <p className="text-xs text-slate-400">Video Analyses</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {history.filter((h) => h.kind === 'video').length}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#101524] p-4">
          <p className="text-xs text-slate-400">Bookmarks</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {history.filter((h) => h.bookmarked).length}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#101524] p-4">
          <p className="text-xs text-slate-400">Credits Left</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-violet-300 tabular-nums">
            {profile.credits}
          </p>
        </div>
      </section>

      {/* Edit Form */}
      <form onSubmit={handleSave} className="rounded-3xl border border-white/[0.08] bg-[#101524] p-6 space-y-5">
        <h3 className="font-display text-lg font-bold text-white">Edit Creator Identity</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-white/10 bg-[#080B14] px-3.5 text-sm text-white focus:border-violet-500"
            />
          </div>
          <div>
            <label htmlFor="profile-handle" className="block text-xs font-medium text-slate-300 mb-1.5">
              Primary Social Handle
            </label>
            <input
              id="profile-handle"
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-white/10 bg-[#080B14] px-3.5 text-sm text-white focus:border-violet-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="profile-niche" className="block text-xs font-medium text-slate-300 mb-1.5">
              Content Niche
            </label>
            <input
              id="profile-niche"
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g. BGMI clutches, Android tips & tech reels"
              className="w-full min-h-[46px] rounded-xl border border-white/10 bg-[#080B14] px-3.5 text-sm text-white focus:border-violet-500"
            />
          </div>
        </div>

        <button
          type="submit"
          className="min-h-[46px] px-5 rounded-xl brand-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 hover:opacity-95 transition-opacity"
        >
          <Save className="h-4 w-4" />
          <span>Save Profile</span>
        </button>
      </form>

      {/* Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="rounded-2xl border border-white/[0.08] bg-[#101524] hover:bg-[#151C2F] p-5 text-left flex items-center gap-4 transition-colors"
        >
          <History className="h-5 w-5 text-blue-300 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-white">Saved Generations</p>
            <p className="text-xs text-slate-400 mt-0.5">Browse, copy, or export your history</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('plans')}
          className="rounded-2xl border border-white/[0.08] bg-[#101524] hover:bg-[#151C2F] p-5 text-left flex items-center gap-4 transition-colors"
        >
          <CreditCard className="h-5 w-5 text-violet-300 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-white">Subscription &amp; Credits</p>
            <p className="text-xs text-slate-400 mt-0.5">Manage plan tier and rewarded ad credits</p>
          </div>
        </button>
      </div>
    </div>
  );
}

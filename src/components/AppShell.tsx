import type { ReactNode } from 'react';
import {
  CreditCard,
  History,
  Home,
  LayoutGrid,
  Settings,
  User,
  Video,
  Zap,
} from 'lucide-react';
import { getPlanById } from '../data/catalog';
import type { AppPage, UserProfileState } from '../types/reelboost';
import { BrandMark } from './BrandMark';

interface AppShellProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  profile: UserProfileState;
  pageTitle: string;
  children: ReactNode;
}

const DESKTOP_NAV: Array<{ id: AppPage; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Dashboard', icon: Home },
  { id: 'tools', label: 'AI Tools', icon: LayoutGrid },
  { id: 'video', label: 'Video Lab', icon: Video },
  { id: 'history', label: 'History', icon: History },
  { id: 'plans', label: 'Plans & Credits', icon: CreditCard },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_TABS: Array<{ id: AppPage; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tools', label: 'Tools', icon: LayoutGrid },
  { id: 'video', label: 'Video', icon: Video },
  { id: 'history', label: 'History', icon: History },
  { id: 'profile', label: 'Profile', icon: User },
];

export function AppShell({
  activePage,
  onNavigate,
  profile,
  pageTitle,
  children,
}: AppShellProps) {
  const plan = getPlanById(profile.planId);
  const dailyPct = Math.min(100, Math.round((profile.dailyUsed / Math.max(1, plan.dailyLimit)) * 100));

  return (
    <div className="min-h-screen w-full bg-[#080B14] text-slate-100 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/[0.08] bg-[#0B0F1C] z-30">
        <div className="h-16 px-5 flex items-center border-b border-white/[0.06]">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left"
          >
            <BrandMark size="sm" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'brand-gradient text-white shadow-md shadow-violet-950/50'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Compact Quota & Plan Summary */}
        <div className="p-4 border-t border-white/[0.06]">
          <div className="rounded-2xl bg-[#101524] border border-white/[0.08] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">{plan.name}</span>
              <span className="font-mono text-violet-300 tabular-nums">{profile.credits} cr</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <span>Daily quota</span>
              <span className="font-mono tabular-nums text-slate-300">
                {profile.dailyUsed}/{plan.dailyLimit}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full brand-gradient rounded-full transition-transform duration-300"
                style={{ transform: `scaleX(${dailyPct / 100})`, transformOrigin: 'left' }}
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('plans')}
              className="mt-3.5 w-full min-h-[38px] rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-white transition-colors"
            >
              {profile.planId === 'free' ? 'Upgrade Plan' : 'Manage Plan'}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar (compact 56px on mobile, 64px on desktop) */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 border-b border-white/[0.07] bg-[#080B14]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <BrandMark size="sm" showWordmark={false} />
            </div>
            <h1 className="font-display text-base sm:text-lg font-semibold text-white truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('plans')}
              className="min-h-[38px] px-3.5 rounded-xl border border-white/10 bg-[#101524] hover:bg-[#151C2F] text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              aria-label="View credits and subscription plans"
            >
              <Zap className="h-3.5 w-3.5 text-violet-400" />
              <span className="font-mono tabular-nums">{profile.credits}</span>
              <span className="hidden sm:inline text-slate-400">credits</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-300 hover:bg-white/[0.06] transition-colors"
              aria-label="Open Settings"
            >
              <Settings className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="hidden sm:flex items-center gap-2.5 min-h-[40px] pl-1 pr-2.5 rounded-xl hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
            >
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="h-7 w-7 rounded-full object-cover border border-white/10"
              />
              <span className="text-xs font-medium text-slate-200 max-w-[110px] truncate">
                {profile.name}
              </span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:py-8">
          {children}

          {/* Clean unobtrusive footer banner slot for Free Plan users (AdMob integration point) */}
          {plan.adsEnabled && profile.adBannerPreview && (
            <div className="mt-10 rounded-2xl border border-white/[0.07] bg-[#101524] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="text-slate-400">
                <span className="font-medium text-slate-300">AdMob Banner Slot</span>
                <span className="mx-2 text-slate-600">·</span>
                <span>Free plan includes non-intrusive footer banner placement</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('plans')}
                className="text-violet-300 hover:text-violet-200 font-medium whitespace-nowrap text-left sm:text-right"
              >
                Remove ads on Pro
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Fixed Bottom Navigation Bar on Mobile (64px height, 5 thumb-friendly tabs) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0F1C]/95 backdrop-blur-md border-t border-white/[0.08] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activePage === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-violet-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                <span className="text-[11px] font-medium leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

import { ArrowRight, Bookmark, ChevronRight, Upload } from 'lucide-react';
import { ASSETS, TOOL_CATALOG, getPlanById } from '../data/catalog';
import type { AppPage, HistoryItem, ToolId, UserProfileState } from '../types/reelboost';
import { formatRelativeDate } from '../utils/api';
import { ToolIcon } from './ToolIcon';

interface HomeDashboardProps {
  profile: UserProfileState;
  history: HistoryItem[];
  onNavigate: (page: AppPage) => void;
  onOpenTool: (toolId: ToolId) => void;
  onOpenHistoryItem: (item: HistoryItem) => void;
}

export function HomeDashboard({
  profile,
  history,
  onNavigate,
  onOpenTool,
  onOpenHistoryItem,
}: HomeDashboardProps) {
  const plan = getPlanById(profile.planId);
  const dailyRemaining = Math.max(0, plan.dailyLimit - profile.dailyUsed);
  const recent = history.slice(0, 4);
  const quickTools = TOOL_CATALOG.filter((t) => t.id !== 'video-analysis').slice(0, 6);

  return (
    <div className="space-y-8 animate-enter">
      {/* Hero Spotlight */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#101524] min-h-[260px] sm:min-h-[300px] flex items-end">
        <img
          src={ASSETS.heroStudio}
          alt="Moody purple and blue creator studio setup"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#080B14]/95 via-[#080B14]/75 to-[#080B14]/30"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#080B14]/90 via-transparent to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 max-w-2xl">
          <p className="text-xs font-medium text-violet-300 mb-2">
            Good to see you, {profile.name.split(' ')[0]} · {profile.niche}
          </p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
            Turn rough ideas into scroll-stopping Reels in seconds.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
            Generate Instagram captions, Facebook Reel titles, bilingual Hindi-English scripts, YouTube SEO packs, and BGMI content from one studio.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('tools')}
              className="min-h-[46px] px-5 rounded-xl brand-gradient text-sm font-semibold text-white flex items-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all shadow-lg shadow-violet-950/50 whitespace-nowrap"
            >
              <span>Open AI Studio</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('video')}
              className="min-h-[46px] px-5 rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.11] text-sm font-medium text-white flex items-center gap-2 backdrop-blur-sm transition-colors whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              <span>Analyze Video</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Live KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Account summary">
        <div className="rounded-2xl border border-white/[0.08] bg-[#101524] p-4 sm:p-5">
          <p className="text-xs text-slate-400">Daily Generations</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
            {profile.dailyUsed}
            <span className="text-base text-slate-500">/{plan.dailyLimit}</span>
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">{dailyRemaining} left today</p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#101524] p-4 sm:p-5">
          <p className="text-xs text-slate-400">Bonus Credits</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-violet-300 tabular-nums">
            {profile.credits}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('plans')}
            className="mt-1 text-xs text-blue-300 hover:text-blue-200 transition-colors"
          >
            Earn or top up
          </button>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#101524] p-4 sm:p-5">
          <p className="text-xs text-slate-400">Saved Creations</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
            {history.length}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {history.filter((h) => h.bookmarked).length} bookmarked
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#101524] p-4 sm:p-5">
          <p className="text-xs text-slate-400">Current Plan</p>
          <p className="mt-2 font-display text-xl sm:text-2xl font-bold text-white truncate">
            {plan.name}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('plans')}
            className="mt-1 text-xs text-violet-300 hover:text-violet-200 transition-colors"
          >
            {profile.planId === 'free' ? 'View Pro plans' : 'Manage subscription'}
          </button>
        </div>
      </section>

      {/* Featured Two-Column Spotlights */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-stretch">
        <button
          type="button"
          onClick={() => onNavigate('video')}
          className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#101524] text-left min-h-[210px] flex flex-col justify-end p-6 transition-transform active:scale-[0.99]"
        >
          <img
            src={ASSETS.videoLab}
            alt="Video grading monitor for Reel analysis"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#080B14]/95 via-[#080B14]/65 to-[#080B14]/25"
            aria-hidden="true"
          />
          <div className="relative z-10">
            <p className="text-xs text-blue-300 mb-1.5">Multimodal Analysis · 2 credits</p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
              Video Upload &amp; AI Lab
            </h3>
            <p className="mt-1.5 text-sm text-slate-300 max-w-md">
              Drop an MP4, WebM, or MOV clip to get hook critique, pacing tips, English &amp; Hindi captions, titles, and hashtags.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenTool('bgmi-gaming')}
          className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#101524] text-left min-h-[210px] flex flex-col justify-end p-6 transition-transform active:scale-[0.99]"
        >
          <img
            src={ASSETS.bgmiBanner}
            alt="Dark mobile esports gaming controller desk"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#080B14]/95 via-[#080B14]/65 to-[#080B14]/25"
            aria-hidden="true"
          />
          <div className="relative z-10">
            <p className="text-xs text-violet-300 mb-1.5">Esports Creator Pack · 1 credit</p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
              BGMI Gaming Content Studio
            </h3>
            <p className="mt-1.5 text-sm text-slate-300 max-w-md">
              Tailored titles, clutch captions, thumbnail hooks, and editing beat cues for Erangel, Livik, and TDM clips.
            </p>
          </div>
        </button>
      </section>

      {/* Quick Launch Tools */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-xl font-bold text-white">Quick Launch</h3>
            <p className="text-xs text-slate-400 mt-0.5">Jump straight into your daily creator generators</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tools')}
            className="text-xs font-medium text-violet-300 hover:text-violet-200 flex items-center gap-1 whitespace-nowrap"
          >
            <span>All 10 tools</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {quickTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => onOpenTool(tool.id)}
              className="group rounded-2xl border border-white/[0.08] bg-[#101524] hover:bg-[#151C2F] hover:border-violet-500/30 p-5 text-left transition-all flex items-start gap-4"
            >
              <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${tool.accentClass} flex items-center justify-center shrink-0`}>
                <ToolIcon name={tool.iconName} className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="font-display text-base font-semibold text-white group-hover:text-violet-200 transition-colors truncate">
                  {tool.shortName}
                </h4>
                <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {tool.description}
                </p>
                <p className="mt-2.5 text-xs text-slate-500">
                  {tool.platformHint} · {tool.creditCost} cr
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Activity */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <h3 className="font-display text-xl font-bold text-white">Recent History</h3>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-violet-300 hover:text-violet-200 whitespace-nowrap"
            >
              View all ({history.length})
            </button>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-[#101524]/60 px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-200">No generations saved yet</p>
            <p className="mt-1.5 text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              Generate your first Instagram caption, bilingual script, or video analysis and it will appear here automatically.
            </p>
            <button
              type="button"
              onClick={() => onOpenTool('instagram-caption')}
              className="mt-5 min-h-[42px] px-5 rounded-xl brand-gradient text-xs font-semibold text-white hover:opacity-95 transition-opacity"
            >
              Create First Caption
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/[0.08] bg-[#101524] divide-y divide-white/[0.06] overflow-hidden">
            {recent.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenHistoryItem(item)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-medium text-violet-300">{item.toolName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeDate(item.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-white truncate">
                    {item.kind === 'video' ? item.videoMeta?.fileName || item.prompt : item.prompt}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.bookmarked && <Bookmark className="h-4 w-4 text-violet-400 fill-violet-400" />}
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

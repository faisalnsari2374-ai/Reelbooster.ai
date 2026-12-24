import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  Download,
  RefreshCw,
  Send,
} from 'lucide-react';
import {
  BGMI_MAPS,
  BGMI_MODES,
  LANGUAGE_OPTIONS,
  PLATFORM_OPTIONS,
  TONE_OPTIONS,
  TOOL_CATALOG,
  getPlanById,
  getToolById,
} from '../data/catalog';
import type {
  HistoryItem,
  LanguageCode,
  ToolCategory,
  ToolId,
  ToolOutput,
  UserProfileState,
} from '../types/reelboost';
import {
  copyToClipboard,
  generateToolContent,
  outputToPlainText,
} from '../utils/api';
import { makeId } from '../utils/storage';
import { ToolIcon } from './ToolIcon';

interface AiToolsViewProps {
  profile: UserProfileState;
  selectedToolId: ToolId | null;
  onSelectTool: (toolId: ToolId | null) => void;
  onOpenVideoLab: () => void;
  onOpenPlans: () => void;
  onConsumeQuota: (creditCost: number, isVideo: boolean) => boolean;
  onRefundQuota: (creditCost: number, isVideo: boolean) => void;
  onSaveHistory: (item: HistoryItem) => void;
  onToggleBookmark: (id: string) => void;
  onToast: (text: string, variant?: 'success' | 'error' | 'info') => void;
  initialHistoryItem?: HistoryItem | null;
  onClearInitialHistory?: () => void;
}

const CATEGORIES: Array<{ id: ToolCategory; label: string }> = [
  { id: 'all', label: 'All Tools' },
  { id: 'social', label: 'Social & Captions' },
  { id: 'scripts', label: 'Scripts & Covers' },
  { id: 'gaming-yt', label: 'YouTube & BGMI' },
  { id: 'video', label: 'Video Lab' },
];

export function AiToolsView({
  profile,
  selectedToolId,
  onSelectTool,
  onOpenVideoLab,
  onOpenPlans,
  onConsumeQuota,
  onRefundQuota,
  onSaveHistory,
  onToggleBookmark,
  onToast,
  initialHistoryItem,
  onClearInitialHistory,
}: AiToolsViewProps) {
  const [category, setCategory] = useState<ToolCategory>('all');
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState<LanguageCode>(profile.defaultLanguage);
  const [tone, setTone] = useState(profile.defaultTone);
  const [platform, setPlatform] = useState(PLATFORM_OPTIONS[0]);
  const [audience, setAudience] = useState('');
  const [duration, setDuration] = useState('30–45 seconds');
  const [count, setCount] = useState(3);
  const [extra, setExtra] = useState('');
  const [gameMode, setGameMode] = useState(BGMI_MODES[0]);
  const [gameMap, setGameMap] = useState(BGMI_MAPS[0]);
  const [weapon, setWeapon] = useState('M416 + DBS / Sniper');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ToolOutput | null>(null);
  const [savedItemId, setSavedItemId] = useState<string | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const plan = getPlanById(profile.planId);
  const activeTool = selectedToolId && selectedToolId !== 'video-analysis' ? getToolById(selectedToolId) : null;

  useEffect(() => {
    if (initialHistoryItem && initialHistoryItem.kind === 'text' && initialHistoryItem.output) {
      setTopic(initialHistoryItem.prompt);
      setLanguage(initialHistoryItem.language);
      setTone(initialHistoryItem.tone || profile.defaultTone);
      setPlatform(initialHistoryItem.platform || PLATFORM_OPTIONS[0]);
      setResult(initialHistoryItem.output);
      setSavedItemId(initialHistoryItem.id);
      setIsBookmarked(initialHistoryItem.bookmarked);
      setError(null);
      onClearInitialHistory?.();
    }
  }, [initialHistoryItem, onClearInitialHistory, profile.defaultTone]);

  useEffect(() => {
    if (!activeTool) return;
    if (activeTool.id === 'bilingual-caption') {
      setLanguage('bilingual');
    } else {
      setLanguage(profile.defaultLanguage);
    }
    if (activeTool.defaultDuration) {
      setDuration(activeTool.defaultDuration);
    }
    if (activeTool.id === 'facebook-reel') setPlatform('Facebook Reels');
    else if (activeTool.id === 'youtube-metadata') setPlatform('YouTube Long-Form');
    else if (activeTool.id === 'instagram-caption') setPlatform('Instagram Reels');
    else if (activeTool.id === 'bgmi-gaming') setPlatform('YouTube Shorts');
  }, [activeTool, profile.defaultLanguage]);

  const filteredTools =
    category === 'all' ? TOOL_CATALOG : TOOL_CATALOG.filter((t) => t.category === category);

  function triggerCopy(key: string, text: string, label: string) {
    void copyToClipboard(text).then((ok) => {
      if (ok) {
        setCopiedKey(key);
        onToast(`${label} copied to clipboard`, 'success');
        window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
      } else {
        onToast('Could not copy automatically. Please select and copy manually.', 'error');
      }
    });
  }

  function handleDownloadTxt() {
    if (!result || !activeTool) return;
    const text = outputToPlainText(activeTool.name, result);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTool.id}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onToast('Downloaded as .txt file', 'success');
  }

  async function runGeneration(e?: FormEvent) {
    e?.preventDefault();
    if (!activeTool || activeTool.id === 'video-analysis') return;

    const cleanTopic = topic.trim();
    if (cleanTopic.length < 3) {
      setError('Enter a short description or topic for your post (at least 3 characters).');
      return;
    }

    setError(null);
    const allowed = onConsumeQuota(activeTool.creditCost, false);
    if (!allowed) {
      setError('You have reached your daily limit or credit balance. Upgrade or watch a rewarded ad on Plans & Credits.');
      return;
    }

    setLoading(true);
    try {
      const { result: generated, generatedAt } = await generateToolContent({
        toolId: activeTool.id,
        topic: cleanTopic,
        tone,
        language,
        platform,
        audience: audience.trim(),
        duration,
        count,
        extra: extra.trim(),
        gameMode,
        gameMap,
        weapon: weapon.trim(),
      });

      setResult(generated);
      const historyId = makeId('gen');
      setSavedItemId(historyId);
      setIsBookmarked(false);

      if (profile.autoSaveHistory) {
        onSaveHistory({
          id: historyId,
          toolId: activeTool.id,
          toolName: activeTool.shortName,
          prompt: cleanTopic,
          language,
          tone,
          platform,
          createdAt: generatedAt,
          bookmarked: false,
          kind: 'text',
          output: generated,
        });
      }
      onToast(`${activeTool.shortName} pack ready`, 'success');
    } catch (err) {
      onRefundQuota(activeTool.creditCost, false);
      const msg = err instanceof Error ? err.message : 'Generation failed. Please try again.';
      setError(msg);
      onToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }

  // Tool Directory View
  if (!activeTool) {
    return (
      <div className="space-y-6 animate-enter">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Creator AI Studio</h2>
            <p className="mt-1 text-sm text-slate-400">
              Choose any tool below. {Math.max(0, plan.dailyLimit - profile.dailyUsed)} daily generations remaining · {profile.credits} bonus credits.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#101524] border border-white/[0.08] overflow-x-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all ${
                  category === cat.id
                    ? 'brand-gradient text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => {
                if (tool.isVideoTool) {
                  onOpenVideoLab();
                } else {
                  setResult(null);
                  setError(null);
                  setSavedItemId(null);
                  setTopic('');
                  onSelectTool(tool.id);
                }
              }}
              className="group rounded-2xl border border-white/[0.08] bg-[#101524] hover:bg-[#151C2F] hover:border-violet-500/35 p-5 text-left transition-all flex flex-col h-full"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${tool.accentClass} flex items-center justify-center shrink-0`}>
                  <ToolIcon name={tool.iconName} className="h-5 w-5" />
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {tool.creditCost} credit{tool.creditCost > 1 ? 's' : ''}
                </span>
              </div>
              <h3 className="font-display text-lg font-semibold text-white group-hover:text-violet-200 transition-colors">
                {tool.name}
              </h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed flex-1">
                {tool.description}
              </p>
              <div className="mt-5 pt-3.5 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-500">
                <span>{tool.platformHint}</span>
                <span className="font-medium text-violet-300 group-hover:translate-x-0.5 transition-transform">
                  Open
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Focused Active Tool Workspace
  return (
    <div className="space-y-6 animate-enter">
      {/* Tool Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTool(null)}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-white/10 bg-[#101524] hover:bg-[#151C2F] flex items-center justify-center text-slate-300 hover:text-white transition-colors shrink-0"
            aria-label="Back to all tools"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
              {activeTool.name}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {activeTool.platformHint} · {activeTool.creditCost} credit per run
            </p>
          </div>
        </div>
      </div>

      {/* Two-Column Studio Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Form */}
        <form
          onSubmit={runGeneration}
          className="lg:col-span-5 rounded-3xl border border-white/[0.08] bg-[#101524] p-5 sm:p-6 space-y-5"
        >
          <div>
            <label htmlFor="tool-topic" className="block text-xs font-medium text-slate-300 mb-2">
              Describe your video or idea
            </label>
            <textarea
              id="tool-topic"
              rows={4}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={activeTool.placeholder}
              maxLength={1200}
              required
              className="w-full rounded-xl border border-white/10 bg-[#080B14] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 resize-none leading-relaxed"
            />
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
              <span>Be specific for stronger hooks</span>
              <span className="font-mono tabular-nums">{topic.length}/1200</span>
            </div>
          </div>

          {activeTool.quickPrompts.length > 0 && (
            <div>
              <p className="text-xs text-slate-400 mb-2">Quick presets</p>
              <div className="flex flex-col gap-1.5">
                {activeTool.quickPrompts.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTopic(preset)}
                    className="text-left rounded-lg border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06] px-3 py-2 text-xs text-slate-300 hover:text-white transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Language Segmented Selector */}
          <div>
            <p className="text-xs font-medium text-slate-300 mb-2">Output Language</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setLanguage(opt.value)}
                  className={`min-h-[42px] px-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                    language === opt.value
                      ? 'brand-gradient text-white'
                      : 'border border-white/10 bg-[#080B14] text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.short}
                </button>
              ))}
            </div>
          </div>

          {/* BGMI-specific fields */}
          {activeTool.id === 'bgmi-gaming' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label htmlFor="bgmi-mode" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Match Mode
                </label>
                <select
                  id="bgmi-mode"
                  value={gameMode}
                  onChange={(e) => setGameMode(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080B14] px-3 text-xs text-white focus:border-violet-500"
                >
                  {BGMI_MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="bgmi-map" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Map
                </label>
                <select
                  id="bgmi-map"
                  value={gameMap}
                  onChange={(e) => setGameMap(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080B14] px-3 text-xs text-white focus:border-violet-500"
                >
                  {BGMI_MAPS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bgmi-weapon" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Loadout / Highlight Focus
                </label>
                <input
                  id="bgmi-weapon"
                  type="text"
                  value={weapon}
                  onChange={(e) => setWeapon(e.target.value)}
                  placeholder="e.g. M416 6x spray, AWM headshot, shotgun rush"
                  className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080B14] px-3.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-500"
                />
              </div>
            </div>
          )}

          {/* Tone & Platform */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tool-tone" className="block text-xs font-medium text-slate-300 mb-1.5">
                Tone
              </label>
              <select
                id="tool-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080B14] px-3 text-xs text-white focus:border-violet-500"
              >
                {TONE_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tool-platform" className="block text-xs font-medium text-slate-300 mb-1.5">
                Platform
              </label>
              <select
                id="tool-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080B14] px-3 text-xs text-white focus:border-violet-500"
              >
                {PLATFORM_OPTIONS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Count / Duration Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tool-count" className="block text-xs font-medium text-slate-300 mb-1.5">
                Variations
              </label>
              <select
                id="tool-count"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080B14] px-3 text-xs text-white focus:border-violet-500"
              >
                <option value={2}>2 options</option>
                <option value={3}>3 options</option>
                <option value={5}>5 options</option>
                <option value={6}>6 options</option>
              </select>
            </div>

            {(activeTool.id === 'viral-script' || activeTool.id === 'youtube-metadata') ? (
              <div>
                <label htmlFor="tool-duration" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Target Length
                </label>
                <select
                  id="tool-duration"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080B14] px-3 text-xs text-white focus:border-violet-500"
                >
                  <option value="15–20 seconds">15–20 seconds</option>
                  <option value="30–45 seconds">30–45 seconds</option>
                  <option value="60 seconds">60 seconds</option>
                  <option value="8–12 min video">8–12 min video</option>
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="tool-audience" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Target Audience
                </label>
                <input
                  id="tool-audience"
                  type="text"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  placeholder="Optional (e.g. Gen-Z India)"
                  className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080B14] px-3.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-500"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="tool-extra" className="block text-xs font-medium text-slate-300 mb-1.5">
              Keywords or extra instructions (optional)
            </label>
            <input
              id="tool-extra"
              type="text"
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              placeholder="e.g. include a question at the end, avoid heavy slang"
              className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080B14] px-3.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-500"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200 leading-relaxed">
              <p>{error}</p>
              {error.toLowerCase().includes('limit') && (
                <button
                  type="button"
                  onClick={onOpenPlans}
                  className="mt-2 font-semibold text-white underline underline-offset-2"
                >
                  Open Plans &amp; Credits
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-xl brand-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60 shadow-lg shadow-violet-950/50"
          >
            {loading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>Generating with Gemini...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Generate {activeTool.shortName}</span>
              </>
            )}
          </button>
        </form>

        {/* Right: Output Panel */}
        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            <div className="rounded-3xl border border-white/[0.08] bg-[#101524] p-6 space-y-4">
              <div className="h-5 w-48 rounded-lg bg-white/[0.07] animate-pulse" />
              <div className="h-3.5 w-72 rounded-lg bg-white/[0.05] animate-pulse" />
              <div className="space-y-3 pt-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="rounded-2xl bg-white/[0.03] p-5 space-y-2.5">
                    <div className="h-4 w-28 rounded bg-white/[0.08] animate-pulse" />
                    <div className="h-3.5 w-full rounded bg-white/[0.05] animate-pulse" />
                    <div className="h-3.5 w-5/6 rounded bg-white/[0.05] animate-pulse" />
                    <div className="h-3.5 w-2/3 rounded bg-white/[0.05] animate-pulse" />
                  </div>
                ))}
              </div>
            </div>
          ) : !result ? (
            <div className="rounded-3xl border border-dashed border-white/10 bg-[#101524]/60 p-8 sm:p-12 text-center">
              <div className={`mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br ${activeTool.accentClass} flex items-center justify-center mb-4`}>
                <ToolIcon name={activeTool.iconName} className="h-7 w-7" />
              </div>
              <h3 className="font-display text-xl font-semibold text-white">Ready to generate</h3>
              <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                Describe your video topic, pick Hindi, English, or Bilingual mode, and tap Generate to get ready-to-paste copy with hashtags and CTAs.
              </p>
            </div>
          ) : (
            <div className="rounded-3xl border border-white/[0.08] bg-[#101524] p-5 sm:p-6 space-y-6 animate-enter">
              {/* Output Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">{result.headline}</h3>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">{result.summary}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {savedItemId && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleBookmark(savedItemId);
                        setIsBookmarked((prev) => !prev);
                      }}
                      className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center transition-colors ${
                        isBookmarked
                          ? 'border-violet-500/40 bg-violet-500/15 text-violet-300'
                          : 'border-white/10 bg-white/[0.03] text-slate-300 hover:text-white'
                      }`}
                      aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark generation'}
                    >
                      <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-violet-300' : ''}`} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => triggerCopy('all', outputToPlainText(activeTool.name, result), 'Full pack')}
                    className="min-h-[40px] px-3.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    {copiedKey === 'all' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>Copy All</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    className="min-h-[40px] min-w-[40px] rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                    aria-label="Download as text file"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Generated Options */}
              <div className="space-y-4">
                {result.items.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="rounded-2xl bg-[#080B14] border border-white/[0.06] p-4 sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-3 mb-2.5">
                      <h4 className="font-display text-sm font-semibold text-violet-300">
                        {item.label}
                      </h4>
                      <button
                        type="button"
                        onClick={() => triggerCopy(`item-${idx}`, item.body, item.label)}
                        className="min-h-[34px] px-2.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-white/[0.06] flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        {copiedKey === `item-${idx}` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>Copy</span>
                      </button>
                    </div>
                    <p className="text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">
                      {item.body}
                    </p>
                    {item.note && (
                      <p className="mt-3 pt-2.5 border-t border-white/[0.05] text-xs text-slate-400">
                        {item.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Hashtags */}
              {result.hashtags.length > 0 && (
                <div className="pt-2 border-t border-white/[0.08]">
                  <div className="flex items-center justify-between gap-3 mb-2.5">
                    <h4 className="text-xs font-semibold text-slate-200">Hashtags</h4>
                    <button
                      type="button"
                      onClick={() => triggerCopy('hashtags', result.hashtags.join(' '), 'Hashtags')}
                      className="text-xs text-violet-300 hover:text-violet-200 flex items-center gap-1"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy hashtags</span>
                    </button>
                  </div>
                  <p className="text-sm text-blue-300 leading-relaxed break-words">
                    {result.hashtags.join(' ')}
                  </p>
                </div>
              )}

              {/* CTAs */}
              {result.ctaSuggestions.length > 0 && (
                <div className="pt-2 border-t border-white/[0.08]">
                  <h4 className="text-xs font-semibold text-slate-200 mb-2">CTA Ideas</h4>
                  <ul className="space-y-1.5 text-sm text-slate-300">
                    {result.ctaSuggestions.map((cta, idx) => (
                      <li key={idx} className="flex items-start justify-between gap-3">
                        <span className="leading-relaxed">{cta}</span>
                        <button
                          type="button"
                          onClick={() => triggerCopy(`cta-${idx}`, cta, 'CTA line')}
                          className="text-xs text-slate-500 hover:text-white shrink-0 pt-0.5"
                          aria-label="Copy CTA"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Pro Tip + Regenerate */}
              <div className="pt-3 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-slate-400 leading-relaxed max-w-lg">
                  <span className="text-slate-200 font-medium">Tip: </span>
                  {result.proTip}
                </p>
                <button
                  type="button"
                  onClick={() => void runGeneration()}
                  disabled={loading}
                  className="min-h-[40px] px-4 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-white flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Regenerate</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

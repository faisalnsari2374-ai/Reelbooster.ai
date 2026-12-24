import { useEffect, useRef, useState, type DragEvent } from 'react';
import {
  Check,
  Copy,
  Film,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  LANGUAGE_OPTIONS,
  PLATFORM_OPTIONS,
  getPlanById,
} from '../data/catalog';
import type {
  HistoryItem,
  LanguageCode,
  UserProfileState,
  VideoAnalysisOutput,
} from '../types/reelboost';
import {
  analyzeUploadedVideo,
  copyToClipboard,
  fileToBase64,
  formatBytes,
} from '../utils/api';
import { makeId } from '../utils/storage';

interface VideoAnalyzerViewProps {
  profile: UserProfileState;
  onConsumeQuota: (creditCost: number, isVideo: boolean) => boolean;
  onRefundQuota: (creditCost: number, isVideo: boolean) => void;
  onSaveHistory: (item: HistoryItem) => void;
  onOpenPlans: () => void;
  onToast: (text: string, variant?: 'success' | 'error' | 'info') => void;
  initialHistoryItem?: HistoryItem | null;
  onClearInitialHistory?: () => void;
}

const MAX_VIDEO_BYTES = 12 * 1024 * 1024;
const ALLOWED_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'video/mpeg'];

export function VideoAnalyzerView({
  profile,
  onConsumeQuota,
  onRefundQuota,
  onSaveHistory,
  onOpenPlans,
  onToast,
  initialHistoryItem,
  onClearInitialHistory,
}: VideoAnalyzerViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | undefined>(undefined);
  const [isDragging, setIsDragging] = useState(false);

  const [goal, setGoal] = useState('');
  const [platform, setPlatform] = useState(PLATFORM_OPTIONS[0]);
  const [language, setLanguage] = useState<LanguageCode>('bilingual');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<VideoAnalysisOutput | null>(null);
  const [activeFileName, setActiveFileName] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const plan = getPlanById(profile.planId);
  const videoRemaining = Math.max(0, plan.videoAnalysesPerDay - profile.dailyVideoUsed);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (initialHistoryItem && initialHistoryItem.kind === 'video' && initialHistoryItem.videoAnalysis) {
      setAnalysis(initialHistoryItem.videoAnalysis);
      setActiveFileName(initialHistoryItem.videoMeta?.fileName || 'Saved Video Analysis');
      setGoal(initialHistoryItem.prompt);
      setPlatform(initialHistoryItem.platform);
      setLanguage(initialHistoryItem.language);
      setError(null);
      onClearInitialHistory?.();
    }
  }, [initialHistoryItem, onClearInitialHistory]);

  function handleFileSelected(file: File | null) {
    if (!file) return;
    setError(null);

    if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
      setError('Unsupported format. Please choose an MP4, WebM, MOV, or M4V video clip.');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setError(`This clip is ${formatBytes(file.size)}. Please choose a short clip under 12 MB for direct upload.`);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objectUrl);
    setVideoDuration(undefined);
    setActiveFileName(file.name);
    setAnalysis(null);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFileSelected(file);
  }

  function clearFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setVideoDuration(undefined);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function triggerCopy(key: string, text: string, label: string) {
    void copyToClipboard(text).then((ok) => {
      if (ok) {
        setCopiedKey(key);
        onToast(`${label} copied`, 'success');
        window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
      }
    });
  }

  async function handleAnalyze() {
    if (!selectedFile) {
      setError('Please upload a short video clip first.');
      return;
    }

    setError(null);
    const allowed = onConsumeQuota(2, true);
    if (!allowed) {
      setError('Daily video analysis limit or credit balance reached. Visit Plans & Credits to unlock more.');
      return;
    }

    setLoading(true);
    try {
      const base64 = await fileToBase64(selectedFile);
      const { analysis: result, analyzedAt } = await analyzeUploadedVideo({
        fileName: selectedFile.name,
        mimeType: selectedFile.type,
        videoBase64: base64,
        goal: goal.trim(),
        platform,
        language,
      });

      setAnalysis(result);
      if (profile.autoSaveHistory) {
        onSaveHistory({
          id: makeId('vid'),
          toolId: 'video-analysis',
          toolName: 'Video Lab',
          prompt: goal.trim() || `AI analysis for ${selectedFile.name}`,
          language,
          tone: 'Analytical',
          platform,
          createdAt: analyzedAt,
          bookmarked: false,
          kind: 'video',
          videoAnalysis: result,
          videoMeta: {
            fileName: selectedFile.name,
            sizeBytes: selectedFile.size,
            durationSec: videoDuration,
          },
        });
      }
      onToast('Video analysis complete', 'success');
    } catch (err) {
      onRefundQuota(2, true);
      const msg = err instanceof Error ? err.message : 'Video analysis failed. Please try again.';
      setError(msg);
      onToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Video Upload &amp; AI Lab</h2>
          <p className="mt-1 text-sm text-slate-400">
            Upload a short Reel or gaming clip (up to 12 MB) for real Gemini multimodal review, hooks, and bilingual captions.
          </p>
        </div>
        <p className="text-xs font-mono text-slate-300 tabular-nums whitespace-nowrap">
          {videoRemaining}/{plan.videoAnalysesPerDay} video runs left today · 2 credits/run
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Controls */}
        <div className="lg:col-span-5 rounded-3xl border border-white/[0.08] bg-[#101524] p-5 sm:p-6 space-y-5">
          {!previewUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-violet-400 bg-violet-500/10'
                  : 'border-white/15 bg-[#080B14] hover:border-violet-500/40'
              }`}
            >
              <div className="mx-auto h-12 w-12 rounded-2xl bg-violet-500/15 text-violet-300 flex items-center justify-center mb-3">
                <Upload className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-white">Tap to pick a video clip</p>
              <p className="mt-1.5 text-xs text-slate-400">
                Or drag and drop here · MP4, WebM, MOV · Max 12 MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/mpeg"
                className="hidden"
                onChange={(e) => handleFileSelected(e.target.files?.[0] ?? null)}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden bg-black border border-white/10">
                <video
                  src={previewUrl}
                  controls
                  playsInline
                  className="w-full max-h-[300px] object-contain"
                  onLoadedMetadata={(e) => {
                    const el = e.currentTarget;
                    if (Number.isFinite(el.duration)) setVideoDuration(el.duration);
                  }}
                />
              </div>
              <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
                <div className="min-w-0">
                  <p className="text-slate-200 font-medium truncate">{selectedFile?.name}</p>
                  <p className="font-mono tabular-nums mt-0.5">
                    {selectedFile ? formatBytes(selectedFile.size) : ''}
                    {videoDuration ? ` · ${videoDuration.toFixed(1)}s` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearFile}
                  className="min-h-[38px] min-w-[38px] rounded-lg border border-white/10 hover:bg-rose-500/15 hover:text-rose-300 flex items-center justify-center text-slate-400 transition-colors shrink-0"
                  aria-label="Remove video"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-medium text-slate-300 mb-2">Caption Language</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setLanguage(opt.value)}
                  className={`min-h-[40px] rounded-xl text-xs font-medium transition-all ${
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

          <div>
            <label htmlFor="video-platform" className="block text-xs font-medium text-slate-300 mb-1.5">
              Target Platform
            </label>
            <select
              id="video-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080B14] px-3 text-xs text-white focus:border-violet-500"
            >
              {PLATFORM_OPTIONS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="video-goal" className="block text-xs font-medium text-slate-300 mb-1.5">
              What is this video about? (optional)
            </label>
            <textarea
              id="video-goal"
              rows={3}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Fast-paced BGMI clutch edit, want more comments and shares on Shorts"
              maxLength={400}
              className="w-full rounded-xl border border-white/10 bg-[#080B14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 resize-none"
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
                  Upgrade or add credits
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleAnalyze()}
            disabled={loading || !selectedFile}
            className="w-full min-h-[48px] rounded-xl brand-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-50 shadow-lg shadow-violet-950/50"
          >
            {loading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>Analyzing Video Frames...</span>
              </>
            ) : (
              <>
                <Film className="h-4 w-4" />
                <span>Analyze Video (2 Credits)</span>
              </>
            )}
          </button>
        </div>

        {/* Analysis Output */}
        <div className="lg:col-span-7">
          {loading ? (
            <div className="rounded-3xl border border-white/[0.08] bg-[#101524] p-6 space-y-4">
              <div className="h-5 w-52 rounded-lg bg-white/[0.07] animate-pulse" />
              <div className="h-4 w-full rounded bg-white/[0.05] animate-pulse" />
              <div className="h-4 w-4/5 rounded bg-white/[0.05] animate-pulse" />
              <div className="grid sm:grid-cols-2 gap-3 pt-4">
                <div className="h-28 rounded-2xl bg-white/[0.04] animate-pulse" />
                <div className="h-28 rounded-2xl bg-white/[0.04] animate-pulse" />
              </div>
              <p className="text-xs text-slate-400 pt-2">
                Gemini is inspecting visuals, pacing, and opening seconds. This usually takes 10–25 seconds.
              </p>
            </div>
          ) : !analysis ? (
            <div className="rounded-3xl border border-dashed border-white/10 bg-[#101524]/60 p-8 sm:p-12 text-center">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-violet-600/25 to-blue-600/25 text-violet-200 flex items-center justify-center mb-4">
                <Film className="h-7 w-7" />
              </div>
              <h3 className="font-display text-xl font-semibold text-white">No analysis yet</h3>
              <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                Upload a short vertical clip or gameplay montage. You will receive honest hook feedback, pacing notes, visual suggestions, titles, English &amp; Hindi captions, and hashtags.
              </p>
            </div>
          ) : (
            <div className="rounded-3xl border border-white/[0.08] bg-[#101524] p-5 sm:p-6 space-y-6 animate-enter">
              <div className="border-b border-white/[0.08] pb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-violet-300 font-medium">
                    Analysis Report · {activeFileName}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-white">
                    Hook Strength: {analysis.hookStrength}
                  </h3>
                </div>
                <p className="text-xs text-slate-400">
                  Best on: {analysis.bestPlatforms.join(', ')}
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-semibold text-slate-200 mb-1.5">What Happens in the Clip</h4>
                  <p className="text-sm text-slate-300 leading-relaxed">{analysis.summary}</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-[#080B14] border border-white/[0.06] p-4">
                    <h4 className="text-xs font-semibold text-violet-300 mb-1.5">First 3 Seconds Critique</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">{analysis.openingFeedback}</p>
                  </div>
                  <div className="rounded-2xl bg-[#080B14] border border-white/[0.06] p-4">
                    <h4 className="text-xs font-semibold text-blue-300 mb-1.5">Pacing &amp; Energy</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">{analysis.pacingNotes}</p>
                  </div>
                </div>

                {/* Suggested Titles */}
                <div className="pt-2 border-t border-white/[0.06]">
                  <h4 className="text-xs font-semibold text-slate-200 mb-2">Suggested Titles</h4>
                  <ul className="space-y-2">
                    {analysis.suggestedTitles.map((t, i) => (
                      <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-[#080B14] border border-white/[0.05] px-3.5 py-2.5 text-sm text-slate-100">
                        <span>{t}</span>
                        <button
                          type="button"
                          onClick={() => triggerCopy(`title-${i}`, t, 'Title')}
                          className="text-slate-400 hover:text-white shrink-0"
                          aria-label="Copy title"
                        >
                          {copiedKey === `title-${i}` ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* English & Hindi Captions */}
                <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.06]">
                  <div className="rounded-2xl bg-[#080B14] border border-white/[0.06] p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-semibold text-slate-200">English Caption</h4>
                      <button
                        type="button"
                        onClick={() => triggerCopy('en-cap', analysis.englishCaption, 'English caption')}
                        className="text-xs text-violet-300 hover:text-violet-200 flex items-center gap-1"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">{analysis.englishCaption}</p>
                  </div>

                  <div className="rounded-2xl bg-[#080B14] border border-white/[0.06] p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-semibold text-slate-200">Hindi Caption (हिंदी)</h4>
                      <button
                        type="button"
                        onClick={() => triggerCopy('hi-cap', analysis.hindiCaption, 'Hindi caption')}
                        className="text-xs text-violet-300 hover:text-violet-200 flex items-center gap-1"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">{analysis.hindiCaption}</p>
                  </div>
                </div>

                {/* Cover Text Ideas */}
                <div className="pt-2 border-t border-white/[0.06]">
                  <h4 className="text-xs font-semibold text-slate-200 mb-2">Reel Cover Text Ideas</h4>
                  <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-200">
                    {analysis.coverTextIdeas.map((idea, i) => (
                      <div key={i} className="rounded-xl bg-[#080B14] border border-white/[0.05] px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <span className="font-medium">{idea}</span>
                        <button
                          type="button"
                          onClick={() => triggerCopy(`cover-${i}`, idea, 'Cover text')}
                          className="text-slate-500 hover:text-white"
                          aria-label="Copy cover text"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Visual + Retention Tips */}
                <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.06]">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200 mb-2">Visual Suggestions</h4>
                    <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside leading-relaxed">
                      {analysis.visualSuggestions.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200 mb-2">Retention Tips</h4>
                    <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside leading-relaxed">
                      {analysis.retentionTips.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                </div>

                {/* Hashtags */}
                <div className="pt-2 border-t border-white/[0.06]">
                  <div className="flex items-center justify-between mb-1.5">
                    <h4 className="text-xs font-semibold text-slate-200">Hashtags</h4>
                    <button
                      type="button"
                      onClick={() => triggerCopy('vid-tags', analysis.hashtags.join(' '), 'Hashtags')}
                      className="text-xs text-violet-300 hover:text-violet-200 flex items-center gap-1"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy all</span>
                    </button>
                  </div>
                  <p className="text-sm text-blue-300 leading-relaxed break-words">
                    {analysis.hashtags.join(' ')}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

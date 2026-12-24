import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  Search,
  Trash2,
} from 'lucide-react';
import type { HistoryItem } from '../types/reelboost';
import { copyToClipboard, formatRelativeDate, outputToPlainText } from '../utils/api';

interface HistoryViewProps {
  history: HistoryItem[];
  onOpenItem: (item: HistoryItem) => void;
  onToggleBookmark: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onExportJson: () => void;
  onStartCreating: () => void;
  onToast: (text: string, variant?: 'success' | 'error' | 'info') => void;
}

type FilterMode = 'all' | 'bookmarked' | 'video' | 'gaming-yt';

export function HistoryView({
  history,
  onOpenItem,
  onToggleBookmark,
  onDeleteItem,
  onExportJson,
  onStartCreating,
  onToast,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((item) => {
      if (filter === 'bookmarked' && !item.bookmarked) return false;
      if (filter === 'video' && item.kind !== 'video') return false;
      if (filter === 'gaming-yt' && item.toolId !== 'bgmi-gaming' && item.toolId !== 'youtube-metadata') {
        return false;
      }
      if (!q) return true;
      return (
        item.prompt.toLowerCase().includes(q) ||
        item.toolName.toLowerCase().includes(q) ||
        (item.videoMeta?.fileName.toLowerCase().includes(q) ?? false) ||
        (item.output?.headline.toLowerCase().includes(q) ?? false)
      );
    });
  }, [history, search, filter]);

  function handleCopy(item: HistoryItem) {
    const text =
      item.kind === 'video' && item.videoAnalysis
        ? [
            item.videoMeta?.fileName || 'Video Analysis',
            item.videoAnalysis.summary,
            '',
            'English Caption:',
            item.videoAnalysis.englishCaption,
            '',
            'Hindi Caption:',
            item.videoAnalysis.hindiCaption,
            '',
            item.videoAnalysis.hashtags.join(' '),
          ].join('\n')
        : item.output
        ? outputToPlainText(item.toolName, item.output)
        : item.prompt;

    void copyToClipboard(text).then((ok) => {
      if (ok) {
        setCopiedId(item.id);
        onToast('Copied to clipboard', 'success');
        window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1600);
      }
    });
  }

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Generation History</h2>
          <p className="mt-1 text-sm text-slate-400">
            {history.length} saved item{history.length === 1 ? '' : 's'} on this device · reopen, copy, or export anytime.
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onExportJson}
            className="min-h-[42px] px-4 rounded-xl border border-white/10 bg-[#101524] hover:bg-[#151C2F] text-xs font-medium text-white flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Export JSON</span>
          </button>
        )}
      </div>

      {/* Search & Filter Row */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by topic, tool, or video filename..."
            className="w-full min-h-[46px] rounded-xl border border-white/10 bg-[#101524] pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-violet-500"
          />
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#101524] border border-white/[0.08] overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'bookmarked', label: 'Bookmarked' },
              { id: 'video', label: 'Video Lab' },
              { id: 'gaming-yt', label: 'BGMI & YT' },
            ] as Array<{ id: FilterMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                filter === tab.id ? 'brand-gradient text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* History List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/10 bg-[#101524]/60 px-6 py-14 text-center">
          <p className="text-base font-semibold text-white">
            {history.length === 0 ? 'Your history is empty' : 'No matching items found'}
          </p>
          <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto">
            {history.length === 0
              ? 'Every caption, hashtag pack, script, BGMI post, and video report you generate will appear here.'
              : 'Try clearing your search term or switching the filter tab.'}
          </p>
          {history.length === 0 && (
            <button
              type="button"
              onClick={onStartCreating}
              className="mt-6 min-h-[44px] px-5 rounded-xl brand-gradient text-sm font-semibold text-white"
            >
              Open AI Tools
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-white/[0.08] bg-[#101524] p-5 flex flex-col justify-between gap-4 hover:border-white/15 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium text-violet-300 truncate">{item.toolName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="uppercase">{item.language}</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">{formatRelativeDate(item.createdAt)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(item.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-white/[0.05] hover:text-violet-300 transition-colors shrink-0"
                    aria-label={item.bookmarked ? 'Remove bookmark' : 'Bookmark item'}
                  >
                    <Bookmark className={`h-4 w-4 ${item.bookmarked ? 'text-violet-400 fill-violet-400' : ''}`} />
                  </button>
                </div>

                <h3 className="mt-2.5 font-display text-base font-semibold text-white line-clamp-2">
                  {item.kind === 'video'
                    ? item.videoMeta?.fileName || item.prompt
                    : item.output?.headline || item.prompt}
                </h3>
                <p className="mt-1.5 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {item.kind === 'video'
                    ? item.videoAnalysis?.summary || item.prompt
                    : item.output?.items[0]?.body || item.prompt}
                </p>
              </div>

              <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="min-h-[38px] px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-white flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open</span>
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="min-h-[38px] px-3 rounded-lg text-xs text-slate-300 hover:bg-white/[0.06] hover:text-white flex items-center gap-1.5 transition-colors"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    className="min-h-[38px] min-w-[38px] rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 flex items-center justify-center transition-colors"
                    aria-label="Delete saved item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Download, LogOut, Trash2 } from 'lucide-react';
import {
  ADMOB_PLACEMENTS,
  LANGUAGE_OPTIONS,
  TONE_OPTIONS,
} from '../data/catalog';
import type { LanguageCode, UserProfileState } from '../types/reelboost';

interface SettingsViewProps {
  profile: UserProfileState;
  historyCount: number;
  onUpdateProfile: (patch: Partial<UserProfileState>) => void;
  onExportData: () => void;
  onClearHistory: () => void;
  onSignOut: () => void;
  onToast: (text: string, variant?: 'success' | 'error' | 'info') => void;
}

export function SettingsView({
  profile,
  historyCount,
  onUpdateProfile,
  onExportData,
  onClearHistory,
  onSignOut,
  onToast,
}: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const nativeBridgeReady = typeof window !== 'undefined' && Boolean(window.ReelBoostAdBridge);

  return (
    <div className="space-y-6 animate-enter max-w-4xl">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Settings</h2>
        <p className="mt-1 text-sm text-slate-400">
          Customize default generation preferences, AdMob integration readiness, and local data backup.
        </p>
      </div>

      {/* Creator Defaults */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#101524] p-6 space-y-5">
        <h3 className="font-display text-lg font-bold text-white">Generation Defaults</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-lang" className="block text-xs font-medium text-slate-300 mb-1.5">
              Default Output Language
            </label>
            <select
              id="settings-lang"
              value={profile.defaultLanguage}
              onChange={(e) => {
                onUpdateProfile({ defaultLanguage: e.target.value as LanguageCode });
                onToast('Default language updated', 'success');
              }}
              className="w-full min-h-[46px] rounded-xl border border-white/10 bg-[#080B14] px-3 text-sm text-white focus:border-violet-500"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="settings-tone" className="block text-xs font-medium text-slate-300 mb-1.5">
              Default Writing Tone
            </label>
            <select
              id="settings-tone"
              value={profile.defaultTone}
              onChange={(e) => {
                onUpdateProfile({ defaultTone: e.target.value });
                onToast('Default tone updated', 'success');
              }}
              className="w-full min-h-[46px] rounded-xl border border-white/10 bg-[#080B14] px-3 text-sm text-white focus:border-violet-500"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="divide-y divide-white/[0.06] pt-2">
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white">Auto-save generations to history</p>
              <p className="text-xs text-slate-400 mt-0.5">Store every generated caption, script, and video report locally.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profile.autoSaveHistory}
              onClick={() => onUpdateProfile({ autoSaveHistory: !profile.autoSaveHistory })}
              className={`h-7 w-12 rounded-full transition-colors p-0.5 shrink-0 ${
                profile.autoSaveHistory ? 'brand-gradient' : 'bg-white/15'
              }`}
            >
              <span
                className={`block h-6 w-6 rounded-full bg-white transition-transform ${
                  profile.autoSaveHistory ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white">Show Free Plan AdMob Banner slot</p>
              <p className="text-xs text-slate-400 mt-0.5">Preview where the footer banner appears on Free accounts.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profile.adBannerPreview}
              onClick={() => onUpdateProfile({ adBannerPreview: !profile.adBannerPreview })}
              className={`h-7 w-12 rounded-full transition-colors p-0.5 shrink-0 ${
                profile.adBannerPreview ? 'brand-gradient' : 'bg-white/15'
              }`}
            >
              <span
                className={`block h-6 w-6 rounded-full bg-white transition-transform ${
                  profile.adBannerPreview ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Google AdMob Integration Points */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#101524] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-white">Google AdMob Integration Points</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Ready for Android WebView / Capacitor bridge wiring via <code className="font-mono text-violet-300">window.ReelBoostAdBridge</code>.
            </p>
          </div>
          <span className="text-xs text-slate-300">
            {nativeBridgeReady ? 'Native bridge detected' : 'Web preview mode'}
          </span>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {ADMOB_PLACEMENTS.map((p) => (
            <div key={p.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-white">
                  {p.placementName}
                  <span className="ml-2 text-xs font-normal text-slate-400">· {p.format}</span>
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{p.trigger}</p>
              </div>
              <code className="font-mono text-[11px] text-slate-500 break-all sm:text-right">
                {p.unitIdPlaceholder}
              </code>
            </div>
          ))}
        </div>
      </section>

      {/* Storage & Account Actions */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#101524] p-6 space-y-4">
        <div>
          <h3 className="font-display text-lg font-bold text-white">Storage &amp; Account</h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Running in local-device mode because Firebase setup was declined. Profiles, credits, and history stay in browser storage on this device, while AI generation runs securely through the server API.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onExportData}
            className="min-h-[44px] px-4 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-white flex items-center gap-2 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Export Backup JSON</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={historyCount === 0}
              className="min-h-[44px] px-4 rounded-xl border border-rose-500/25 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-medium text-rose-200 flex items-center gap-2 transition-colors disabled:opacity-45"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear History ({historyCount})</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] px-3 rounded-xl border border-white/10 text-xs text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[44px] px-4 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-200 flex items-center gap-2 transition-colors sm:ml-auto"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>
    </div>
  );
}

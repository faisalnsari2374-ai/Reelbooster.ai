import { useEffect, useState } from 'react';
import { Check, Play, X, Zap } from 'lucide-react';
import { CREDIT_PACKS, SUBSCRIPTION_PLANS, getPlanById } from '../data/catalog';
import type { PlanId, UserProfileState } from '../types/reelboost';

interface PlansViewProps {
  profile: UserProfileState;
  onSelectPlan: (planId: PlanId, cycle: 'monthly' | 'annual') => void;
  onAddCredits: (amount: number, source: 'rewarded-ad' | 'pack-preview') => void;
  onToast: (text: string, variant?: 'success' | 'error' | 'info') => void;
}

const MAX_REWARDED_ADS_PER_DAY = 5;

export function PlansView({ profile, onSelectPlan, onAddCredits, onToast }: PlansViewProps) {
  const [cycle, setCycle] = useState<'monthly' | 'annual'>(profile.billingCycle);
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [adCountdown, setAdCountdown] = useState(4);
  const activePlan = getPlanById(profile.planId);
  const adsLeftToday = Math.max(0, MAX_REWARDED_ADS_PER_DAY - profile.rewardedAdsWatchedToday);

  useEffect(() => {
    if (!adModalOpen) return;
    if (adCountdown <= 0) return;
    const timer = window.setTimeout(() => setAdCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [adModalOpen, adCountdown]);

  async function handleRewardedAdTrigger() {
    if (adsLeftToday <= 0) {
      onToast('Daily rewarded ad limit reached (5/5). Resets tomorrow.', 'info');
      return;
    }

    // Native Android AdMob WebView bridge hook when present
    if (window.ReelBoostAdBridge?.showRewardedAd) {
      try {
        const res = await window.ReelBoostAdBridge.showRewardedAd('rewarded-credits');
        if (res.rewarded) {
          onAddCredits(res.amount ?? 2, 'rewarded-ad');
        } else {
          onToast('Ad closed before completion — no credits added.', 'info');
        }
      } catch {
        onToast('Ad unit could not load right now. Try again shortly.', 'error');
      }
      return;
    }

    // Interactive web preview flow so users can test rewarded credits immediately
    setAdCountdown(4);
    setAdModalOpen(true);
  }

  function claimPreviewReward() {
    setAdModalOpen(false);
    onAddCredits(2, 'rewarded-ad');
  }

  return (
    <div className="space-y-8 animate-enter">
      {/* Current Subscription Summary */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#101524] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-violet-300">Active Subscription</p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            {activePlan.name}
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            Daily text quota: {profile.dailyUsed}/{activePlan.dailyLimit} · Video runs: {profile.dailyVideoUsed}/{activePlan.videoAnalysesPerDay} · Bonus credits: {profile.credits}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRewardedAdTrigger()}
          disabled={adsLeftToday <= 0}
          className="min-h-[48px] px-5 rounded-xl border border-violet-500/35 bg-violet-500/15 hover:bg-violet-500/25 text-sm font-medium text-violet-100 flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>Watch Ad (+2 Credits) · {adsLeftToday} left</span>
        </button>
      </section>

      {/* Billing Cycle Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-bold text-white">Choose Your Creator Plan</h3>
          <p className="text-xs text-slate-400 mt-1">
            Preview mode: switch plans freely to test daily limits and ad-free workspace. Real billing connects later via Play Billing / Stripe.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#101524] border border-white/[0.08] w-fit shrink-0">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              cycle === 'monthly' ? 'brand-gradient text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setCycle('annual')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              cycle === 'annual' ? 'brand-gradient text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Annual (Save 17%)
          </button>
        </div>
      </div>

      {/* Plan Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 items-stretch">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = profile.planId === plan.id;
          const displayPrice = cycle === 'annual' ? plan.annualPriceInr : plan.monthlyPriceInr;

          return (
            <div
              key={plan.id}
              className={`rounded-3xl border p-6 flex flex-col justify-between transition-colors ${
                plan.recommended
                  ? 'border-violet-500/45 bg-gradient-to-b from-[#171B33] to-[#101524]'
                  : 'border-white/[0.08] bg-[#101524]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-xl font-bold text-white">{plan.name}</h4>
                  {plan.recommended && (
                    <span className="text-xs font-medium text-violet-300">Most Popular</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-400">{plan.tagline}</p>

                <div className="mt-5 pb-5 border-b border-white/[0.08] flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-bold text-white tabular-nums">
                    ₹{displayPrice}
                  </span>
                  <span className="text-xs text-slate-400">
                    {displayPrice === 0 ? 'forever free' : '/month'}
                  </span>
                </div>

                <ul className="mt-5 space-y-3 text-sm text-slate-300">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-violet-400 shrink-0 mt-0.5" />
                      <span className="leading-snug">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectPlan(plan.id, cycle)}
                disabled={isCurrent}
                className={`mt-7 w-full min-h-[46px] rounded-xl text-sm font-semibold transition-all ${
                  isCurrent
                    ? 'border border-white/10 bg-white/[0.04] text-slate-400 cursor-default'
                    : plan.recommended
                    ? 'brand-gradient text-white hover:opacity-95 shadow-lg shadow-violet-950/50'
                    : 'border border-white/10 bg-white/[0.06] hover:bg-white/[0.12] text-white'
                }`}
              >
                {isCurrent ? 'Current Plan' : `Switch to ${plan.name} (Preview)`}
              </button>
            </div>
          );
        })}
      </section>

      {/* Top-Up Credit Packs */}
      <section>
        <div className="mb-4">
          <h3 className="font-display text-xl font-bold text-white">Extra Credit Packs</h3>
          <p className="text-xs text-slate-400 mt-1">
            Credits cover extra generations and video clip analyses when daily free limits are reached.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {CREDIT_PACKS.map((pack) => (
            <div
              key={pack.id}
              className="rounded-2xl border border-white/[0.08] bg-[#101524] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs text-slate-400">{pack.label}</p>
                <div className="mt-2 flex items-center gap-2">
                  <Zap className="h-5 w-5 text-violet-400" />
                  <span className="font-mono text-2xl font-bold text-white tabular-nums">
                    {pack.credits}
                  </span>
                  <span className="text-sm text-slate-400">credits</span>
                </div>
                <p className="mt-1.5 text-xs font-mono text-slate-400 tabular-nums">
                  ₹{pack.priceInr} · approx ${pack.priceUsd}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddCredits(pack.credits, 'pack-preview')}
                className="w-full min-h-[42px] rounded-xl border border-white/10 bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-white transition-colors"
              >
                Add Preview Credits
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Rewarded Ad Preview Modal (simulates native AdMob callback on web) */}
      {adModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rewarded-ad-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#101524] p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-violet-300 font-medium">Google AdMob · Rewarded Placement</p>
                <h4 id="rewarded-ad-title" className="mt-1 font-display text-xl font-bold text-white">
                  Rewarded Video Preview
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setAdModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
                aria-label="Close ad preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#080B14] p-6 text-center">
              <p className="text-sm text-slate-300 leading-relaxed">
                On Android with AdMob connected, your rewarded video unit plays here via{' '}
                <code className="font-mono text-xs text-violet-300">ReelBoostAdBridge</code>.
              </p>
              <p className="mt-4 font-mono text-3xl font-bold text-white tabular-nums">
                {adCountdown > 0 ? `${adCountdown}s` : 'Ready'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {adCountdown > 0 ? 'Completing reward timer...' : 'Tap claim to receive +2 credits'}
              </p>
            </div>

            <button
              type="button"
              disabled={adCountdown > 0}
              onClick={claimPreviewReward}
              className="w-full min-h-[46px] rounded-xl brand-gradient text-sm font-semibold text-white disabled:opacity-50 transition-all"
            >
              {adCountdown > 0 ? `Wait ${adCountdown}s to Claim` : 'Claim +2 Bonus Credits'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Check, Copy, Play, QrCode, Trash2, X, Zap } from 'lucide-react';
import {
  CREDIT_PACKS,
  SUBSCRIPTION_PLANS,
  UPI_PAYMENT_CONFIG,
  getPlanById,
} from '../data/catalog';
import type { PaymentRequest, PlanId, UserProfileState } from '../types/reelboost';
import { copyToClipboard, formatRelativeDate } from '../utils/api';
import { UpiPaymentModal, type CheckoutTarget } from './UpiPaymentModal';

interface PlansViewProps {
  profile: UserProfileState;
  paymentRequests: PaymentRequest[];
  onSelectPlan: (planId: PlanId, cycle: 'monthly' | 'annual') => void;
  onAddCredits: (amount: number, source: 'rewarded-ad' | 'pack-preview') => void;
  onSubmitPaymentRequest: (request: PaymentRequest) => void;
  onDeletePaymentRequest: (id: string) => void;
  onToast: (text: string, variant?: 'success' | 'error' | 'info') => void;
}

const MAX_REWARDED_ADS_PER_DAY = 5;

export function PlansView({
  profile,
  paymentRequests,
  onSelectPlan,
  onAddCredits,
  onSubmitPaymentRequest,
  onDeletePaymentRequest,
  onToast,
}: PlansViewProps) {
  const [cycle, setCycle] = useState<'monthly' | 'annual'>(profile.billingCycle);
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [adCountdown, setAdCountdown] = useState(4);
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrInlineFailed, setQrInlineFailed] = useState(false);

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

    setAdCountdown(4);
    setAdModalOpen(true);
  }

  function claimPreviewReward() {
    setAdModalOpen(false);
    onAddCredits(2, 'rewarded-ad');
  }

  function handleCopyText(key: string, text: string, label: string) {
    void copyToClipboard(text).then((ok) => {
      if (ok) {
        setCopiedId(key);
        onToast(`${label} copied`, 'success');
        window.setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1800);
      } else {
        onToast('Could not copy automatically.', 'error');
      }
    });
  }

  function openPlanCheckout(planId: PlanId) {
    if (planId === 'free') {
      onSelectPlan('free', cycle);
      return;
    }
    const plan = getPlanById(planId);
    const totalAmount = cycle === 'annual' ? plan.annualPriceInr * 12 : plan.monthlyPriceInr;
    const amountLabel =
      cycle === 'annual'
        ? `Annual billing (₹${plan.annualPriceInr}/month × 12 months)`
        : 'Monthly subscription';
    setCheckoutTarget({
      itemType: 'plan',
      itemId: plan.id,
      itemName: `${plan.name} (${cycle === 'annual' ? 'Annual' : 'Monthly'})`,
      amountInr: totalAmount,
      amountLabel,
      billingCycle: cycle,
    });
  }

  function openCreditsCheckout(pack: (typeof CREDIT_PACKS)[number]) {
    setCheckoutTarget({
      itemType: 'credits',
      itemId: pack.id,
      itemName: `${pack.credits} Bonus Credits (${pack.label})`,
      amountInr: pack.priceInr,
      amountLabel: `One-time refill · ${pack.credits} credits`,
      creditsAwarded: pack.credits,
    });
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
            Pay directly using Google Pay, PhonePe, Paytm, or any UPI app via QR code or UPI ID.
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
                    {displayPrice === 0
                      ? 'forever free'
                      : cycle === 'annual'
                      ? `/month (₹${displayPrice * 12}/yr)`
                      : '/month'}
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
                onClick={() => openPlanCheckout(plan.id)}
                disabled={isCurrent}
                className={`mt-7 w-full min-h-[46px] rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                  isCurrent
                    ? 'border border-white/10 bg-white/[0.04] text-slate-400 cursor-default'
                    : plan.recommended
                    ? 'brand-gradient text-white hover:opacity-95 shadow-lg shadow-violet-950/50'
                    : 'border border-white/10 bg-white/[0.06] hover:bg-white/[0.12] text-white'
                }`}
              >
                {isCurrent ? (
                  'Current Plan'
                ) : plan.id === 'free' ? (
                  'Switch to Free Starter'
                ) : (
                  <>
                    <QrCode className="h-4 w-4" />
                    <span>Pay via UPI / QR</span>
                  </>
                )}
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
                onClick={() => openCreditsCheckout(pack)}
                className="w-full min-h-[42px] rounded-xl border border-white/10 bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-white flex items-center justify-center gap-2 transition-colors"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>Pay ₹{pack.priceInr} via UPI / QR</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Direct UPI / QR Details Section */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#101524] p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 flex justify-center">
          {!qrInlineFailed ? (
            <div className="rounded-2xl bg-white p-2.5 max-w-[220px] w-full shadow-lg">
              <img
                src={UPI_PAYMENT_CONFIG.qrImagePath}
                alt={`UPI QR code for ${UPI_PAYMENT_CONFIG.payeeName}`}
                referrerPolicy="no-referrer"
                onError={() => setQrInlineFailed(true)}
                className="w-full h-auto rounded-xl block"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-white/15 bg-[#080B14] px-6 py-10 w-full max-w-[220px] flex flex-col items-center gap-2 text-center">
              <QrCode className="h-10 w-10 text-violet-300" />
              <p className="text-xs text-slate-300">QR image unavailable</p>
            </div>
          )}
        </div>

        <div className="md:col-span-8 space-y-4">
          <div>
            <p className="text-xs font-medium text-violet-300">Official Payment Method</p>
            <h3 className="mt-1 font-display text-xl font-bold text-white">
              Direct Google Pay / UPI Payment
            </h3>
            <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
              Scan the QR code or copy the UPI ID below using Google Pay, PhonePe, Paytm, or BHIM. After paying, select your plan or credit pack above to submit your 12-digit UTR reference.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/[0.08] bg-[#080B14] px-4 py-3">
              <p className="text-xs text-slate-400">Payee Name</p>
              <p className="mt-1 text-sm font-semibold text-white">{UPI_PAYMENT_CONFIG.payeeName}</p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#080B14] px-4 py-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-slate-400">UPI ID</p>
                <code className="mt-1 block font-mono text-sm text-violet-200 truncate">
                  {UPI_PAYMENT_CONFIG.upiId}
                </code>
              </div>
              <button
                type="button"
                onClick={() => handleCopyText('main-upi', UPI_PAYMENT_CONFIG.upiId, 'UPI ID')}
                className="min-h-[38px] px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white flex items-center gap-1.5 shrink-0 transition-colors"
              >
                {copiedId === 'main-upi' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedId === 'main-upi' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Saved Payment Reference Submissions */}
      {paymentRequests.length > 0 && (
        <section>
          <div className="mb-4">
            <h3 className="font-display text-xl font-bold text-white">Payment Submissions</h3>
            <p className="text-xs text-slate-400 mt-1">
              References submitted on this device awaiting manual payee verification.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#101524] divide-y divide-white/[0.06] overflow-hidden">
            {paymentRequests.map((req) => (
              <div
                key={req.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-medium text-amber-300">Pending verification</span>
                    <span aria-hidden="true">·</span>
                    <span>{req.method === 'qr' ? 'QR Code' : 'UPI ID'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeDate(req.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-white truncate">
                    {req.itemName}
                    <span className="ml-2 font-mono text-violet-300 tabular-nums">₹{req.amountInr}</span>
                  </p>
                  <p className="mt-0.5 text-xs font-mono text-slate-400">
                    UTR: {req.utrNumber}
                    {req.payerUpiId ? ` · From ${req.payerUpiId}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyText(req.id, req.utrNumber, 'UTR reference')}
                    className="min-h-[38px] px-3 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs text-slate-200 flex items-center gap-1.5 transition-colors"
                  >
                    {copiedId === req.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>Copy UTR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePaymentRequest(req.id)}
                    className="min-h-[38px] min-w-[38px] rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 flex items-center justify-center transition-colors"
                    aria-label="Remove payment submission"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* UPI / QR Checkout Modal */}
      {checkoutTarget && (
        <UpiPaymentModal
          target={checkoutTarget}
          onClose={() => setCheckoutTarget(null)}
          onSubmitPayment={onSubmitPaymentRequest}
          onToast={onToast}
        />
      )}

      {/* Rewarded Ad Preview Modal */}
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

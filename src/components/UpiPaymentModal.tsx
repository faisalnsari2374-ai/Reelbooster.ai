import { useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  Smartphone,
  X,
} from 'lucide-react';
import { UPI_PAYMENT_CONFIG } from '../data/catalog';
import type { PaymentRequest } from '../types/reelboost';
import { copyToClipboard } from '../utils/api';
import { makeId } from '../utils/storage';

export interface CheckoutTarget {
  itemType: 'plan' | 'credits';
  itemId: string;
  itemName: string;
  amountInr: number;
  amountLabel: string;
  billingCycle?: 'monthly' | 'annual';
  creditsAwarded?: number;
}

interface UpiPaymentModalProps {
  target: CheckoutTarget;
  onClose: () => void;
  onSubmitPayment: (request: PaymentRequest) => void;
  onToast: (text: string, variant?: 'success' | 'error' | 'info') => void;
}

export function UpiPaymentModal({
  target,
  onClose,
  onSubmitPayment,
  onToast,
}: UpiPaymentModalProps) {
  const [method, setMethod] = useState<'qr' | 'upi-id'>('qr');
  const [utrNumber, setUtrNumber] = useState('');
  const [payerUpiId, setPayerUpiId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<PaymentRequest | null>(null);

  const paymentNote = `${UPI_PAYMENT_CONFIG.notePrefix} - ${target.itemName}`;
  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(UPI_PAYMENT_CONFIG.upiId)}&pn=${encodeURIComponent(
    UPI_PAYMENT_CONFIG.payeeName
  )}&am=${encodeURIComponent(String(target.amountInr))}&cu=INR&tn=${encodeURIComponent(paymentNote)}`;

  function handleCopyUpi() {
    void copyToClipboard(UPI_PAYMENT_CONFIG.upiId).then((ok) => {
      if (ok) {
        setCopiedUpi(true);
        onToast('UPI ID copied to clipboard', 'success');
        window.setTimeout(() => setCopiedUpi(false), 1800);
      } else {
        onToast('Could not copy automatically. Please copy the UPI ID manually.', 'error');
      }
    });
  }

  function handleCopyAmount() {
    void copyToClipboard(String(target.amountInr)).then((ok) => {
      if (ok) {
        setCopiedAmount(true);
        onToast(`Amount ₹${target.amountInr} copied`, 'success');
        window.setTimeout(() => setCopiedAmount(false), 1800);
      }
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanedUtr = utrNumber.trim().replace(/\s+/g, '');
    if (!/^[A-Za-z0-9]{10,22}$/.test(cleanedUtr)) {
      setError('Enter a valid 10 to 22 character UTR / transaction reference ID from your UPI app receipt.');
      return;
    }

    const cleanedPayer = payerUpiId.trim();
    if (cleanedPayer && !/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(cleanedPayer)) {
      setError('Enter a valid sender UPI ID (for example: name@okaxis) or leave it blank.');
      return;
    }

    const req: PaymentRequest = {
      id: makeId('pay'),
      itemType: target.itemType,
      itemId: target.itemId,
      itemName: target.itemName,
      amountInr: target.amountInr,
      billingCycle: target.billingCycle,
      creditsAwarded: target.creditsAwarded,
      utrNumber: cleanedUtr.toUpperCase(),
      payerUpiId: cleanedPayer || undefined,
      method,
      status: 'pending-verification',
      createdAt: new Date().toISOString(),
    };

    onSubmitPayment(req);
    setSubmittedRequest(req);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upi-checkout-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#101524] p-5 sm:p-6 shadow-2xl animate-enter pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div>
            <p className="text-xs font-medium text-violet-300">UPI &amp; QR Code Payment</p>
            <h3 id="upi-checkout-title" className="mt-1 font-display text-xl font-bold text-white">
              {target.itemName}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">{target.amountLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition-colors shrink-0"
            aria-label="Close payment modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submittedRequest ? (
          <div className="py-6 space-y-5 text-center">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h4 className="font-display text-xl font-bold text-white">Payment reference saved</h4>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed max-w-sm mx-auto">
                Your submission for <span className="font-semibold text-white">{submittedRequest.itemName}</span> is marked as{' '}
                <span className="text-amber-300 font-medium">Pending verification</span>.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#080B14] p-4 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Amount</span>
                <span className="font-mono text-white font-semibold tabular-nums">₹{submittedRequest.amountInr}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">UTR / Ref ID</span>
                <span className="font-mono text-violet-300">{submittedRequest.utrNumber}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Payee UPI</span>
                <span className="font-mono text-slate-200">{UPI_PAYMENT_CONFIG.upiId}</span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Because direct UPI has no automated bank webhook on this device, manual confirmation by the payee is needed to verify and activate your upgrade.
            </p>

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[48px] rounded-xl brand-gradient text-sm font-semibold text-white"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Payable Amount Bar */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#080B14] px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-400">Payable Amount</p>
                <p className="font-mono text-2xl font-bold text-white tabular-nums mt-0.5">
                  ₹{target.amountInr}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyAmount}
                className="min-h-[40px] px-3.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {copiedAmount ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>Copy ₹{target.amountInr}</span>
              </button>
            </div>

            {/* Method Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#080B14] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setMethod('qr')}
                className={`min-h-[42px] rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                  method === 'qr' ? 'brand-gradient text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <QrCode className="h-4 w-4" />
                <span>Scan QR Code</span>
              </button>
              <button
                type="button"
                onClick={() => setMethod('upi-id')}
                className={`min-h-[42px] rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                  method === 'upi-id' ? 'brand-gradient text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="h-4 w-4" />
                <span>UPI ID / App</span>
              </button>
            </div>

            {method === 'qr' ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#080B14] p-4 flex flex-col items-center text-center">
                {!qrFailed ? (
                  <div className="rounded-2xl bg-white p-2.5 max-w-[260px] w-full shadow-lg">
                    <img
                      src={UPI_PAYMENT_CONFIG.qrImagePath}
                      alt={`Google Pay UPI QR code for ${UPI_PAYMENT_CONFIG.payeeName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setQrFailed(true)}
                      className="w-full h-auto rounded-xl block"
                    />
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-[#101524] px-6 py-10 w-full max-w-[260px] flex flex-col items-center gap-2">
                    <QrCode className="h-10 w-10 text-violet-300" />
                    <p className="text-xs text-slate-300 font-medium">QR image unavailable</p>
                    <p className="text-xs text-slate-400">Use the UPI ID below to complete payment.</p>
                  </div>
                )}

                <p className="mt-3 text-sm font-semibold text-white">
                  {UPI_PAYMENT_CONFIG.payeeName}
                </p>
                <div className="mt-1.5 flex items-center justify-center gap-2 flex-wrap">
                  <code className="font-mono text-xs text-violet-300">{UPI_PAYMENT_CONFIG.upiId}</code>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="text-xs font-medium text-blue-300 hover:text-blue-200 flex items-center gap-1 min-h-[32px] px-2"
                  >
                    {copiedUpi ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Scan with Google Pay, PhonePe, Paytm, or any UPI app
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/[0.08] bg-[#080B14] p-5 space-y-4">
                <div>
                  <p className="text-xs text-slate-400">Payee Name</p>
                  <p className="mt-1 text-base font-semibold text-white">
                    {UPI_PAYMENT_CONFIG.payeeName}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400 mb-1.5">UPI ID</p>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#101524] px-3.5 py-2.5">
                    <code className="font-mono text-sm text-violet-200 truncate">
                      {UPI_PAYMENT_CONFIG.upiId}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="min-h-[36px] px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                      {copiedUpi ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                <a
                  href={upiDeepLink}
                  className="w-full min-h-[46px] rounded-xl brand-gradient text-sm font-semibold text-white flex items-center justify-center gap-2 hover:opacity-95 transition-opacity"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Open UPI App (₹{target.amountInr})</span>
                </a>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Opens Google Pay, PhonePe, Paytm, or BHIM on supported mobile devices with the exact amount and note pre-filled.
                </p>
              </div>
            )}

            {/* UTR Confirmation Form */}
            <form onSubmit={handleSubmit} className="pt-4 border-t border-white/[0.08] space-y-3.5">
              <div>
                <h4 className="text-sm font-semibold text-white">Already paid? Enter your UTR / Ref ID</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Find the 12-digit UTR or transaction reference inside your UPI payment receipt.
                </p>
              </div>

              <div>
                <label htmlFor="upi-utr" className="block text-xs font-medium text-slate-300 mb-1.5">
                  UTR / Transaction Reference ID
                </label>
                <input
                  id="upi-utr"
                  type="text"
                  required
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  placeholder="e.g. 435819204612"
                  maxLength={22}
                  className="w-full min-h-[46px] rounded-xl border border-white/10 bg-[#080B14] px-3.5 text-sm font-mono text-white placeholder:text-slate-500 focus:border-violet-500"
                />
              </div>

              <div>
                <label htmlFor="payer-upi" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Your UPI ID (optional)
                </label>
                <input
                  id="payer-upi"
                  type="text"
                  value={payerUpiId}
                  onChange={(e) => setPayerUpiId(e.target.value)}
                  placeholder="e.g. yourname@okicici"
                  maxLength={96}
                  className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#080B14] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500"
                />
              </div>

              {error && (
                <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl brand-gradient text-sm font-semibold text-white hover:opacity-95 active:scale-[0.99] transition-all shadow-lg shadow-violet-950/50"
              >
                Submit Payment Reference
              </button>

              <p className="text-[11px] text-slate-500 leading-relaxed text-center">
                Submissions are stored locally as Pending Verification until manually confirmed by the payee.
              </p>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

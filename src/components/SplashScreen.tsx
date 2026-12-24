import { useEffect } from 'react';
import { BrandMark } from './BrandMark';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(onFinish, 1450);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="min-h-screen w-full bg-[#080B14] relative overflow-hidden flex flex-col items-center justify-center px-6">
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[620px] rounded-full bg-gradient-to-br from-violet-600/20 via-indigo-600/10 to-blue-600/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm">
        <div className="animate-splash-pulse mb-6">
          <BrandMark size="lg" showWordmark={false} />
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          ReelBoost AI
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-slate-400 leading-relaxed">
          Captions, viral scripts, YouTube SEO, BGMI packs, and video analysis in one dark creator studio.
        </p>

        <div className="mt-10 w-52 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-full brand-gradient animate-splash-progress rounded-full" />
        </div>

        <button
          type="button"
          onClick={onFinish}
          className="mt-8 text-xs font-medium text-slate-400 hover:text-white transition-colors min-h-[40px] px-4 whitespace-nowrap"
        >
          Enter Studio
        </button>
      </div>
    </div>
  );
}

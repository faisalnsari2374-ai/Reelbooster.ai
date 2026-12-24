interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export function BrandMark({ size = 'md', showWordmark = true }: BrandMarkProps) {
  const dims =
    size === 'sm' ? 'h-8 w-8 rounded-xl' : size === 'lg' ? 'h-14 w-14 rounded-2xl' : 'h-9 w-9 rounded-xl';
  const iconDims = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';
  const textClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <div
        className={`${dims} brand-gradient flex items-center justify-center shadow-lg shadow-violet-950/50 shrink-0`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className={iconDims} fill="none">
          <path
            d="M8 6.5L17.5 12L8 17.5V6.5Z"
            fill="white"
            fillOpacity="0.96"
          />
          <path
            d="M17 4.5L17.9 6.6L20 7.5L17.9 8.4L17 10.5L16.1 8.4L14 7.5L16.1 6.6L17 4.5Z"
            fill="#C4B5FD"
          />
        </svg>
      </div>
      {showWordmark && (
        <span className={`font-display ${textClass} font-bold tracking-tight text-white whitespace-nowrap shrink-0`}>
          ReelBoost AI
        </span>
      )}
    </div>
  );
}

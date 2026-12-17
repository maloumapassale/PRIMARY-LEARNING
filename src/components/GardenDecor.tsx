interface FlowerProps {
  variant?: 'pink' | 'blue' | 'sun';
  className?: string;
}

export function FlowerBlossom({ variant = 'pink', className = 'w-8 h-8' }: FlowerProps) {
  const petalColor =
    variant === 'pink' ? '#f472b6' : variant === 'blue' ? '#38bdf8' : '#facc15';
  const centerColor = variant === 'sun' ? '#f97316' : '#fde047';

  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      aria-hidden="true"
    >
      {[0, 72, 144, 216, 288].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const cx = 24 + 10 * Math.cos(rad);
        const cy = 24 + 10 * Math.sin(rad);
        return (
          <circle
            key={deg}
            cx={cx}
            cy={cy}
            r="7.5"
            fill={petalColor}
            opacity="0.92"
          />
        );
      })}
      <circle cx="24" cy="24" r="6" fill={centerColor} />
    </svg>
  );
}

export function FlowerGarland() {
  return (
    <div
      className="flex items-center justify-center gap-3 pointer-events-none select-none"
      aria-hidden="true"
    >
      <FlowerBlossom variant="pink" className="w-6 h-6 animate-kid-float" />
      <span className="w-6 h-0.5 rounded-full bg-pink-200 dark:bg-pink-800" />
      <FlowerBlossom variant="blue" className="w-7 h-7 animate-kid-wave" />
      <span className="w-6 h-0.5 rounded-full bg-sky-200 dark:bg-sky-800" />
      <FlowerBlossom variant="pink" className="w-6 h-6 animate-kid-float" />
    </div>
  );
}

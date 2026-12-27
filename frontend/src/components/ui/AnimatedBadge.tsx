import React from 'react';

export function AnimatedBadge({
  children,
  className = '',
  showDot = true,
}: {
  children: React.ReactNode;
  className?: string;
  showDot?: boolean;
}) {
  return (
    <span
      className={`group relative inline-flex overflow-hidden rounded-full p-[1px] shadow-[0_0_24px_rgba(59,130,246,0.2)] transition duration-300 hover:scale-[1.02] hover:shadow-[0_0_32px_rgba(56,189,248,0.35)] ${className}`}
    >
      {/* Rotating Electric Blue Border Beam */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-200%] animate-[spin_4.5s_linear_infinite] bg-[conic-gradient(from_0deg,transparent_0deg,transparent_275deg,rgba(56,189,248,0.95)_320deg,rgba(59,130,246,0.35)_355deg,transparent_360deg)]"
      />

      {/* Inner Pill Surface */}
      <span className="relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-blue-400/25 bg-[#070d1d]/95 px-3.5 py-1 text-xs font-semibold text-sky-300 backdrop-blur-md">
        {/* Shimmer Light Sweep */}
        <span
          aria-hidden="true"
          className="animate-badge-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-sky-400/25 to-transparent"
        />

        {showDot && (
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-400" />
          </span>
        )}
        <span className="relative z-10">{children}</span>
      </span>
    </span>
  );
}

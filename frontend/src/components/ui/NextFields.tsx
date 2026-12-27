'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface NextSelectOption<T extends string = string> {
  value: T;
  label: string;
  hint?: string;
  toneClass?: string;
}

interface NextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  startIcon?: React.ReactNode;
  containerClassName?: string;
  accent?: 'lime' | 'blue';
}

export function NextInput({
  label,
  hint,
  error,
  startIcon,
  containerClassName = '',
  className = '',
  accent = 'blue',
  id,
  ...props
}: NextInputProps) {
  const focusRing =
    accent === 'blue'
      ? 'border-blue-500/25 hover:border-blue-400/45 focus:border-[#3b82f6] focus:shadow-[0_0_0_3px_rgba(59,130,246,0.18)]'
      : 'border-white/15 hover:border-white/25 focus:border-[#d8ff2b] focus:shadow-[0_0_0_3px_rgba(216,255,43,0.12)]';
  const iconFocus = accent === 'blue' ? 'group-focus-within:text-sky-400' : 'group-focus-within:text-[#d8ff2b]';

  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-xs font-semibold tracking-wide text-zinc-300">
          {label}
        </label>
      )}
      <div className="group relative flex items-center">
        {startIcon && (
          <span className={`pointer-events-none absolute left-3.5 flex items-center text-zinc-500 transition-colors ${iconFocus}`}>
            {startIcon}
          </span>
        )}
        <input
          id={id}
          {...props}
          className={`w-full rounded-2xl border bg-[#060b16]/90 py-2.5 text-sm text-white placeholder-zinc-500 transition duration-200 focus:bg-[#060b16] focus:outline-none ${
            startIcon ? 'pl-10 pr-4' : 'px-4'
          } ${
            error
              ? 'border-rose-500/60 focus:border-rose-400 focus:shadow-[0_0_0_3px_rgba(244,63,94,0.14)]'
              : focusRing
          } ${className}`}
        />
      </div>
      {error && <p className="mt-1 text-[11px] text-rose-300">{error}</p>}
      {!error && hint && <p className="mt-1 text-[11px] text-zinc-500">{hint}</p>}
    </div>
  );
}

interface NextTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
  accent?: 'lime' | 'blue';
}

export function NextTextarea({
  label,
  hint,
  error,
  containerClassName = '',
  className = '',
  accent = 'blue',
  id,
  ...props
}: NextTextareaProps) {
  const focusRing =
    accent === 'blue'
      ? 'border-blue-500/25 hover:border-blue-400/45 focus:border-[#3b82f6] focus:shadow-[0_0_0_3px_rgba(59,130,246,0.18)]'
      : 'border-white/15 hover:border-white/25 focus:border-[#d8ff2b] focus:shadow-[0_0_0_3px_rgba(216,255,43,0.12)]';

  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-xs font-semibold tracking-wide text-zinc-300">
          {label}
        </label>
      )}
      <textarea
        id={id}
        {...props}
        className={`w-full rounded-2xl border bg-[#060b16]/90 px-4 py-3 text-sm text-white placeholder-zinc-500 transition duration-200 focus:bg-[#060b16] focus:outline-none ${
          error
            ? 'border-rose-500/60 focus:border-rose-400 focus:shadow-[0_0_0_3px_rgba(244,63,94,0.14)]'
            : focusRing
        } ${className}`}
      />
      {error && <p className="mt-1 text-[11px] text-rose-300">{error}</p>}
      {!error && hint && <p className="mt-1 text-[11px] text-zinc-500">{hint}</p>}
    </div>
  );
}

export function NextSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  fullWidth = true,
  size = 'md',
  accent = 'blue',
  className = '',
}: {
  label?: string;
  value: T;
  options: NextSelectOption<T>[];
  onChange: (next: T) => void;
  fullWidth?: boolean;
  size?: 'sm' | 'md';
  accent?: 'lime' | 'blue';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const current = options.find((o) => o.value === value) || options[0];
  const padClass = size === 'sm' ? 'px-3 py-2 text-xs rounded-xl' : 'px-4 py-2.5 text-sm rounded-2xl';
  const isBlue = accent === 'blue';
  const btnOpenClass = isBlue
    ? 'border-[#3b82f6] bg-[#060b16] shadow-[0_0_0_3px_rgba(59,130,246,0.18)]'
    : 'border-[#d8ff2b] bg-[#0b0c0e] shadow-[0_0_0_3px_rgba(216,255,43,0.12)]';
  const btnClosedClass = isBlue
    ? 'border-blue-500/25 bg-[#060b16]/90 hover:border-blue-400/45'
    : 'border-white/15 bg-[#0b0c0e]/90 hover:border-white/30';
  const popoverClass = isBlue
    ? 'border-blue-500/25 bg-[#080e1e] ring-blue-400/10'
    : 'border-white/15 bg-[#131417] ring-white/5';

  return (
    <div
      ref={containerRef}
      className={`relative ${fullWidth ? 'w-full' : 'inline-block min-w-[160px]'} ${className}`}
    >
      {label && (
        <label className="mb-1.5 block text-xs font-semibold tracking-wide text-zinc-300">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-2 border font-medium transition duration-200 ${padClass} ${
          open ? btnOpenClass : btnClosedClass
        } ${current?.toneClass || 'text-white'}`}
      >
        <span className="truncate">{current?.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
            open ? `rotate-180 ${isBlue ? 'text-sky-400' : 'text-[#d8ff2b]'}` : ''
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 z-50 mt-1.5 max-h-64 w-full min-w-[185px] overflow-y-auto rounded-2xl border p-1.5 shadow-[0_18px_45px_rgba(0,0,0,0.82)] ring-1 backdrop-blur-xl ${popoverClass}`}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (opt.value !== value) onChange(opt.value);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                  active
                    ? isBlue
                      ? 'bg-blue-500/20 font-bold text-sky-300'
                      : 'bg-[#d8ff2b]/15 font-bold text-[#d8ff2b]'
                    : 'text-zinc-200 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <div>
                  <div
                    className={
                      active
                        ? isBlue
                          ? 'text-sky-300'
                          : 'text-[#d8ff2b]'
                        : opt.toneClass || 'text-white'
                    }
                  >
                    {opt.label}
                  </div>
                  {opt.hint && <div className="text-[10px] text-zinc-500">{opt.hint}</div>}
                </div>
                {active && (
                  <Check
                    className={`h-3.5 w-3.5 shrink-0 ${isBlue ? 'text-sky-400' : 'text-[#d8ff2b]'}`}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

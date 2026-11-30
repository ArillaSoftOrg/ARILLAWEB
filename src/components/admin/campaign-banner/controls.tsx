'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { isHexColor } from '@/lib/campaign-banner/model';

export const C = {
  ink: '#101010',
  text: '#374151',
  muted: '#5f6b7a',
  border: '#E8E7E3',
  borderStrong: '#D4D3CE',
  surface: '#ffffff',
  page: '#F7F7F5',
  accent: '#C7F36B',
  error: '#b91c1c',
  warn: '#92400e',
  warnBg: '#fffbeb',
} as const;

export function Section({
  title,
  description,
  children,
  right,
  disabled,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  right?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <section className="rounded-xl" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
      <header className="flex items-start justify-between gap-4 px-5 pt-5 pb-4" style={{ borderBottom: `1px solid ${C.border}` }}>
        <div>
          <h2 className="text-[15px] font-semibold" style={{ color: C.ink }}>
            {title}
          </h2>
          {description && (
            <p className="text-xs mt-1" style={{ color: C.muted }}>
              {description}
            </p>
          )}
        </div>
        {right}
      </header>
      <div className="px-5 py-5 space-y-5" style={disabled ? { opacity: 0.5, pointerEvents: 'none' } : undefined} aria-disabled={disabled || undefined}>
        {children}
      </div>
    </section>
  );
}

export function Field({
  label,
  hint,
  error,
  warning,
  children,
  htmlFor,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  warning?: string;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-[13px] font-medium mb-1.5" style={{ color: C.ink }}>
        {label}
      </label>
      {children}
      {hint && !error && (
        <p className="text-xs mt-1.5" style={{ color: C.muted }}>
          {hint}
        </p>
      )}
      {error && (
        <p className="text-xs mt-1.5" role="alert" style={{ color: C.error }}>
          {error}
        </p>
      )}
      {warning && !error && (
        <p className="text-xs mt-1.5 px-2 py-1 rounded" style={{ color: C.warn, background: C.warnBg }}>
          {warning}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  'w-full h-10 px-3 rounded-lg border text-sm bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:bg-slate-50 disabled:text-slate-400';

export const inputStyle = (hasError?: boolean) => ({
  borderColor: hasError ? '#ef4444' : C.border,
  color: C.ink,
  '--tw-ring-color': C.ink,
}) as React.CSSProperties;

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
  compact,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  /** Switch only (e.g. in a section header); the label stays as its accessible name. */
  compact?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className={compact ? 'sr-only' : undefined}>
        <label htmlFor={id} className="text-[13px] font-medium cursor-pointer" style={{ color: C.ink }}>
          {label}
        </label>
        {description && (
          <p className="text-xs mt-0.5" style={{ color: C.muted }}>
            {description}
          </p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="relative inline-flex flex-none items-center w-11 h-6 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50"
        style={{ background: checked ? C.ink : '#cbd5e1', '--tw-ring-color': C.ink } as React.CSSProperties}
      >
        <span
          className="inline-block w-4 h-4 rounded-full shadow transition-transform"
          style={{ background: checked ? C.accent : '#fff', transform: checked ? 'translateX(24px)' : 'translateX(4px)' }}
        />
      </button>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  ariaLabel: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex p-1 rounded-lg gap-1" style={{ background: C.page, border: `1px solid ${C.border}` }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className="px-3 h-8 rounded-md text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2"
            style={{
              background: active ? C.surface : 'transparent',
              color: active ? C.ink : C.muted,
              boxShadow: active ? '0 1px 2px rgba(16,16,16,0.08)' : 'none',
              '--tw-ring-color': C.ink,
            } as React.CSSProperties}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Colour picker + manual HEX input. Invalid HEX stays in the field (with an error) instead of being lost. */
export function ColorInput({
  value,
  onChange,
  hasError,
  disabled,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  hasError?: boolean;
  disabled?: boolean;
  id?: string;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const valid: boolean = isHexColor(`${draft}`);
  return (
    <div className="flex gap-2">
      <input
        type="color"
        aria-label="Renk seçici"
        value={isHexColor(value) ? value.toLowerCase() : '#000000'}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-10 h-10 p-0.5 rounded-lg border cursor-pointer flex-none"
        style={{ borderColor: C.border }}
      />
      <input
        id={id}
        type="text"
        inputMode="text"
        spellCheck={false}
        maxLength={7}
        value={draft}
        disabled={disabled}
        onChange={(e) => {
          let v = e.target.value.trim();
          if (v && !v.startsWith('#')) v = `#${v}`;
          setDraft(v);
          onChange(v);
        }}
        className={`${inputClass} font-mono uppercase`}
        style={inputStyle(hasError || (!valid && draft.length > 0))}
        placeholder="#RRGGBB"
      />
    </div>
  );
}

/** Numeric input that lets the field be empty while typing, and commits numbers only. */
export function NumberInput({
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  hasError,
  id,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  hasError?: boolean;
  id?: string;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  return (
    <div className="relative">
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={draft}
        disabled={disabled}
        onChange={(e) => {
          setDraft(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value !== '' && Number.isFinite(n)) onChange(n);
        }}
        onBlur={() => {
          if (draft === '' || !Number.isFinite(Number(draft))) setDraft(String(value));
        }}
        className={inputClass}
        style={{ ...inputStyle(hasError), paddingRight: suffix ? 44 : undefined }}
      />
      {suffix && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs pointer-events-none" style={{ color: C.muted }}>
          {suffix}
        </span>
      )}
    </div>
  );
}

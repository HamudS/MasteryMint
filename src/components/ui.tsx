import React, { useEffect, useRef } from 'react';
import { LoaderCircle, X } from 'lucide-react';

import { cx } from '../lib/cx';

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger' | 'mint';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-ink text-paper hover:bg-ink/90 shadow-[0_2px_0_rgb(var(--ink)/0.25)]',
  secondary: 'border border-line bg-paper text-ink hover:border-ink/40',
  quiet: 'text-ink hover:bg-ink/[0.06]',
  danger: 'border border-margin/40 bg-paper text-margin hover:bg-margin/[0.06]',
  mint: 'bg-mark text-ink hover:brightness-105 shadow-[0_2px_0_rgb(var(--mint-ink)/0.35)]',
};
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-small gap-1.5',
  md: 'h-11 px-4 text-body gap-2',
  lg: 'h-14 px-6 text-lead gap-2.5',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  loading?: boolean;
  href?: string;
}

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', size = 'md', icon, iconRight, loading, href, className, children, disabled, ...rest }) => {
  const classes = cx(
    'inline-flex shrink-0 items-center justify-center rounded-control font-bold transition-[background,border,filter,transform] active:translate-y-px disabled:opacity-45 disabled:active:translate-y-0',
    variants[variant],
    sizes[size],
    className
  );
  const content = (
    <>
      {loading ? <LoaderCircle className="size-[1.1em] animate-spin" aria-hidden /> : icon}
      {children}
      {iconRight}
    </>
  );
  if (href) {
    return (
      <a className={classes} href={href}>
        {content}
      </a>
    );
  }
  return (
    <button type="button" className={classes} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
};

export const IconButton: React.FC<ButtonProps & { label: string }> = ({ label, icon, className, variant = 'quiet', ...rest }) => (
  <Button variant={variant} aria-label={label} title={label} className={cx('!px-0 w-11', className)} {...rest} icon={icon} />
);

export const Spinner: React.FC<{ label?: string }> = ({ label = 'Loading' }) => (
  <div className="flex min-h-[40vh] w-full items-center justify-center" role="status">
    <LoaderCircle className="size-7 animate-spin text-ink-2" aria-hidden />
    <span className="sr-only">{label}</span>
  </div>
);

/** A highlighter-coloured progress bar. */
export const Bar: React.FC<{ value: number; label?: string; className?: string; tone?: 'mark' | 'ink' }> = ({ value, label, className, tone = 'mark' }) => (
  <div
    className={cx('h-2 w-full overflow-hidden rounded-full bg-ink/[0.08]', className)}
    role="progressbar"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(value)}
    aria-label={label}
  >
    <div className={cx('h-full rounded-full transition-[width] duration-500', tone === 'mark' ? 'bg-mark' : 'bg-ink')} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
  </div>
);

export const Ring: React.FC<{ value: number; size?: number; stroke?: number; children?: React.ReactNode; label: string }> = ({ value, size = 120, stroke = 10, children, label }) => {
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgb(var(--ink) / 0.08)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgb(var(--mint-ink))"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - Math.max(0, Math.min(100, value)) / 100)}
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
};

export const Modal: React.FC<{ open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }> = ({ open, onClose, title, children, wide }) => {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cx(
        'w-[calc(100%-2rem)] rounded-panel border border-line bg-paper p-0 text-ink shadow-lift backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]',
        wide ? 'max-w-2xl' : 'max-w-lg'
      )}
    >
      {open && (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 md:px-6">
            <h2 className="text-h3 font-semibold">{title}</h2>
            <IconButton label="Close" icon={<X className="size-5" />} onClick={onClose} />
          </div>
          <div className="overflow-y-auto px-5 py-5 md:px-6">{children}</div>
        </div>
      )}
    </dialog>
  );
};

export const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <label className="flex flex-col gap-1.5">
    <span className="text-small font-bold">{label}</span>
    {children}
    {hint && <span className="text-caption text-ink-2">{hint}</span>}
  </label>
);

export const inputClass =
  'h-11 w-full rounded-control border border-line bg-paper px-3 text-body text-ink placeholder:text-ink-2/70 focus:border-ink focus:outline-none focus-visible:outline-none';

export const PageTitle: React.FC<{ title: string; text?: React.ReactNode; actions?: React.ReactNode }> = ({ title, text, actions }) => (
  <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div className="flex flex-col gap-1.5">
      <h1 className="text-h1 font-semibold">{title}</h1>
      {text && <p className="max-w-read text-ink-2">{text}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const Empty: React.FC<{ icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }> = ({ icon, title, text, action }) => (
  <div className="flex flex-col items-start gap-3 rounded-panel border border-dashed border-ink/20 px-6 py-10 sm:items-center sm:text-center">
    <div className="grid size-12 place-items-center rounded-full bg-mark/40 text-ink">{icon}</div>
    <h2 className="text-h3 font-semibold">{title}</h2>
    <p className="max-w-md text-ink-2">{text}</p>
    {action}
  </div>
);

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: Array<{ value: T; label: string; icon?: React.ReactNode }>; onChange: (value: T) => void; label: string }) {
  return (
    <div className="inline-flex rounded-control border border-line bg-paper p-1" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cx(
            'inline-flex h-9 items-center gap-1.5 rounded-[7px] px-3 text-small font-bold transition-colors',
            value === option.value ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink'
          )}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Highlights the first appearance of each term with a highlighter stroke. */
export const Marked: React.FC<{ text: string; terms?: string[] }> = ({ text, terms = [] }) => {
  const usable = [...terms].filter((term) => term.length > 2).sort((a, b) => b.length - a.length);
  if (usable.length === 0) return <>{text}</>;
  const escape = (term: string) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${usable.map(escape).join('|')})(?:s|es)?(?![\\p{L}\\p{N}])`, 'giu');
  const seen = new Set<string>();
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const key = match[1].toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(text.slice(last, match.index));
    parts.push(
      <mark key={match.index} className="mark text-inherit">
        {match[0]}
      </mark>
    );
    last = (match.index ?? 0) + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
};

/** An index card: the heading above the red line, the text on the blue lines. */
export const RuledPanel: React.FC<{ label?: string; title: string; children?: React.ReactNode; actions?: React.ReactNode; className?: string }> = ({ label, title, children, actions, className }) => (
  <div className={cx('ruled ruled-tall rounded-card px-6 pb-7 shadow-lift sm:px-9', className)}>
    <div className="flex h-[4.75rem] flex-col justify-end pb-2">
      {label && <span className="text-caption text-ink-2">{label}</span>}
      <h2 className="truncate font-display text-[1.75rem] font-semibold leading-[2.25rem] tracking-[-0.025em] sm:text-h1">{title}</h2>
    </div>
    {children && <div className="max-w-xl text-ink-2 [&_p]:leading-[2rem]">{children}</div>}
    {actions && <div className="mt-6 flex flex-wrap gap-2">{actions}</div>}
  </div>
);

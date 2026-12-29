import React from 'react';
import { ChartNoAxesColumn, House, Layers, Library, Plus, Settings, X } from 'lucide-react';
import { href, Route } from '../lib/router';
import { cx } from '../lib/cx';

export const Logo: React.FC<{ className?: string }> = ({ className }) => (
  <span className={cx('inline-flex items-center gap-2 font-display text-[1.2rem] font-bold tracking-[-0.02em]', className)}>
    <svg viewBox="0 0 64 64" className="size-7" aria-hidden>
      <rect x="6" y="12" width="52" height="40" rx="5" fill="rgb(var(--paper))" stroke="rgb(var(--ink))" strokeWidth="4" />
      <path d="M6 24h52" stroke="rgb(var(--margin))" strokeWidth="3" />
      <path d="M15 35h26" stroke="rgb(var(--mark))" strokeWidth="9" strokeLinecap="round" />
      <path d="M15 44h18" stroke="rgb(var(--rule))" strokeWidth="3" strokeLinecap="round" />
    </svg>
    MasteryMint
  </span>
);

const NAV = [
  { name: 'today', label: 'Today', icon: House },
  { name: 'library', label: 'Library', icon: Library },
  { name: 'practice', label: 'Practice', icon: Layers },
  { name: 'progress', label: 'Progress', icon: ChartNoAxesColumn },
] as const;

const activeFor = (route: Route): string => {
  if (route.name === 'module' || route.name === 'new') return 'library';
  if (route.name === 'session') return 'practice';
  return route.name;
};

export const Shell: React.FC<{ route: Route; children: React.ReactNode }> = ({ route, children }) => {
  const active = activeFor(route);
  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-paper px-4 py-5 md:flex">
        <a href={href('today')} className="mb-7 px-2">
          <Logo />
        </a>
        <a
          href={href('new')}
          className="mb-6 inline-flex h-11 items-center gap-2 rounded-control bg-ink px-4 font-bold text-paper shadow-[0_2px_0_rgb(var(--ink)/0.25)] hover:bg-ink/90"
        >
          <Plus className="size-5" aria-hidden />
          New study set
        </a>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {NAV.map(({ name, label, icon: Icon }) => (
            <a
              key={name}
              href={href(name)}
              aria-current={active === name ? 'page' : undefined}
              className={cx(
                'relative flex h-11 items-center gap-3 rounded-control px-3 font-bold transition-colors',
                active === name ? 'bg-mark/35 text-ink' : 'text-ink-2 hover:bg-ink/[0.05] hover:text-ink'
              )}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </a>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3">
          <a
            href={href('settings')}
            aria-current={active === 'settings' ? 'page' : undefined}
            className={cx(
              'flex h-11 items-center gap-3 rounded-control px-3 font-bold',
              active === 'settings' ? 'bg-mark/35 text-ink' : 'text-ink-2 hover:bg-ink/[0.05] hover:text-ink'
            )}
          >
            <Settings className="size-5" aria-hidden />
            Settings
          </a>
          <p className="px-3 text-caption text-ink-2">Everything is saved in this browser only.</p>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-paper/90 px-4 backdrop-blur md:hidden">
        <a href={href('today')}>
          <Logo />
        </a>
        <a href={href('settings')} aria-label="Settings" className="grid size-11 place-items-center rounded-control text-ink-2 hover:text-ink">
          <Settings className="size-5" aria-hidden />
        </a>
      </header>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-6 sm:px-6 md:px-10 md:pb-16 md:pt-10">
        <div className="mx-auto max-w-page">{children}</div>
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {NAV.slice(0, 2).map(({ name, label, icon: Icon }) => (
            <TabLink key={name} name={name} label={label} icon={<Icon className="size-[1.35rem]" aria-hidden />} active={active === name} />
          ))}
          <a href={href('new')} className="grid place-items-center" aria-label="New study set">
            <span className="grid size-12 -translate-y-2 place-items-center rounded-full bg-ink text-paper shadow-lift">
              <Plus className="size-6" aria-hidden />
            </span>
          </a>
          {NAV.slice(2).map(({ name, label, icon: Icon }) => (
            <TabLink key={name} name={name} label={label} icon={<Icon className="size-[1.35rem]" aria-hidden />} active={active === name} />
          ))}
        </div>
      </nav>
    </div>
  );
};

const TabLink: React.FC<{ name: string; label: string; icon: React.ReactNode; active: boolean }> = ({ name, label, icon, active }) => (
  <a
    href={href(name)}
    aria-current={active ? 'page' : undefined}
    className={cx('flex h-16 flex-col items-center justify-center gap-1 text-[0.75rem] font-bold', active ? 'text-ink' : 'text-ink-2')}
  >
    <span className={cx('grid h-7 w-12 place-items-center rounded-full', active && 'bg-mark/45')}>{icon}</span>
    {label}
  </a>
);

/** A distraction-free frame for study sessions. */
export const FocusFrame: React.FC<{ title: string; onClose: () => void; progress?: React.ReactNode; children: React.ReactNode }> = ({ title, onClose, progress, children }) => (
  <div className="min-h-screen">
    <header className="sticky top-0 z-20 border-b border-line bg-desk/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
        <button type="button" onClick={onClose} aria-label="Close session" className="grid size-11 shrink-0 place-items-center rounded-control text-ink-2 hover:bg-ink/[0.06] hover:text-ink">
          <X className="size-5" aria-hidden />
        </button>
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <span className="truncate font-display font-semibold">{title}</span>
          <div className="ml-auto flex w-40 shrink-0 items-center gap-3 sm:w-64">{progress}</div>
        </div>
      </div>
    </header>
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:pt-12">{children}</main>
  </div>
);

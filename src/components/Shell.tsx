import { asset } from '../lib/asset';
import { BookOpen, CalendarClock, CloudOff, Ellipsis, HardDrive, LoaderCircle, Trophy, TriangleAlert, CloudCheck } from 'lucide-react';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { href, type Route } from '../lib/router';
import { usePassport } from '../state/store';

/* ---------------- Toasts ---------------- */

interface ToastItem {
  id: number;
  title: string;
  body?: string;
  tone: 'success' | 'info' | 'error';
}
const ToastCtx = createContext<(t: Omit<ToastItem, 'id'>) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const push = useCallback((t: Omit<ToastItem, 'id'>) => {
    const id = nextId.current++;
    setItems((list) => [...list.slice(-1), { ...t, id }]);
    window.setTimeout(() => setItems((list) => list.filter((x) => x.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-40 flex flex-col items-center gap-2 px-4" aria-live="polite">
        {items.map((t) => (
          <div
            key={t.id}
            className={`toast pointer-events-auto w-full max-w-[420px] rounded-2xl px-4 py-3 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.6)] ${
              t.tone === 'error' ? 'bg-red text-ivory' : 'bg-navy text-ivory'
            }`}
          >
            <p className="font-semibold">{t.title}</p>
            {t.body && <p className="text-[15px] text-ivory/85">{t.body}</p>}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------------- Status strip ---------------- */

export function SyncStatus() {
  const { state, net, backend } = usePassport();
  const entries = Object.values(state.sync);
  const waiting = entries.filter((e) => e.status === 'queued' || e.status === 'sending').length;
  const failed = entries.filter((e) => e.status === 'failed').length;
  const sending = entries.some((e) => e.status === 'sending');

  let icon = <HardDrive size={15} />;
  let text = 'Saved on this phone';
  let tone = 'text-ivory/75';

  if (!net.saved) {
    icon = <TriangleAlert size={15} />;
    text = 'This browser is blocking saves. Keep this tab open.';
    tone = 'text-[#ffb4b4]';
  } else if (backend) {
    if (!net.online) {
      icon = <CloudOff size={15} />;
      text = waiting ? `Offline · ${waiting} waiting to send` : 'Offline · answers saved on this phone';
      tone = 'text-gold-bright';
    } else if (failed) {
      icon = <TriangleAlert size={15} />;
      text = `${failed} not sent · open the page to retry`;
      tone = 'text-[#ffb4b4]';
    } else if (waiting) {
      icon = <LoaderCircle size={15} className={sending ? 'animate-spin' : ''} />;
      text = `Sending ${waiting}…`;
      tone = 'text-gold-bright';
    } else if (entries.some((e) => e.status === 'submitted')) {
      icon = <CloudCheck size={15} />;
      text = 'All marked answers sent to sponsors';
      tone = 'text-[#a6dcc4]';
    }
  }

  return (
    <p className={`flex items-center gap-1.5 text-[13px] font-medium ${tone}`} role="status">
      {icon}
      <span className="truncate">{text}</span>
    </p>
  );
}

/* ---------------- Shell ---------------- */

const TABS: { route: Route; label: string; icon: typeof BookOpen; match: Route['name'][] }[] = [
  { route: { name: 'passport' }, label: 'Passport', icon: BookOpen, match: ['passport', 'page', 'certificate'] },
  { route: { name: 'itinerary' }, label: 'Schedule', icon: CalendarClock, match: ['itinerary'] },
  { route: { name: 'leaderboard' }, label: 'Results', icon: Trophy, match: ['leaderboard'] },
  { route: { name: 'more' }, label: 'More', icon: Ellipsis, match: ['more'] },
];

export function Shell({ route, children }: { route: Route; children: ReactNode }) {
  const { state } = usePassport();
  return (
    <div className="flex min-h-dvh flex-col bg-navy-deep">
      <header className="leather sticky top-0 z-30 border-b border-gold/25 px-4 pt-[max(env(safe-area-inset-top),10px)] pb-2.5">
        <div className="mx-auto flex max-w-[640px] items-center gap-3">
          <a href={href({ name: 'passport' })} className="shrink-0" aria-label="Passport home">
            <img src={asset('brand/crest.png')} alt="" width={38} height={38} className="h-[38px] w-[38px]" />
          </a>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[15px] font-bold tracking-[0.12em] text-gold-bright">
              {state.team ? `${state.team.student ? `${state.team.student} · ` : ''}${state.team.name}`.toUpperCase() : 'BALKAN PASSPORT'}
            </p>
            <SyncStatus />
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col">{children}</div>

      <nav
        className="leather sticky bottom-0 z-30 border-t border-gold/25 pb-[env(safe-area-inset-bottom)]"
        aria-label="Main"
      >
        <ul className="mx-auto grid max-w-[640px] grid-cols-4">
          {TABS.map((t) => {
            const active = t.match.includes(route.name);
            const Icon = t.icon;
            return (
              <li key={t.label}>
                <a
                  href={href(t.route)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[64px] flex-col items-center justify-center gap-1 text-[12.5px] font-semibold tracking-wide transition-colors ${
                    active ? 'text-gold-bright' : 'text-ivory/65 hover:text-ivory'
                  }`}
                >
                  <Icon size={22} strokeWidth={active ? 2.2 : 1.8} />
                  {t.label}
                  <span className={`h-[3px] w-6 rounded-full transition-opacity ${active ? 'bg-gold opacity-100' : 'opacity-0'}`} />
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** Ivory passport sheet that fills the content area. */
export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <main className={`paper on-paper flex-1 px-4 pt-5 pb-10 sm:px-6 ${className}`}>
      <div className="mx-auto max-w-[640px]">{children}</div>
    </main>
  );
}

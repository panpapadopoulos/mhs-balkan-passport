import { asset } from '../lib/asset';
import { Award, ChevronRight, Lock } from 'lucide-react';
import { SCHEDULE_LOCK } from '../config';
import { CATEGORIES } from '../data/challenges';
import { EVENT } from '../data/schedule';
import { fnv1a } from '../lib/hash';
import { mrzLines } from '../lib/mrz';
import { categoryCount } from '../lib/progress';
import { href } from '../lib/router';
import { categoryOpen } from '../lib/time';
import { usePassport } from '../state/store';
import { Page } from './Shell';
import { Stamp, StampSlot } from './Stamps';

export function passportNumber(deviceId: string): string {
  return `BPC ${fnv1a(deviceId).slice(0, 6).toUpperCase()}`;
}

function DataPage() {
  const { state } = usePassport();
  const team = state.team!;
  const [l1, l2] = mrzLines(team.student, team.name, team.code);
  const issued = new Date(team.registeredAt);
  const rows: [string, string][] = [
    ['Holder', team.student || '—'],
    ['Group', team.name],
    ['Valid for', EVENT.dateShort],
    ['Issued', issued.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })],
  ];
  return (
    <section aria-label="Passport data page" className="relative overflow-hidden rounded-2xl border border-gold/50 bg-[#fbf7ee] shadow-[0_14px_30px_-18px_rgb(8_22_41/0.55)]">
      <div className="flex items-center justify-between bg-navy px-4 py-2">
        <p className="font-display text-[12.5px] font-bold tracking-[0.2em] text-gold-bright">BALKAN PASSPORT</p>
        <p className="nums font-mono text-[12px] tracking-[0.12em] text-ivory/80">{passportNumber(state.deviceId)}</p>
      </div>
      <div className="flex gap-4 p-4">
        <div className="w-[88px] shrink-0">
          <img src={asset('brand/crest.png')} alt="" width={88} height={88} className="h-[88px] w-[88px]" />
          <p className="mt-2 text-center font-display text-[10.5px] font-bold tracking-[0.14em] text-gold-ink">CHICAGO 2026</p>
        </div>
        <dl className="min-w-0 flex-1 space-y-1.5">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[11.5px] font-semibold tracking-[0.12em] text-ink-soft uppercase">{k}</dt>
              <dd className={`truncate ${k === 'Holder' || k === 'Group' ?'font-display text-[19px] font-bold tracking-[0.03em]' : 'text-[15px] font-medium'}`}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="border-t border-dashed border-paper-line bg-ivory-deep/60 px-4 py-2.5" aria-hidden="true">
        <p className="overflow-hidden font-mono text-[10.5px] leading-[1.55] tracking-[0.06em] whitespace-nowrap text-navy/75 sm:text-[12px]">
          {l1}
          <br />
          {l2}
        </p>
      </div>
    </section>
  );
}

function ProgressBlock() {
  const { progress, backend, state } = usePassport();
  return (
    <section aria-label="Progress" className="mt-6">
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-display text-[20px] font-bold tracking-[0.06em]">Your journey</h2>
        <p className="nums text-[15px] font-semibold text-ink-soft">{progress.percent}% complete</p>
      </div>
      <div
        className="mt-3 h-3 overflow-hidden rounded-full bg-ivory-deep ring-1 ring-paper-line"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.completed}
        aria-label="Challenges completed"
      >
        <div className="bar-fill h-full rounded-full bg-gradient-to-r from-gold-ink via-gold to-gold-bright" style={{ transform: `scaleX(${progress.completed / progress.total})` }} />
      </div>

      <dl className="mt-4 grid grid-cols-3 divide-x divide-paper-line rounded-xl border border-paper-line bg-[#fbf7ee]">
        <div className="px-3 py-3 text-center">
          <dt className="text-[12px] font-semibold tracking-[0.1em] text-ink-soft uppercase">Done</dt>
          <dd className="nums mt-0.5 text-[24px] font-bold">
            {progress.completed}
            <span className="text-[15px] font-semibold text-ink-soft">/{progress.total}</span>
          </dd>
        </div>
        <div className="px-3 py-3 text-center">
          <dt className="text-[12px] font-semibold tracking-[0.1em] text-ink-soft uppercase">To go</dt>
          <dd className="nums mt-0.5 text-[24px] font-bold">{progress.remaining}</dd>
        </div>
        <div className="px-3 py-3 text-center">
          <dt className="text-[12px] font-semibold tracking-[0.1em] text-ink-soft uppercase">{progress.reviewedCount ? 'Approved' : 'Points'}</dt>
          <dd className="nums mt-0.5 text-[24px] font-bold">
            {progress.reviewedCount ? progress.approvedPoints : progress.claimedPoints}
            <span className="text-[15px] font-semibold text-ink-soft">/{progress.maxPoints}</span>
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-[13.5px] leading-snug text-ink-soft">
        {progress.reviewedCount
          ? `Official: ${progress.approvedPoints} points approved by sponsors across ${progress.reviewedCount} reviewed challenge${progress.reviewedCount === 1 ? '' : 's'}.`
          : backend
            ? 'Points shown are pending. They become official once a sponsor reviews your answers.'
            : 'Points shown are pending. Sponsors check your passport and award the official points at regroup.'}
        {state.reviewFetchedAt && ' '}
      </p>
    </section>
  );
}

function StampRow() {
  const { progress } = usePassport();
  return (
    <section aria-label="Stamps earned" className="mt-6">
      <h2 className="font-display text-[20px] font-bold tracking-[0.06em]">
        Stamps <span className="nums text-[15px] font-semibold text-ink-soft">{progress.stamps.length} of 4</span>
      </h2>
      <ul className="mt-3 grid grid-cols-4 gap-2">
        {CATEGORIES.map((c) => (
          <li key={c.id} className="flex justify-center">
            <a href={href({ name: 'page', category: c.id })} className="block" aria-label={`${c.name}: ${progress.stamps.includes(c.id) ? 'stamped' : 'not stamped yet'}`}>
              {progress.stamps.includes(c.id) ? <Stamp category={c.id} size={76} /> : <StampSlot label={c.short} size={72} />}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PageList() {
  const { state } = usePassport();
  return (
    <section aria-label="Passport pages" className="mt-7">
      <h2 className="font-display text-[20px] font-bold tracking-[0.06em]">Passport pages</h2>
      <ul className="mt-3 overflow-hidden rounded-2xl border border-paper-line bg-[#fbf7ee]">
        {CATEGORIES.map((c, i) => {
          const { done, total } = categoryCount(state, c.id);
          const locked = SCHEDULE_LOCK && !categoryOpen(c);
          const finished = done === total;
          return (
            <li key={c.id} className={i > 0 ? 'border-t border-paper-line' : ''}>
              <a href={href({ name: 'page', category: c.id })} className="flex min-h-[76px] items-center gap-3 px-4 py-3 transition-colors hover:bg-ivory-deep/60 active:bg-ivory-deep">
                <span
                  className={`nums grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 text-[15px] font-bold ${
                    finished ? 'border-green bg-green text-ivory' : 'border-paper-line text-navy'
                  }`}
                  aria-hidden="true"
                >
                  {done}/{total}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-tight">{c.name}</span>
                  <span className="mt-0.5 block text-[14px] text-ink-soft">
                    {locked ? `Opens ${c.window.split('–')[0]}` : c.window} · {total * 10} pts
                  </span>
                </span>
                {locked ? <Lock size={18} className="text-ink-soft" /> : <ChevronRight size={20} className="text-ink-soft" />}
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Dashboard() {
  const { progress } = usePassport();
  return (
    <Page>
      <div className="rise">
        <DataPage />
        {progress.allDone && (
          <a href={href({ name: 'certificate' })} className="btn btn-navy mt-5 w-full">
            <Award size={20} className="text-gold-bright" /> View your Explorer certificate
          </a>
        )}
        <ProgressBlock />
        <StampRow />
        <PageList />
      </div>
    </Page>
  );
}

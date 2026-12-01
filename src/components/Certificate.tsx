import { ArrowLeft, Download, Lock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CATEGORIES } from '../data/challenges';
import { asset } from '../lib/asset';
import { renderCertificate } from '../lib/certificate';
import { categoryCount } from '../lib/progress';
import { href } from '../lib/router';
import { usePassport } from '../state/store';
import { Page } from './Shell';
import { Stamp } from './Stamps';

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

/** Certificate details for the current passport, plus a PNG download action. */
export function useCertificate() {
  const { state, progress, dispatch } = usePassport();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (progress.allDone && !state.finishedAt) dispatch({ type: 'finish', at: new Date().toISOString() });
  }, [progress.allDone, state.finishedAt, dispatch]);

  const holder = state.team?.student || state.team?.name || '';
  const group = state.team?.name ?? '';
  const date = fmt(state.finishedAt ?? new Date().toISOString());
  const official = progress.reviewedCount === progress.total ? progress.approvedPoints : null;

  const download = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const blob = await renderCertificate({ student: holder, group, date, points: official });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Balkan-Explorer-${holder.replace(/[^\p{L}\p{N}]+/gu, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setError('Could not create the image on this device. Take a screenshot of the certificate instead.');
    } finally {
      setBusy(false);
    }
  }, [holder, group, date, official]);

  return { holder, group, date, official, busy, error, download };
}

/** The certificate itself, as shown on screen. */
export function CertificateCard({ holder, group, date, official, headingId }: { holder: string; group: string; date: string; official: number | null; headingId?: string }) {
  return (
    <section
      aria-label="Certificate of completion"
      className="relative overflow-hidden rounded-xl border-[6px] border-navy bg-[#fcf9f2] p-2 shadow-[0_20px_40px_-24px_rgb(8_22_41/0.8)]"
    >
      <div className="rounded-md border-2 border-gold px-5 py-6 text-center outline outline-1 outline-offset-[-7px] outline-gold/60">
        <img src={asset('brand/crest.png')} alt="" width={80} height={80} className="mx-auto h-[80px] w-[80px]" />
        <p className="mt-3 text-[12px] font-semibold tracking-[0.18em] text-gold-ink">MUNSTER HIGH SCHOOL · BALKAN CULTURE CLUB</p>
        <h1 id={headingId} className="mt-3 font-display text-[27px] leading-[1.1] font-bold tracking-[0.04em] sm:text-[34px]">
          OFFICIAL BALKAN EXPLORER
        </h1>
        <p className="mt-1.5 font-display text-[14px] font-bold tracking-[0.12em] text-red">CHICAGO CHRISTMAS EDITION 2026</p>
        <p className="mt-4 text-[15px] text-ink-soft">This certifies that</p>
        <p className="mt-1 font-display text-[30px] leading-tight font-bold break-words">{holder}</p>
        <div className="rule-gold mx-auto my-2 w-3/4" />
        <p className="text-[15px] text-ink-soft">of the group {group}</p>
        <p className="mx-auto mt-3 max-w-[36ch] text-[15.5px] leading-snug">
          completed all nine challenges, exploring Greek, Serbian and Balkan traditions in Chicago.
        </p>
        <p className="mt-3 text-[14px] font-semibold text-gold-ink">
          Completed {date}
          {official != null && ` · ${official} approved points`}
        </p>
        <div className="mt-4 flex justify-center gap-1">
          {CATEGORIES.map((c) => (
            <Stamp key={c.id} category={c.id} size={58} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function Certificate() {
  const { state, progress } = usePassport();
  const cert = useCertificate();

  if (!progress.allDone || !state.team) {
    return (
      <Page>
        <a href={href({ name: 'passport' })} className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-ink-soft">
          <ArrowLeft size={18} /> Passport
        </a>
        <div className="rounded-2xl border border-paper-line bg-[#fbf7ee] p-5">
          <Lock size={24} className="text-gold-ink" />
          <h1 className="mt-3 font-display text-[24px] font-bold tracking-[0.04em]">Certificate locked</h1>
          <p className="mt-1.5 text-ink-soft">Complete all nine challenges to unlock your Official Balkan Explorer certificate.</p>
          <ul className="mt-4 space-y-1.5">
            {CATEGORIES.map((c) => {
              const { done, total } = categoryCount(state, c.id);
              return (
                <li key={c.id} className="nums flex justify-between text-[15.5px]">
                  <span>{c.name}</span>
                  <span className={done === total ? 'font-semibold text-green' : 'text-ink-soft'}>
                    {done}/{total}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <a href={href({ name: 'passport' })} className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-ink-soft">
        <ArrowLeft size={18} /> Passport
      </a>
      <div className="rise">
        <CertificateCard holder={cert.holder} group={cert.group} date={cert.date} official={cert.official} />
      </div>
      <button type="button" className="btn btn-navy mt-5 w-full" onClick={() => void cert.download()} disabled={cert.busy}>
        <Download size={19} /> {cert.busy ? 'Preparing image…' : 'Download certificate'}
      </button>
      {cert.error && <p className="mt-2 text-[14.5px] font-medium text-red">{cert.error}</p>}
      {cert.official == null && (
        <p className="mt-3 text-[13.5px] text-ink-soft">Points appear on the certificate once sponsors have reviewed every challenge.</p>
      )}
    </Page>
  );
}

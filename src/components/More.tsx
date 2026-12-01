import qrcode from 'qrcode-generator';
import { Database, Globe, QrCode, RotateCcw, ShieldCheck, Users } from 'lucide-react';
import { asset } from '../lib/asset';
import { useMemo, useState } from 'react';
import { backendConfigured } from '../config';
import { EVENT } from '../data/schedule';
import { deletePhotoBlob } from '../lib/photo';
import { usePassport } from '../state/store';
import { Page } from './Shell';

function siteUrl(): string {
  return `${location.origin}${location.pathname}`;
}

function QrBlock() {
  const url = siteUrl();
  const isLocal = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
  const svg = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    return qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  }, [url]);
  return (
    <section className="rounded-2xl border border-paper-line bg-[#fbf7ee] p-4" aria-labelledby="qr-title">
      <h2 id="qr-title" className="flex items-center gap-2 font-display text-[18px] font-bold tracking-[0.05em]">
        <QrCode size={20} /> Share this passport site
      </h2>
      <div className="mx-auto mt-4 w-[220px] rounded-xl bg-white p-2 [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label={`QR code for ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="mt-3 text-center font-mono text-[12.5px] break-all text-ink-soft">{url}</p>
      {isLocal && (
        <p className="mt-2 text-center text-[13.5px] font-medium text-red">
          This is a local preview address. Print the QR code from the deployed site instead.
        </p>
      )}
    </section>
  );
}

export function More() {
  const { state, dispatch } = usePassport();
  const [confirming, setConfirming] = useState(false);
  const backend = backendConfigured();

  const reset = async () => {
    try {
      await deletePhotoBlob();
    } catch {
      /* nothing stored */
    }
    dispatch({ type: 'reset', keepDevice: true });
    location.hash = '#/';
  };

  return (
    <Page>
      <div className="rise space-y-5">
        <h1 className="font-display text-[27px] font-bold tracking-[0.05em]">More</h1>

        <a
          href={asset('')}
          className="flex min-h-[72px] items-center gap-3 rounded-2xl bg-navy p-4 text-ivory transition-transform active:scale-[0.98]"
        >
          <img src={asset('brand/crest.png')} alt="" width={48} height={48} className="h-12 w-12 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[17px] font-bold tracking-[0.06em] text-gold-bright">Club website</span>
            <span className="block text-[14.5px] text-ivory/80">munsterbalkanclub.com</span>
          </span>
          <Globe size={22} className="shrink-0 text-gold-bright" />
        </a>

        <QrBlock />

        <section className="rounded-2xl border border-paper-line bg-[#fbf7ee] p-4" aria-labelledby="data-title">
          <h2 id="data-title" className="flex items-center gap-2 font-display text-[18px] font-bold tracking-[0.05em]">
            <Database size={20} /> Where your answers live
          </h2>
          <ul className="mt-3 space-y-2 text-[15.5px] leading-snug">
            <li>
              <strong>On this phone:</strong> every answer saves instantly in this browser, even offline. Each student's passport is separate.
            </li>
            {backend ? (
              <li>
                <strong>With your sponsors:</strong> when you mark a challenge complete, it is sent to a private scoring sheet only the sponsors can open. If you lose signal, it sends when you are back online.
              </li>
            ) : (
              <li>
                <strong>Not sent anywhere:</strong> shared scoring is not connected for this site, so sponsors check passports in person.
              </li>
            )}
            <li>Clearing this browser's data or switching phones starts a fresh passport.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-paper-line bg-[#fbf7ee] p-4" aria-labelledby="privacy-title">
          <h2 id="privacy-title" className="flex items-center gap-2 font-display text-[18px] font-bold tracking-[0.05em]">
            <ShieldCheck size={20} className="text-green" /> Privacy
          </h2>
          <p className="mt-3 text-[15.5px] leading-snug">
            First names only, no accounts, no emails, no location. Results show group names and sponsor-approved points, nothing else. Group photos are never public.
          </p>
        </section>

        <section className="rounded-2xl border border-paper-line bg-[#fbf7ee] p-4" aria-labelledby="sponsors-title">
          <h2 id="sponsors-title" className="flex items-center gap-2 font-display text-[18px] font-bold tracking-[0.05em]">
            <Users size={20} /> Club sponsors
          </h2>
          <ul className="mt-3 space-y-2.5">
            {EVENT.sponsors.map((s) => (
              <li key={s.name}>
                <p className="font-semibold">{s.name}</p>
                <p className="text-[14.5px] text-ink-soft">{s.role}</p>
              </li>
            ))}
          </ul>
        </section>

        {state.team && (
          <section className="rounded-2xl border border-red/30 bg-[#fbf7ee] p-4" aria-labelledby="reset-title">
            <h2 id="reset-title" className="flex items-center gap-2 font-display text-[18px] font-bold tracking-[0.05em]">
              <RotateCcw size={20} /> Start over on this phone
            </h2>
            <p className="mt-2 text-[15px] text-ink-soft">
              Erases this phone's passport: name, group, answers, photo and stamps. Anything already sent to sponsors stays with them.
            </p>
            {confirming ? (
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn flex-1 bg-red text-ivory" onClick={() => void reset()}>
                  Erase passport
                </button>
                <button type="button" className="btn btn-ghost flex-1" onClick={() => setConfirming(false)}>
                  Keep it
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-ghost mt-3 w-full text-red" onClick={() => setConfirming(true)}>
                Start over
              </button>
            )}
          </section>
        )}
        <p className="pt-2 text-center text-[13px] text-ink-soft">
          {EVENT.school} · {EVENT.club} · Est. 2024
        </p>
      </div>
    </Page>
  );
}

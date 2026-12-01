import { Download, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { CertificateCard, useCertificate } from './Certificate';

/**
 * Shown once, the moment a student completes all nine challenges:
 * confetti, the certificate, a download button, and a close button.
 */

const COLORS = ['#c6a667', '#e2c88f', '#a82d35', '#245b47', '#1f4e8c', '#f7f2e8'];

function Confetti() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      el.width = window.innerWidth * dpr;
      el.height = window.innerHeight * dpr;
    };
    resize();
    window.addEventListener('resize', resize);

    const W = () => el.width;
    const H = () => el.height;
    // Two bursts from the lower corners, plus a gentle fall from the top.
    const pieces = Array.from({ length: 170 }, (_, i) => {
      const fromLeft = i % 3 === 0;
      const fromRight = i % 3 === 1;
      const burst = fromLeft || fromRight;
      return {
        x: burst ? (fromLeft ? 0 : W()) : Math.random() * W(),
        y: burst ? H() * 0.85 : -Math.random() * H() * 0.5,
        vx: burst ? (fromLeft ? 1 : -1) * (4 + Math.random() * 7) * dpr : (Math.random() - 0.5) * 1.5 * dpr,
        vy: burst ? -(11 + Math.random() * 9) * dpr : (1 + Math.random() * 2) * dpr,
        w: (6 + Math.random() * 6) * dpr,
        h: (3 + Math.random() * 4) * dpr,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: COLORS[i % COLORS.length],
      };
    });

    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const elapsed = t - start;
      ctx.clearRect(0, 0, W(), H());
      ctx.globalAlpha = elapsed > 3800 ? Math.max(0, 1 - (elapsed - 3800) / 900) : 1;
      for (const p of pieces) {
        p.vy += 0.28 * dpr;
        p.vx *= 0.99;
        p.vy = Math.min(p.vy, 6 * dpr);
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)) + 1);
        ctx.restore();
      }
      if (elapsed < 4700) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, W(), H());
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvas} className="pointer-events-none fixed inset-0 z-[70] h-full w-full" aria-hidden="true" />;
}

export function Celebration({ onClose }: { onClose: () => void }) {
  const cert = useCertificate();
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const downloadBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    downloadBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      // Keep keyboard focus inside the dialog.
      if (e.key === 'Tab') {
        const items = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? []);
        const i = items.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        items[(i + (e.shiftKey ? items.length - 1 : 1)) % items.length]?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div ref={dialog} className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="celebration-title">
      <div className="celebrate-backdrop absolute inset-0 bg-navy-deep/85 backdrop-blur-[2px]" onClick={onClose} />
      <div className="absolute inset-0 overflow-y-auto px-4 pt-[max(env(safe-area-inset-top),16px)]">
        <div className="celebrate-panel relative mx-auto max-w-[520px]">
          <div className="flex items-start justify-between gap-3 pt-2 pb-4">
            <div>
              <p id="celebration-title" className="font-display text-[26px] leading-tight font-bold tracking-[0.05em] text-gold-bright">
                Passport complete!
              </p>
              <p className="mt-1 text-[15.5px] text-ivory/85">All nine challenges done, {cert.holder}. Here is your certificate.</p>
            </div>
            <button
              ref={closeBtn}
              type="button"
              onClick={onClose}
              aria-label="Close and go back to my passport"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/40 bg-navy text-ivory transition-transform active:scale-95"
            >
              <X size={22} />
            </button>
          </div>

          <CertificateCard holder={cert.holder} group={cert.group} date={cert.date} official={cert.official} />

          {/* Actions stay pinned to the bottom of the screen so Download is always in reach. */}
          <div className="sticky bottom-0 -mx-4 mt-3 bg-gradient-to-t from-navy-deep from-60% to-transparent px-4 pt-8 pb-[max(env(safe-area-inset-bottom),12px)]">
            <button ref={downloadBtn} type="button" className="btn btn-gold w-full" onClick={() => void cert.download()} disabled={cert.busy}>
              <Download size={19} /> {cert.busy ? 'Preparing image…' : 'Download certificate'}
            </button>
            {cert.error && <p className="mt-2 text-[14.5px] font-medium text-[#ffb4b4]">{cert.error}</p>}
            <button type="button" onClick={onClose} className="mt-1 min-h-[48px] w-full text-[15.5px] font-semibold text-ivory/85 underline-offset-4 hover:underline">
              Back to my passport
            </button>
          </div>
        </div>
      </div>
      <Confetti />
    </div>
  );
}

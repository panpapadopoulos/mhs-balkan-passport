import { asset } from '../lib/asset';
import { useEffect, useRef, useState } from 'react';


/**
 * The passport cover. Tapping "Open your passport" swings it open on its
 * left hinge to reveal the first page underneath. Shown once per session.
 */
export function Cover({ onOpened }: { onOpened: () => void }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    btn.current?.focus({ preventScroll: true });
  }, []);

  const handleOpen = () => {
    if (open) return;
    setOpen(true);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(onOpened, reduce ? 260 : 1000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" style={{ perspective: '1800px' }}>
      <div className="cover-shade pointer-events-none absolute inset-0 bg-navy-deep" style={{ opacity: open ? 0 : 0.6 }} />
      <section
        className="cover-hinge leather absolute inset-0 flex flex-col items-center overflow-y-auto px-6 pt-[max(env(safe-area-inset-top),28px)] pb-[max(env(safe-area-inset-bottom),28px)] text-center"
        data-open={open}
        aria-label="Passport cover"
      >
        {/* foil border, inset like a stamped cover edge */}
        <div className="pointer-events-none absolute inset-3 rounded-[18px] border border-gold/45" />
        <div className="pointer-events-none absolute inset-[18px] rounded-[14px] border border-gold/20" />
        {/* spine shading on the hinge side */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-black/35 to-transparent" />

        <div className="relative mx-auto flex w-full max-w-[420px] flex-1 flex-col items-center justify-between gap-6 py-4">
          <header className="pt-4">
            <h1 className="foil font-display text-[44px] leading-[1.02] font-bold tracking-[0.08em] sm:text-[54px]">
              BALKAN
              <br />
              PASSPORT
            </h1>
            <p className="mt-4 font-display text-[15px] font-semibold tracking-[0.28em] text-gold-bright">
              CHICAGO CHRISTMAS EDITION
            </p>
          </header>

          <div className="relative aspect-square w-[min(70vw,290px)] rounded-full p-[7px] shadow-[0_18px_40px_-14px_rgb(0_0_0/0.75)] [background:linear-gradient(135deg,#f3e2b5,#a8884a_45%,#e2c88f_70%,#9c7d40)]">
            <img
              src={asset('brand/crest.png')}
              alt="Munster High School Balkan Culture Club logo, est. 2024"
              width={290}
              height={290}
              className="h-full w-full rounded-full"
            />
          </div>

          <div className="space-y-3">
            <p className="font-display text-[18px] font-semibold tracking-[0.18em] text-gold-bright">DECEMBER 9, 2026</p>
            <p className="text-[13px] font-semibold tracking-[0.22em] text-ivory/80">MUNSTER BALKAN CULTURE CLUB</p>
          </div>

          <button ref={btn} type="button" onClick={handleOpen} className="btn btn-gold mt-2 w-full max-w-[320px] font-display text-[16px] tracking-[0.14em]">
            OPEN YOUR PASSPORT
          </button>
        </div>
      </section>
    </div>
  );
}

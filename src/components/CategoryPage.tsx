import { ArrowLeft, ArrowRight, Clock, Lock, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SCHEDULE_LOCK } from '../config';
import { CATEGORIES, challengesIn, type Category } from '../data/challenges';
import { mapsUrl } from '../data/schedule';
import { asset } from '../lib/asset';
import { categoryComplete } from '../lib/progress';
import { href } from '../lib/router';
import { categoryOpen } from '../lib/time';
import { usePassport } from '../state/store';
import { ChallengeCard } from './ChallengeCard';
import { Page, useToast } from './Shell';
import { Stamp, StampSlot } from './Stamps';

const ACCENT: Record<string, string> = {
  greek: 'text-greek',
  serbian: 'text-red',
  christmas: 'text-green',
  culture: 'text-gold-ink',
};

export function CategoryPage({ category }: { category: Category }) {
  const { state, dispatch } = usePassport();
  const toast = useToast();
  const complete = categoryComplete(state, category.id);
  const seen = state.stampsSeen.includes(category.id);
  const [animating, setAnimating] = useState(false);
  const [photoMissing, setPhotoMissing] = useState(false);
  const locked = SCHEDULE_LOCK && !categoryOpen(category);
  const idx = CATEGORIES.findIndex((c) => c.id === category.id);
  const prev = CATEGORIES[idx - 1];
  const next = CATEGORIES[idx + 1];

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [category.id]);

  // First time a page is completed: press the stamp onto it.
  useEffect(() => {
    if (complete && !seen) {
      setAnimating(true);
      dispatch({ type: 'stampSeen', category: category.id });
      toast({ tone: 'success', title: `${category.stampLabel} stamp earned`, body: 'Your passport has a new stamp.' });
      document.getElementById('stamp-area')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [complete, seen, category, dispatch, toast]);

  return (
    <Page>
      <article className={animating ? 'thud' : ''}>
        <a href={href({ name: 'passport' })} className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-ink-soft">
          <ArrowLeft size={18} /> Passport
        </a>

        <header className="relative overflow-hidden rounded-2xl border border-gold/50 bg-[#fbf7ee] px-5 pt-5 pb-4">
          {category.photo && !photoMissing && (
            <img
              src={asset(category.photo)}
              alt={`The ${category.place} building in Chicago`}
              className="-mx-5 -mt-5 mb-4 block aspect-[16/9] w-[calc(100%+2.5rem)] max-w-none object-cover"
              onError={() => setPhotoMissing(true)}
            />
          )}
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <h1 className={`font-display text-[27px] leading-[1.08] font-bold tracking-[0.04em] ${ACCENT[category.id]}`}>{category.name}</h1>
              <p className="mt-2.5 flex items-center gap-1.5 text-[14.5px] text-ink-soft">
                <Clock size={15} className="shrink-0" /> {category.window}
              </p>
              <p className="mt-1 flex items-start gap-1.5 text-[14.5px] text-ink-soft">
                <MapPin size={15} className="mt-[3px] shrink-0" />
                <span>
                  {category.place}
                  {category.location && (
                    <>
                      <br />
                      {category.location.address}
                      <br />
                      <a href={mapsUrl(category.location)} target="_blank" rel="noopener noreferrer" className="font-semibold text-navy underline">
                        Open in Maps
                      </a>
                    </>
                  )}
                </span>
              </p>
            </div>
            <div id="stamp-area" className="-mt-1 -mr-1 shrink-0" aria-live="polite">
              {complete ? <Stamp category={category.id} size={104} animate={animating} /> : <StampSlot label="Stamp lands here" size={96} />}
            </div>
          </div>
          <p className="mt-4 border-t border-dashed border-paper-line pt-3 text-[15.5px] leading-snug">{category.intro}</p>
        </header>

        {locked ? (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-paper-line bg-ivory-deep/70 p-4">
            <Lock size={20} className="mt-0.5 shrink-0" />
            <p>
              This page opens at <strong>{category.window.split('–')[0]}</strong> Chicago time. Your sponsors turned on the schedule lock.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {challengesIn(category.id).map((c) => (
              <ChallengeCard key={c.number} challenge={c} onCompleted={() => undefined} />
            ))}
          </div>
        )}

        <nav className="mt-8 grid grid-cols-2 gap-3" aria-label="Passport pages">
          {prev ? (
            <a href={href({ name: 'page', category: prev.id })} className="btn btn-ghost justify-start px-4 text-[15px]">
              <ArrowLeft size={18} /> <span className="truncate">{prev.short}</span>
            </a>
          ) : (
            <span />
          )}
          {next ? (
            <a href={href({ name: 'page', category: next.id })} className="btn btn-ghost justify-end px-4 text-[15px]">
              <span className="truncate">{next.short}</span> <ArrowRight size={18} />
            </a>
          ) : (
            <a href={href({ name: 'passport' })} className="btn btn-ghost justify-end px-4 text-[15px]">
              Passport <ArrowRight size={18} />
            </a>
          )}
        </nav>
      </article>
    </Page>
  );
}

import { Bus, DoorOpen, Footprints, Landmark, MapPin, School, ShieldCheck, ShoppingBag, Snowflake, Utensils } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MENU } from '../data/menu';
import { EVENT, SCHEDULE, mapsUrl, type ScheduleItem } from '../data/schedule';
import { chicagoNow, scheduleMinutes } from '../lib/time';
import { Page } from './Shell';

const ICON: Record<ScheduleItem['kind'], typeof Landmark> = {
  meet: DoorOpen,
  visit: Landmark,
  walk: Footprints,
  hunt: Snowflake,
  regroup: ShoppingBag,
  bus: Bus,
  lunch: Utensils,
  depart: School,
};

function useNowIndex(): number {
  const [idx, setIdx] = useState(-1);
  useEffect(() => {
    const calc = () => {
      const { date, minutes } = chicagoNow();
      if (date !== EVENT.isoDate) return setIdx(-1);
      let current = -1;
      SCHEDULE.forEach((s, i) => {
        if (minutes >= scheduleMinutes(s.start)) current = i;
      });
      setIdx(current);
    };
    calc();
    const id = setInterval(calc, 30_000);
    return () => clearInterval(id);
  }, []);
  return idx;
}

/** "10:00–10:30 AM", "11:45 AM", "12:00–1:15 PM" */
function timeLabel(s: ScheduleItem): string {
  if (!s.end) return s.start;
  return `${s.start}–${s.end}`;
}

export function Itinerary() {
  const now = useNowIndex();
  return (
    <Page>
      <div className="rise">
        <h1 className="font-display text-[27px] font-bold tracking-[0.05em]">Itinerary</h1>
        <p className="mt-1 text-ink-soft">{EVENT.dateLong} · Chicago time</p>

        <ol className="relative mt-6">
          {SCHEDULE.map((s, i) => {
            const Icon = ICON[s.kind];
            const isNow = i === now;
            const past = now > i;
            return (
              <li key={s.start} className="relative flex gap-4 pb-6 last:pb-0">
                {i < SCHEDULE.length - 1 && <span className="absolute top-12 bottom-0 left-[23px] w-px bg-gold/60" aria-hidden="true" />}
                <span
                  className={`relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 ${
                    isNow ? 'border-red bg-red text-ivory' : past ? 'border-paper-line bg-ivory-deep text-ink-soft' : 'border-gold bg-[#fbf7ee] text-navy'
                  }`}
                >
                  <Icon size={21} />
                </span>
                <div className={`min-w-0 flex-1 pt-1 ${past ? 'opacity-70' : ''}`}>
                  <p className="nums font-mono text-[14px] tracking-[0.04em] text-gold-ink">{timeLabel(s)}</p>
                  <p className="text-[18px] leading-tight font-semibold">
                    {s.title}
                    {isNow && <span className="ml-2 rounded-full bg-red px-2 py-0.5 align-middle text-[12px] font-bold tracking-wide text-ivory">NOW</span>}
                  </p>
                  <p className="mt-0.5 text-[15px] text-ink-soft">{s.detail}</p>
                  {s.place && (
                    <a
                      href={mapsUrl(s.place)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 flex min-h-[44px] items-start gap-2 rounded-xl border border-paper-line bg-[#fbf7ee] px-3 py-2 text-[14.5px] leading-snug transition-colors hover:border-gold"
                    >
                      <MapPin size={17} className="mt-0.5 shrink-0 text-red" />
                      <span>
                        <span className="block font-semibold">{s.place.address}</span>
                        <span className="text-[13.5px] text-ink-soft underline underline-offset-2">Open in Maps</span>
                      </span>
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <section id="menu" className="mt-8 overflow-hidden rounded-2xl border border-gold/60 bg-[#fbf7ee]" aria-labelledby="menu-title">
          <div className="bg-navy px-4 py-3">
            <h2 id="menu-title" className="flex items-center gap-2 font-display text-[18px] font-bold tracking-[0.06em] text-gold-bright">
              <Utensils size={19} /> Lunch menu
            </h2>
            <p className="text-[14px] text-ivory/80">{MENU.restaurant}, Greektown</p>
          </div>
          <div className="p-4">
            {!MENU.final && (
              <p className="mb-4 rounded-lg bg-gold/20 px-3 py-2 text-[14.5px] font-semibold text-gold-ink" role="note">
                {MENU.note}
              </p>
            )}
            <dl className="space-y-3.5">
              {MENU.courses.map((c) => (
                <div key={c.course}>
                  <dt className="font-display text-[14px] font-bold tracking-[0.12em] text-ink-soft uppercase">{c.course}</dt>
                  {c.items.map((item) => (
                    <dd key={item} className="mt-0.5 text-[16px]">
                      {item}
                    </dd>
                  ))}
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-paper-line bg-[#fbf7ee] p-4" aria-labelledby="rules-title">
          <h2 id="rules-title" className="flex items-center gap-2 font-display text-[18px] font-bold tracking-[0.05em]">
            <ShieldCheck size={20} className="text-green" /> Before you go
          </h2>
          <ul className="mt-3 space-y-2.5 text-[15.5px] leading-snug">
            <li>Be at Door J at Munster High School by 8:45. The buses leave at 9:00.</li>
            <li>Stay with your assigned group and chaperone the whole time.</li>
            <li>The scavenger hunt stays right around the consulates. No wandering off.</li>
            <li>At 11:30, everyone meets at Aritzia on Michigan Avenue near Ohio St, level with the Serbian Consulate.</li>
            <li>Photograph your group and decorations only: no consulate buildings, security areas, or strangers.</li>
            <li>Inside the consulates, phones away unless staff say otherwise. Write your answers after.</li>
            <li>Watch for traffic and ice. Answers can wait; crossings cannot.</li>
          </ul>
        </section>
      </div>
    </Page>
  );
}

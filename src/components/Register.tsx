import { CalendarClock, ShieldCheck, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { asset } from '../lib/asset';
import { cleanFirstName, validateFirstName, validateTeamName } from '../lib/validation';
import { usePassport } from '../state/store';
import { EVENT } from '../data/schedule';

export function Register() {
  const { dispatch, backend } = usePassport();
  const [student, setStudent] = useState('');
  const [group, setGroup] = useState('');
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState<{ student?: string; group?: string }>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = { student: validateFirstName(student) ?? undefined, group: validateTeamName(group) ?? undefined };
    setErrors(next);
    if (next.student) return document.getElementById('student-name')?.focus();
    if (next.group) return document.getElementById('group-name')?.focus();
    dispatch({
      type: 'register',
      team: {
        name: group.trim().replace(/\s+/g, ' '),
        code: code.trim().toUpperCase(),
        student: cleanFirstName(student),
        registeredAt: new Date().toISOString(),
      },
    });
  };

  return (
    <main className="paper on-paper min-h-dvh px-5 pt-[max(env(safe-area-inset-top),24px)] pb-10">
      <form onSubmit={submit} className="rise mx-auto max-w-[520px]" noValidate>
        <header className="pt-4 pb-6 text-center">
          <img src={asset('brand/crest.png')} alt="Munster Balkan Culture Club logo" width={96} height={96} className="mx-auto mb-4 h-[96px] w-[96px]" />
          <h1 className="font-display text-[28px] leading-tight font-bold tracking-[0.06em] text-navy">Issue your passport</h1>
          <p className="mx-auto mt-2 max-w-[34ch] text-ink-soft">Every student gets their own passport on their own phone.</p>
          <a href="#/itinerary" className="btn btn-ghost mt-4 min-h-[46px] px-5 text-[15px]">
            <CalendarClock size={18} /> See the schedule first
          </a>
        </header>

        <div className="rule-gold mb-6" />

        <div className="space-y-5">
          <div>
            <label htmlFor="student-name" className="mb-1.5 block font-semibold">
              Your first name
            </label>
            <input
              id="student-name"
              className="field"
              value={student}
              onChange={(e) => {
                setStudent(e.target.value.slice(0, 30));
                setErrors((x) => ({ ...x, student: undefined }));
              }}
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="next"
              placeholder="e.g. Eleni"
              aria-invalid={Boolean(errors.student)}
              aria-describedby={errors.student ? 'student-error' : undefined}
            />
            {errors.student && (
              <p id="student-error" className="mt-1.5 text-[15px] font-medium text-red" role="alert">
                {errors.student}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-gold/50 bg-[#fbf7ee] p-4">
            <p className="flex items-center gap-2 font-semibold">
              <Users size={19} className="text-gold-ink" /> How groups work
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-[15px] leading-snug text-ink-soft">
              <li>Get together with the friends in your group.</li>
              <li>Agree on one group name, anything fun, like "Olive Branches".</li>
              <li>Everyone types that exact same name below.</li>
            </ol>
            <p className="mt-2 text-[14px] leading-snug text-ink-soft">
              Your answers stay on your own passport. Your group's score uses the best answer from anyone in the group.
            </p>
          </div>

          <div>
            <label htmlFor="group-name" className="mb-1.5 block font-semibold">
              Group name
            </label>
            <input
              id="group-name"
              className="field"
              value={group}
              onChange={(e) => {
                setGroup(e.target.value);
                setErrors((x) => ({ ...x, group: undefined }));
              }}
              maxLength={32}
              autoComplete="off"
              enterKeyHint="next"
              placeholder="The name your group agreed on"
              aria-invalid={Boolean(errors.group)}
              aria-describedby={errors.group ? 'group-error' : 'group-help'}
            />
            {errors.group ? (
              <p id="group-error" className="mt-1.5 text-[15px] font-medium text-red" role="alert">
                {errors.group}
              </p>
            ) : (
              <p id="group-help" className="mt-1.5 text-[14px] text-ink-soft">
                Capital letters don't matter, but spelling does.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="team-code" className="mb-1.5 block font-semibold">
              Group code <span className="font-normal text-ink-soft">{backend ? '(only if a sponsor gave you one)' : '(optional)'}</span>
            </label>
            <input
              id="team-code"
              className="field font-mono tracking-[0.2em] uppercase"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 12))}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="ABC123"
            />
          </div>

          <p className="flex gap-2.5 rounded-xl bg-ivory-deep/70 p-3.5 text-[14px] leading-snug text-ink-soft">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-green" />
            <span>
              First name only. No emails, no accounts, no location. Other students only ever see group names and sponsor-approved points.
            </span>
          </p>

          <button type="submit" className="btn btn-navy w-full font-display tracking-[0.12em]">
            ISSUE MY PASSPORT
          </button>
          <p className="text-center text-[13px] text-ink-soft">{EVENT.dateLong} · Chicago</p>
          <p className="text-center text-[14px]">
            <a href={asset('')} className="font-semibold text-navy underline">
              munsterbalkanclub.com
            </a>
          </p>
        </div>
      </form>
    </main>
  );
}

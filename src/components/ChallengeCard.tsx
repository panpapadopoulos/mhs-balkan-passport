import { Check, CloudUpload, HardDrive, LoaderCircle, RotateCcw, TriangleAlert, Undo2 } from 'lucide-react';
import { useState } from 'react';
import type { Challenge } from '../data/challenges';
import { hasUnsentChanges } from '../lib/progress';
import { usePassport } from '../state/store';
import { PhotoField } from './PhotoField';
import { useToast } from './Shell';

function SyncLine({ n }: { n: number }) {
  const { state, backend, send } = usePassport();
  const sync = state.sync[n];
  const review = state.review[n];

  if (!backend) {
    return (
      <p className="flex items-center gap-1.5 text-[14px] text-ink-soft">
        <HardDrive size={15} /> Saved on this phone. A sponsor checks it at regroup.
      </p>
    );
  }

  if (hasUnsentChanges(state, n) && sync?.status === 'submitted') {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="flex items-center gap-1.5 text-[14px] font-medium text-gold-ink">
          <TriangleAlert size={15} /> Edited since you sent it
        </p>
        <button type="button" className="btn btn-ghost min-h-[42px] px-4 text-[14px]" onClick={() => send(n)}>
          <CloudUpload size={16} /> Send update
        </button>
      </div>
    );
  }

  switch (sync?.status) {
    case 'queued':
      return (
        <p className="flex items-center gap-1.5 text-[14px] font-medium text-gold-ink">
          <CloudUpload size={15} /> Waiting to send{sync.error ? `: ${sync.error}` : ''}
        </p>
      );
    case 'sending':
      return (
        <p className="flex items-center gap-1.5 text-[14px] font-medium text-gold-ink">
          <LoaderCircle size={15} className="animate-spin" /> Sending to sponsors…
        </p>
      );
    case 'failed':
      return (
        <div className="space-y-2">
          <p className="flex items-start gap-1.5 text-[14px] font-medium text-red">
            <TriangleAlert size={15} className="mt-0.5 shrink-0" /> Not sent. {sync.error}
          </p>
          <button type="button" className="btn btn-ghost min-h-[42px] px-4 text-[14px]" onClick={() => send(n)}>
            <RotateCcw size={16} /> Try again
          </button>
        </div>
      );
    case 'submitted':
      return (
        <p className="flex items-center gap-1.5 text-[14px] font-medium text-green">
          <Check size={15} />
          {review?.awarded != null
            ? `Reviewed: ${review.awarded} of 10 points awarded`
            : review?.status === 'rereview'
              ? 'Update received, waiting for re-review'
              : 'Sent to sponsors, waiting for review'}
        </p>
      );
    default:
      return null;
  }
}

export function ChallengeCard({ challenge, onCompleted }: { challenge: Challenge; onCompleted: () => void }) {
  const { state, dispatch, complete, backend } = usePassport();
  const toast = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const n = challenge.number;
  const answers = state.answers[n] ?? {};
  const done = Boolean(state.completed[n]);
  const titleId = `ch-${n}-title`;

  const onMark = () => {
    const result = complete(n);
    if (result) {
      setErrors(result);
      const first = challenge.fields.find((f) => result[f.key]);
      if (first) document.getElementById(`ch-${n}-${first.key}`)?.focus();
      return;
    }
    setErrors({});
    toast({
      tone: 'success',
      title: `Challenge ${n} complete`,
      body: backend ? 'Saved, and sending to your sponsors.' : 'Saved on this phone.',
    });
    onCompleted();
  };

  return (
    <article
      aria-labelledby={titleId}
      className={`relative rounded-2xl border bg-[#fdfaf3] p-4 transition-[border-color,box-shadow] duration-300 sm:p-5 ${
        done ? 'border-green/45 shadow-[0_0_0_1px_rgb(36_91_71/0.15)]' : 'border-paper-line shadow-[0_10px_24px_-20px_rgb(8_22_41/0.6)]'
      }`}
    >
      <header className="flex items-start gap-3">
        <span
          className={`nums grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-[17px] font-bold ${
            done ? 'bg-green text-ivory' : 'bg-navy text-gold-bright'
          }`}
          aria-hidden="true"
        >
          {done ? (
            <svg viewBox="0 0 24 24" width="20" height="20" className="check-draw" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          ) : (
            n
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="text-[13px] font-semibold tracking-[0.12em] text-ink-soft uppercase">
            Challenge {n} · {challenge.title} · {challenge.points} pts
          </h3>
          <p className="mt-1 text-[18px] leading-snug font-semibold">{challenge.prompt}</p>
        </div>
      </header>

      {challenge.hint && <p className="mt-3 text-[14.5px] leading-snug text-ink-soft">{challenge.hint}</p>}

      <div className="mt-4 space-y-3.5">
        {challenge.kind === 'photo' && <PhotoField error={errors._form} />}
        {challenge.fields.map((f) => {
          const id = `ch-${n}-${f.key}`;
          const err = errors[f.key];
          const common = {
            id,
            value: answers[f.key] ?? '',
            onChange: (e: { target: { value: string } }) => {
              dispatch({ type: 'setAnswer', n, key: f.key, value: e.target.value.slice(0, 600) });
              if (err) setErrors((x) => ({ ...x, [f.key]: '' }));
            },
            className: 'field',
            'aria-invalid': Boolean(err),
            'aria-describedby': err ? `${id}-err` : undefined,
            placeholder: f.placeholder,
            autoComplete: 'off',
          };
          return (
            <div key={f.key}>
              <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">
                {f.label}
              </label>
              {f.multiline ? <textarea {...common} rows={3} className="field min-h-[96px] resize-y leading-snug" /> : <input {...common} enterKeyHint="done" />}
              {err && (
                <p id={`${id}-err`} className="mt-1 text-[14.5px] font-medium text-red">
                  {err}
                </p>
              )}
            </div>
          );
        })}
        {errors._form && challenge.kind !== 'photo' && <p className="text-[14.5px] font-medium text-red">{errors._form}</p>}
      </div>

      <footer className="mt-4 border-t border-dashed border-paper-line pt-4">
        {done ? (
          <div className="space-y-3">
            <SyncLine n={n} />
            <button
              type="button"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-[14px] font-medium text-ink-soft underline-offset-4 hover:underline"
              onClick={() => dispatch({ type: 'unmark', n })}
            >
              <Undo2 size={15} /> Not done yet? Unmark
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-navy w-full" onClick={onMark}>
            <Check size={19} /> Mark challenge {n} complete
          </button>
        )}
      </footer>
    </article>
  );
}

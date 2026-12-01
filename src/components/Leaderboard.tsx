import { CloudOff, EyeOff, RefreshCw, Trophy, Wrench } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { TOTAL_POINTS } from '../data/challenges';
import { ApiError, fetchLeaderboard, rankRows, type LeaderboardResult } from '../lib/api';
import { usePassport } from '../state/store';
import { Page } from './Shell';

const MEDAL = [
  { ring: 'border-gold bg-gradient-to-br from-[#f3e2b5] to-gold text-navy-deep', label: 'Gold' },
  { ring: 'border-silver bg-gradient-to-br from-[#eef1f4] to-[#b9c1cb] text-navy-deep', label: 'Silver' },
  { ring: 'border-bronze bg-gradient-to-br from-[#efc7a3] to-[#b97a4a] text-navy-deep', label: 'Bronze' },
];

function Notice({ icon: Icon, title, children }: { icon: typeof Wrench; title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 rounded-2xl border border-paper-line bg-[#fbf7ee] p-5">
      <Icon size={26} className="text-gold-ink" />
      <h2 className="mt-3 text-[19px] font-semibold">{title}</h2>
      <div className="mt-1.5 space-y-2 text-[15.5px] leading-snug text-ink-soft">{children}</div>
    </div>
  );
}

export function Leaderboard() {
  const { backend, state } = usePassport();
  const [data, setData] = useState<LeaderboardResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!backend) return;
    setLoading(true);
    setError(null);
    try {
      setData(await fetchLeaderboard());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load results.');
    } finally {
      setLoading(false);
    }
  }, [backend]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = data?.visible ? rankRows(data.teams) : [];
  const mine = state.team?.name.trim().toLowerCase();

  return (
    <Page>
      <div className="rise">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[27px] font-bold tracking-[0.05em]">Results</h1>
            <p className="mt-1 text-ink-soft">Groups ranked by sponsor-approved points.</p>
          </div>
          {backend && (
            <button type="button" className="btn btn-ghost min-h-[44px] px-4 text-[15px]" onClick={() => void load()} disabled={loading}>
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          )}
        </div>

        {!backend && (
          <Notice icon={Wrench} title="Shared results are not set up yet">
            <p>
              Each passport saves its answers on its own phone, so there is no shared scoreboard to show. Nothing here is made up.
            </p>
            <p>Sponsors will announce results at regroup. Once the scoring sheet is connected, the live table appears here.</p>
          </Notice>
        )}

        {backend && error && !data && (
          <Notice icon={CloudOff} title="Could not load results">
            <p>{error}</p>
          </Notice>
        )}

        {backend && data && !data.visible && (
          <Notice icon={EyeOff} title="Results are under wraps">
            <p>The sponsors are keeping the standings hidden until the final scoring at 11:20. Check back at regroup.</p>
          </Notice>
        )}

        {backend && data?.visible && rows.length === 0 && (
          <Notice icon={Trophy} title="No approved points yet">
            <p>As sponsors review answers, approved points will appear here.</p>
          </Notice>
        )}

        {rows.length > 0 && (
          <ol className="mt-6 space-y-2.5" aria-label="Group standings">
            {rows.map((r) => {
              const medal = r.rank <= 3 ? MEDAL[r.rank - 1] : null;
              const isMine = r.name.trim().toLowerCase() === mine;
              return (
                <li
                  key={r.name}
                  className={`flex items-center gap-3 rounded-2xl border p-3 pr-4 ${
                    r.rank === 1 ? 'border-gold bg-[#fbf3df]' : 'border-paper-line bg-[#fbf7ee]'
                  } ${isMine ? 'ring-2 ring-navy/70' : ''}`}
                >
                  <span
                    className={`nums grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 font-display text-[19px] font-bold ${
                      medal ? medal.ring : 'border-paper-line text-ink-soft'
                    }`}
                    aria-label={medal ? `${medal.label}, rank ${r.rank}` : `Rank ${r.rank}`}
                  >
                    {r.rank}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-semibold">
                      {r.name}
                      {isMine && <span className="ml-2 text-[13px] font-semibold text-ink-soft">(your group)</span>}
                    </span>
                    <span className="nums block text-[14px] text-ink-soft">{r.completed} of 9 missions submitted by the group</span>
                  </span>
                  <span className="nums text-right">
                    <span className="block font-display text-[24px] leading-none font-bold">{r.approvedPoints}</span>
                    <span className="text-[12.5px] text-ink-soft">of {TOTAL_POINTS}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        {data?.updatedAt && data.visible && (
          <p className="mt-3 text-[13px] text-ink-soft">
            Updated {new Date(data.updatedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            {error ? ` · last refresh failed: ${error}` : ''}
          </p>
        )}
      </div>
    </Page>
  );
}

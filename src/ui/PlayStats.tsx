import { useEffect, useState } from 'react';
import {
  localPlayFile,
  useLocalStatsError,
  usePlayStatsSync,
  watchPlayStats,
  activityRows,
  clearPlayStats,
  flushPlayStats,
  playStatsEnabled,
  playStatsFile,
  setPlayStatsEnabled,
  type Activity
} from '../game/playStats';

export const STATS_ACTIONS = 5;
const size = 4;
const syncText = {
  local: '',
  linked: 'GitHub is gekoppeld. Nieuwe tellingen worden automatisch privé bewaard.',
  pending: 'De nieuwste tellingen wachten op synchronisatie met GitHub.',
  synced: 'De tellingen zijn ook privé bewaard op GitHub.',
  paused: 'Synchronisatie met GitHub is gepauzeerd.',
  clearing: 'Het spel wacht tot het de kopie op GitHub kan wissen.',
  cleared: 'De huidige kopie op GitHub is gewist. Eerdere versies blijven in de geschiedenis staan.',
  blocked: 'GitHub is niet bijgewerkt. Controleer je verbinding, je aanmelding en of de opslag nog privé is.',
  unknown: 'De status van de GitHub-koppeling is onbekend.'
};

function save() {
  const url = URL.createObjectURL(new Blob([playStatsFile()], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Silly-Park-speeloverzicht.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function summary({ key, counts: c, retries }: Activity) {
  const ride = ['Achtbaan', 'Reuzenrad', 'Surfen'].includes(key) || key.startsWith('Slee ');
  const words = [];
  if (c.visit) words.push(c.visit + '× bezocht');
  if (c.seconds) words.push(Math.floor(c.seconds / 60) + ' min ' + (c.seconds % 60) + ' s');
  if (c.find) words.push(c.find + '× gevonden');
  if (c.start) words.push(c.start + '× gestart');
  if (c.attempt) words.push(c.attempt + ' ' + (c.attempt === 1 ? 'poging' : 'pogingen'));
  if (c.success || c.attempt) words.push((c.success ?? 0) + '× raak');
  if (c.start || c.finish) words.push((c.finish ?? 0) + (ride ? '× rit afgemaakt' : '× gehaald'));
  if (key.startsWith('Sprint · ') && c.finish) words.push((c.goal ?? 0) + '× goud');
  else if (c.goal) words.push(c.goal + '× alle doelen gehaald');
  if (c.crown) words.push(c.crown + '× kroon');
  if (c.finish && c.finishSeconds) words.push('gemiddeld ' + Math.round(c.finishSeconds / c.finish) + ' s');
  if (c.clean) words.push(c.clean + '× in één keer');
  if (c.short) words.push(c.short + '× binnen 15 s');
  if (c.replay) words.push(c.replay + '× opnieuw gespeeld');
  if (c.leave) words.push(c.leave + '× gestopt');
  if (c.retry) words.push(c.retry + '× opnieuw');
  if (c.help) words.push(c.help + '× extra hulp');
  const frequent = Math.max(...retries);
  if (frequent > 0) words.push('deel ' + (retries.indexOf(frequent) + 1) + ' (' + frequent + '×)');
  if (c.checkpoint) words.push(c.checkpoint + (key.startsWith('Parkfeest · ') ? ' stappen klaar' : '× vlag bereikt'));
  const best = c.star3 ? 3 : c.star2 ? 2 : c.star1 ? 1 : 0;
  if (best) words.push('beste ' + '★'.repeat(best));
  return words.join(' · ');
}

export function PlayStats({ row, focus }: { row: number; focus: number }) {
  // The park is paused while this menu is open.
  const localError = useLocalStatsError();
  const sync = usePlayStatsSync();
  const showSync = localPlayFile && sync !== 'local';
  const [page, setPage] = useState(0);
  const [confirm, ask] = useState(false);
  const [on, setOn] = useState(playStatsEnabled);
  const [rows, setRows] = useState(activityRows);
  useEffect(flushPlayStats, []);
  useEffect(watchPlayStats, []);
  useEffect(() => {
    ask(false);
  }, [focus]);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const hotspot = rows.find((r) => r.counts.retry);
  function click(i: number) {
    if (i === 4 && !confirm) {
      ask(true);
      return;
    }
    ask(false);
    if (i === 0) {
      setPlayStatsEnabled(!on);
      setOn(!on);
    }
    if (i === 1) setPage((page + pages - 1) % pages);
    if (i === 2) setPage((page + 1) % pages);
    if (i === 3) save();
    if (i === 4) {
      clearPlayStats();
      setRows([]);
      setPage(0);
    }
  }
  return (
    <section className="mt-3 rounded-2xl bg-slate-950/50 p-3 text-sm" data-testid="playstats" data-menu-row={row}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-base text-white">Speeloverzicht</h3>
        <span className="text-sm text-sky-100">
          {page + 1} / {pages}
        </span>
      </div>
      <p className="mt-1 text-slate-200">
        De speeltijd van alle spelers wordt opgeteld, zonder namen of opnames.
        {!showSync && ' De tellingen blijven op dit apparaat.'}
        {localPlayFile && ' Het lokale bestand heet Silly-Park/speeloverzicht.json.'}
      </p>
      {showSync && (
        <p role="status" className={sync === 'blocked' || sync === 'unknown' ? 'mt-1 text-amber-200' : 'mt-1 text-sky-100'}>
          {syncText[sync]}
        </p>
      )}
      {localError && (
        <p role="alert" className="mt-2 text-amber-200">
          {localError}
        </p>
      )}
      {!on && (
        <p role="status" className="mt-2 text-amber-200">
          Tellen staat uit. Eerdere gegevens blijven staan totdat je ze wist.
        </p>
      )}
      {hotspot && (
        <p className="mt-2 font-semibold text-amber-200">
          Meeste herkansingen bij {hotspot.key} ({hotspot.counts.retry}×)
        </p>
      )}
      {rows.length ? (
        <ul className="my-2 divide-y divide-slate-600">
          {rows.slice(page * size, (page + 1) * size).map((r) => (
            <li key={r.key} className="flex flex-wrap justify-between gap-x-3 py-1.5">
              <strong>{r.key}</strong>
              <span className="text-sky-100 tabular-nums">{summary(r)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-3 text-sky-100">Nog geen activiteiten geteld.</p>
      )}
      {confirm && localPlayFile && (
        <p role="alert" className="mb-2 text-amber-200">
          Je wist ook het lokale bestand.
          {showSync && ' Bij een koppeling wordt de huidige kopie op GitHub ook gewist. Eerdere versies blijven in de geschiedenis staan.'}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {[on ? 'Tellen aan' : 'Tellen uit', '‹ Vorige', 'Volgende ›', 'Bewaar JSON', confirm ? 'Echt wissen?' : 'Wis overzicht'].map(
          (label, i) => (
            <button
              key={i}
              type="button"
              onClick={() => click(i)}
              data-stat-action={i}
              data-testid={'playstats-' + ['toggle', 'prev', 'next', 'save', 'clear'][i]}
              aria-pressed={i === 0 ? on : undefined}
              className={
                'rounded-full px-3 py-1.5 font-bold ' +
                (focus === i ? 'ring-4 ring-yellow-300 ' : '') +
                (i === 0 && on ? 'bg-teal-300 text-slate-950' : i === 4 && confirm ? 'bg-rose-600' : 'bg-white/15')
              }
            >
              {label}
            </button>
          )
        )}
      </div>
    </section>
  );
}

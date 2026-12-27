import {
  faces,
  actionLabels,
  actionSlots,
  calibrated,
  learnButtons,
  type LearnStyle,
  labels,
  layout,
  preference,
  styles,
  changeLabels,
  type Style
} from './padLabels';
import { useEffect, useRef, useState } from 'react';
import { discardPendingPresses, padSnapshots, type ActionName, type PadSnapshot } from '../game/input';
import { useGame } from '../game/store';
import { ACTION_UI } from './actions';
import { CameraIcon } from './Icons';

// Two identical pads can report a generic Xbox name via USB adapters.
// Learn the four physical face buttons once for that model and driver.
const sequences = {
  switch: ['A rechts', 'B onder', 'X boven', 'Y links'],
  stadia: ['A onder', 'B rechts', 'X links', 'Y boven']
};
const names: Record<Style, string> = { auto: 'Automatisch', switch: 'HORI / Switch', xbox: 'Xbox', stadia: 'Stadia', position: 'Posities' };
type Lesson = { style: LearnStyle; index: number; id: string; standard: boolean; values: number[]; release: boolean; error: boolean };
const EXIT_HOLD_MS = 1500;

/** Standard button -> what it does in the game. */
const MEANING: Record<number, { action?: ActionName; label: string }> = {
  0: { action: 'jump', label: 'bottom' },
  1: { action: 'bonk', label: 'right' },
  2: { action: 'lick', label: 'left' },
  3: { action: 'noise', label: 'top' },
  4: { label: 'LB' },
  5: { action: 'flop', label: 'RB' },
  6: { label: 'LT' },
  7: { action: 'poop', label: 'RT' },
  8: { action: 'species', label: 'Select' },
  9: { action: 'hat', label: 'Start' },
  10: { label: 'L stick' },
  11: { label: 'R stick' },
  16: { label: 'Home' },
  17: { label: 'Capture' }
};

function Btn({
  pad,
  i,
  x,
  y,
  w = 26,
  h = 26,
  target,
  teaching,
  round = true
}: {
  pad: PadSnapshot;
  i: number;
  x: number;
  y: number;
  w?: number;
  h?: number;
  target?: number;
  teaching?: LearnStyle;
  round?: boolean;
}) {
  // Draw the requested profile before applying any new mapping.
  // An adapter's current Xbox interpretation is exactly what is being fixed.
  const lesson = target !== undefined;
  const lit = lesson ? i === target : !!pad.buttons[i];
  const letter = (teaching ? faces[teaching] : labels(pad.id))[i];
  const m = MEANING[i < 2 ? (teaching ? (teaching === 'switch' ? 1 - i : i) : actionSlots(pad.id)[i]) : i];
  const ui = m?.action ? ACTION_UI[m.action] : undefined;
  const switchPad = (teaching ?? layout(pad.id)) === 'switch';
  const name = i < 4 ? letter : (switchPad && ['L', 'R', 'ZL', 'ZR'][i - 4]) || m?.label || i;
  const hint = i === 4 ? 'Maatje wacht of komt mee' : i === 6 ? 'Tik voor de kaart, houd vast om naar een vriendje te gaan' : ui?.label;
  return (
    <div
      data-button={i}
      data-lit={lit}
      title={hint ? `${name}: ${hint}` : String(name)}
      className={`absolute flex items-center justify-center border-2 text-[13px] text-white transition-transform ${round ? 'rounded-full' : 'rounded-md'} ${lit ? 'scale-125 border-amber-300 shadow-lg shadow-amber-300/60' : 'border-white/40 opacity-60'}`}
      style={{ left: x, top: y, width: w, height: h, background: ui?.color ?? '#64748b' }}
    >
      {i < 4 && (
        <b
          data-letter={letter}
          style={{
            position: 'absolute',
            right: -6,
            bottom: -5,
            fontSize: 12,
            lineHeight: '16px',
            width: 16,
            borderRadius: 10,
            textAlign: 'center',
            background: '#10213b'
          }}
        >
          {letter}
        </b>
      )}
      {i === 17 ? <CameraIcon size={14} /> : ui ? <span className="scale-[0.55]">{ui.icon}</span>
        : i === 4 || i === 6 ? <span className="text-[10px]">{name} {i === 4 ? '🐾' : '🗺️'}</span> : null}
    </div>
  );
}

function PadPicture({ pad, lesson }: { pad: PadSnapshot; lesson: Lesson | null }) {
  const turn = lesson && lesson.values.length - Number(lesson.release && !lesson.error && lesson.values.length > 0);
  const target = turn === null ? undefined : lesson?.style === 'stadia' ? turn : [1, 0, 3, 2][turn];
  const [sx, sy] = pad.stick;
  const [dx, dz] = pad.dpad;
  return (
    <div className="relative mx-auto h-[150px] w-[300px] rounded-[48px] bg-slate-600/80">
      {/* shoulders */}
      <Btn pad={pad} i={6} x={30} y={-22} w={48} h={18} round={false} />
      <Btn pad={pad} i={4} x={84} y={-10} w={40} h={14} round={false} />
      <Btn pad={pad} i={5} x={176} y={-10} w={40} h={14} round={false} />
      <Btn pad={pad} i={7} x={222} y={-22} w={48} h={18} round={false} />
      {/* left stick */}
      <div className="absolute left-[34px] top-[22px] h-[54px] w-[54px] rounded-full border-2 border-white/40 bg-slate-800" data-stick>
        <div className="absolute h-4 w-4 rounded-full bg-white" style={{ left: 19 + sx * 17, top: 19 + sy * 17 }} />
      </div>
      {/* d-pad */}
      {(
        [
          [0, -1, 12],
          [0, 1, 13],
          [-1, 0, 14],
          [1, 0, 15]
        ] as const
      ).map(([x, z, i]) => {
        const lit = (x !== 0 && Math.sign(dx) === x) || (z !== 0 && Math.sign(dz) === z);
        return (
          <div
            key={i}
            data-button={i}
            data-lit={lit}
            className={`absolute h-5 w-5 rounded-sm border-2 ${lit ? 'scale-125 border-amber-300 bg-amber-400' : 'border-white/40 bg-slate-800'}`}
            style={{ left: 84 + x * 20, top: 96 + z * 20 }}
          />
        );
      })}
      {/* middle */}
      <Btn pad={pad} i={8} x={118} y={40} w={22} h={14} />
      <Btn pad={pad} i={9} x={160} y={40} w={22} h={14} />
      <Btn pad={pad} i={17} x={118} y={66} w={22} h={18} round={false} />
      <Btn pad={pad} i={16} x={160} y={66} w={22} h={18} />
      {/* face buttons, by position */}
      <Btn pad={pad} target={target} teaching={lesson?.style} i={3} x={222} y={16} />
      <Btn pad={pad} target={target} teaching={lesson?.style} i={2} x={194} y={44} />
      <Btn pad={pad} target={target} teaching={lesson?.style} i={1} x={250} y={44} />
      <Btn pad={pad} target={target} teaching={lesson?.style} i={0} x={222} y={72} />
    </div>
  );
}

export function ControllerTester({ onDone }: { onDone: () => void }) {
  const [, setTick] = useState(0);
  const players = useGame((s) => s.players);
  const learning = useRef<Lesson | null>(null);
  const exitSince = useRef(new Map<number, number>());
  const [exitProgress, setExitProgress] = useState(0);
  // leaving: the buttons pressed while testing must not also do something in the menu
  const done = useRef(onDone);
  done.current = () => {
    learning.current = null;
    discardPendingPresses();
    onDone();
  };

  useEffect(() => {
    let raf = 0;
    const loop = (now: number) => {
      let most = 0;
      const pads = padSnapshots();
      const lesson = learning.current;
      if (lesson) {
        exitSince.current.clear();
        const pad = pads.find((p) => p.index === lesson.index && p.id === lesson.id && p.standard === lesson.standard);
        if (!pad) learning.current = null;
        else {
          const down = pad.raw.slice(0, lesson.style === 'stadia' && !pad.standard ? 5 : 4).flatMap((pressed, i) => (pressed ? [i] : []));
          if (!down.length) {
            lesson.release = false;
            if (lesson.values.length === 4) {
              learnButtons(pad.id, pad.standard, lesson.values, lesson.style);
              discardPendingPresses();
              learning.current = null;
            }
          } else if (!lesson.release) {
            lesson.release = true;
            lesson.error = down.length !== 1 || lesson.values.includes(down[0]);
            if (!lesson.error) lesson.values.push(down[0]);
          }
        }
      } else
        for (const pad of pads) {
          if (pad.buttons[actionSlots(pad.id)[1]]) {
            const since = exitSince.current.get(pad.index) ?? now;
            exitSince.current.set(pad.index, since);
            most = Math.max(most, (now - since) / EXIT_HOLD_MS);
          } else exitSince.current.delete(pad.index);
        }
      setExitProgress(Math.min(1, most));
      if (most >= 1) {
        done.current();
        return;
      }
      setTick((n) => n + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        done.current();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
    };
  }, []);

  const pads = padSnapshots();
  return (
    <div data-testid="controller-tester">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-sm font-bold">Controllers ({pads.length})</span>
        <button onClick={() => done.current()} className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold active:scale-90">
          Klaar
        </button>
      </div>
      {pads.length === 0 && <p className="text-sm text-white/70">Sluit een controller aan en druk op een knop.</p>}
      <div className={pads.length === 1 ? 'mx-auto max-w-sm' : 'grid gap-4 sm:grid-cols-2'}>
        {pads.map((pad) => {
          const player = players.find((p) => p.source === `pad${pad.index}`);
          const lesson = learning.current?.index === pad.index ? learning.current : null;
          const keys = actionLabels(pad.id);
          const style = lesson?.style ?? layout(pad.id);
          const isSwitch = style === 'switch';
          return (
            <div key={pad.index} className="min-w-0 rounded-2xl bg-white/10 p-3 pt-8" data-pad={pad.index}>
              <PadPicture pad={pad} lesson={lesson} />
              <p className="mt-3 flex items-center gap-2 text-xs font-bold">
                <span
                  className="inline-block h-3 w-3 rounded-full"
                  style={{ background: player?.color ?? 'transparent', border: '2px solid white' }}
                />
                Controller {pad.index + 1} · {names[style]}
              </p>
              <p className="truncate text-[11px] text-white/60" title={pad.id}>
                {pad.standard ? 'Browser' : 'USB'} · {pad.id}
              </p>
              {lesson ? (
                <div className="mt-2 rounded-xl bg-sky-950 p-3" data-calibrate={lesson.values.length} role="status">
                  <div className="text-sm">{names[lesson.style]} · {Math.min(4, lesson.values.length + 1)} van 4</div>
                  <b className="text-lg text-amber-200">
                    {lesson.release ? 'Laat de knop los' : 'Druk op ' + sequences[lesson.style][lesson.values.length]}
                  </b>
                  {lesson.error && <p className="text-xs">Probeer de aangegeven knop nog eens.</p>}
                  <button
                    className="mt-2 block text-sm underline"
                    onClick={() => {
                      learning.current = null;
                      discardPendingPresses();
                    }}
                  >
                    Annuleren
                  </button>
                </div>
              ) : (
                <>
                  <label className="my-1 block text-sm">
                    Indeling{' '}
                    <select
                      disabled={!!learning.current}
                      aria-label={'Indeling ' + (pad.index + 1)}
                      className="rounded bg-slate-950 p-1"
                      value={preference(pad.id)}
                      onChange={(e) => {
                        changeLabels(pad.id, e.target.value as Style);
                        discardPendingPresses();
                        exitSince.current.clear();
                      }}
                    >
                      {styles.map((s) => (
                        <option key={s} value={s}>
                          {names[s]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="text-xs" data-layout={layout(pad.id)}>
                    <b>
                      {keys[0]} {isSwitch ? 'rechts' : 'onder'} · kiezen en springen
                    </b>
                    <p>
                      {keys[1]} terug · {keys[2]} boek · {keys[3]} geluid
                    </p>
                    <p>{isSwitch ? 'L' : 'LB'} maatje laten wachten of roepen</p>
                    <p>{isSwitch ? 'ZL' : 'LT'} kaart · vasthouden om naar een vriendje te gaan</p>
                  </div>
                  <button
                    type="button"
                    disabled={!!learning.current}
                    className="my-2 rounded-full bg-teal-700 px-3 py-1 text-sm font-bold disabled:opacity-40"
                    onClick={() => {
                      learning.current = {
                        style: style === 'stadia' ? 'stadia' : 'switch',
                        id: pad.id,
                        index: pad.index,
                        standard: pad.standard,
                        values: [],
                        release: true,
                        error: false
                      };
                    }}
                  >
                    {style === 'stadia' ? 'Stadia instellen' : 'HORI instellen'}
                  </button>
                  <p className="text-xs text-white/80">
                    {calibrated(pad.id, pad.standard)
                      ? '✓ Ingesteld voor dit type controller.'
                      : style === 'stadia' ? 'Kloppen de knoppen niet? Stel A, B, X en Y in.' : 'Ziet de browser je HORI als Xbox? Leer het spel de vier knoppen.'}
                  </p>
                </>
              )}
              <div className="mt-2 flex flex-wrap gap-1" data-raw>
                {pad.raw.map((down, i) => (
                  <span
                    key={i}
                    data-raw-button={i}
                    data-lit={down}
                    className={`min-w-6 rounded px-1 text-center text-[11px] font-bold ${down ? 'bg-amber-400 text-slate-900' : 'bg-white/10 text-white/50'}`}
                  >
                    {i}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {!learning.current && (
        <p className="mt-3 text-center text-xs text-white/60">
          Houd de terugknop ingedrukt om af te sluiten.
          <span className="ml-2 inline-block h-2 w-24 overflow-hidden rounded-full bg-white/15 align-middle">
            <span className="block h-full bg-amber-400" style={{ width: `${exitProgress * 100}%` }} />
          </span>
        </p>
      )}
    </div>
  );
}

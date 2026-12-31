import { useViews, layoutRects } from '../game/views';
import {actionLabels,actionSlots} from './padLabels';
import './picker.css';
import { useEffect } from 'react';
import { narrate } from '../game/village/places';
import { FindArt } from './FindArt';
import { useJourney } from '../game/islands/journey';
import { playTap } from '../game/audio';
import { COATS } from '../game/coats';
import { PLAYER_SHAPES, SPECIES, SPECIES_EMOJI, SPECIES_TRICK, type Species } from '../game/config';
import { SpeciesIcon } from './SpeciesIcon';
import { useGame, type PlayerInfo } from '../game/store';
import { ACTION_UI } from './actions';
import { PlayerShapeIcon } from './PlayerShapeIcon';

/**
 * Choosing an animal: a row of faces for each player who's choosing, in their colour and with
 * their shape; each face has a small picture of that animal's trick. Their stick (or a tap on a
 * face) picks, and their animal in the park changes along with it. Under the faces, blobs of paint
 * for the chosen animal's coats (stick up and down, or a tap).
 */
export function AnimalPickers() {
  const players = useGame((s) => s.players);
  const {split, groups} = useViews();
  const choosing = players.filter((p) => p.picking);
  if (choosing.length === 0) return null;
  const paired = players.filter((p) => !p.bot && !p.asleep).length > 1;
  if (split && groups.length > 1 && choosing.every(p => groups.some(row => row.includes(p.slot)))) {
    const rects = layoutRects(groups.length, groups);
    return groups.map((row, i) => {
      const current = choosing.filter(p => row.includes(p.slot));
      if (!current.length) return null;
      const r = rects[i];
      return <div key={row[0]} className="pick-pane" data-testid={'pick-pane-' + row[0]} style={{
        left:r.x*100+'%', top:r.y*100+'%', width:r.w*100+'%', height:r.h*100+'%'
      }}>
        <PickerRows choosing={current} paired />
      </div>;
    });
  }
  return <PickerRows choosing={choosing} paired={paired}/>;
}

function PickerRows({ choosing, paired }: { choosing: PlayerInfo[]; paired: boolean }) {
  return (
    <div
      className="animal-rows pointer-events-none absolute inset-x-0 bottom-[max(1rem,5vh)] z-30 flex flex-col items-center gap-3 px-2"
      data-count={choosing.length}
    >
      {choosing.map((p) => (
        <PickerRow key={p.slot} player={p} paired={paired} />
      ))}
    </div>
  );
}

const tricks: Record<Species, string> = {
  dog: 'Schattenspeurder',
  goat: 'Stormloop',
  pig: 'Buikschuiver',
  sheep: 'Ballonschaap',
  cat: 'Muurklimmer',
  duck: 'Zweefvlucht',
  cow: 'Melkstraal',
  unicorn: 'Regenboogbrug',
  unisheep: 'Ballonschaap'
};

function PickerRow({ player, paired }: { player: PlayerInfo; paired: boolean }) {
  const setSpecies = useGame((s) => s.setSpecies);
  const setPicking = useGame((s) => s.setPicking);
  const setCoat = useGame((s) => s.setCoat);
  const face = 'h-[min(8.5vw,3.6rem)] w-[min(8.5vw,3.6rem)] text-[min(6vw,2.4rem)]';
  const go = ACTION_UI.jump;
  const controller = player.source.startsWith('pad');
  const right = actionSlots(player.padId)[0] === 1;
  const confirm = controller ? actionLabels(player.padId)[0] + (right ? ' · Rechterknop' : ' · Onderste knop') : player.source === 'kb1' ? 'Spatie' : player.source === 'kb2' ? 'Enter' : 'Tik';
  const available = useGame((s) => s.players.filter((k) => !k.bot).length < 4);
  const local = useJourney((s) => s.island !== null && s.island < 0);
  const explain = useGame((s) => s.players.filter((k) => k.picking).length === 1) && local;
  const key = player.source === 'kb1' ? 'R' : player.source === 'kb2' ? '/' : 'geel';
  const power = tricks[player.species];
  useEffect(() => {
    if (!explain) return;
    const token = window.setTimeout(
      () => narrate(power + '! Houd ' + (key === 'geel' ? 'de gele knop' : key === '/' ? 'de schuine streep' : 'de R') + ' ingedrukt.'),
      1250
    );
    return () => window.clearTimeout(token);
  }, [explain, key, power]);
  const blob = 'h-[min(6vw,2.3rem)] w-[min(6vw,2.3rem)]';
  return (
    <div className="picker-unit flex flex-col items-center" data-testid={`animal-picker-${player.slot}`}>
      {paired && (
        <div key={player.species + player.coat} className="picker-preview" style={{ borderColor: player.color }}>
          <SpeciesIcon species={player.species} coat={player.coat} />
          <span className="picker-symbol">
            <PlayerShapeIcon shape={PLAYER_SHAPES[player.slot]} color={player.color} size={34} />
          </span>
        </div>
      )}
      {explain && (
        <div className="mb-1 rounded-full bg-sky-950/85 px-3 py-1 text-sm font-bold text-white shadow">
          <span className="mr-2 inline-block rounded-full bg-amber-300 px-2 text-sky-950">{key}</span>
          vasthouden · {power}
        </div>
      )}
      <div
        className="animal-faces pointer-events-auto flex animate-pop items-center gap-0.5 rounded-full border-4 bg-white/90 px-2 py-1.5 shadow-xl sm:gap-1.5 sm:px-3"
        style={{ borderColor: player.color, boxShadow: `0 5px 0 ${player.color}` }}
      >
        <button
          disabled={!available}
          className="profile-picker mr-0.5 shrink-0 sm:mr-1"
          title="Andere speler (schouderknop)"
          data-testid={'profile-' + player.slot}
          onClick={() => {
            useGame.getState().changeProfile(player.slot);
            playTap();
          }}
        >
          <PlayerShapeIcon shape={PLAYER_SHAPES[player.slot]} color={player.color} size={24} />
          {available && (
            <svg width="20" height="9" viewBox="0 0 20 9" aria-hidden>
              <path d="M3 4H17M14 1L17 4L14 7" fill="none" stroke="#315676" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
        {SPECIES.map((s) => {
          const on = s === player.species;
          return (
            <button
              key={s}
              onClick={() => {
                setSpecies(player.slot, s);
                setPicking(player.slot, false);
                playTap();
              }}
              className={`relative flex shrink-0 items-center justify-center rounded-full transition-transform duration-150 ${face} ${on ? 'z-10 scale-125 border-[3px] border-white shadow-lg' : 'active:scale-90'}`}
              style={{ background: on ? player.color : undefined }}
              data-species={s}
              data-selected={on}
              title={SPECIES_EMOJI[s]}
            >
              <span
                className={`emoji leading-none ${on ? 'animate-hop' : ''}`}
              >
                <SpeciesIcon species={s} coat={on ? player.coat : 0} />
              </span>
              {/* its trick, small in the corner */}
              <span
                className="emoji absolute -bottom-1 -right-1 grid size-[1.13em] place-items-center text-[min(3.2vw,1.05rem)] leading-none drop-shadow"
                aria-hidden
              >
                {local ? <Trick species={s} /> : SPECIES_TRICK[s]}
              </span>
            </button>
          );
        })}
        {/* the "go and play" button: the same green jump button as on the pad */}
        <button
          onClick={() => {
            setPicking(player.slot, false);
            playTap();
          }}
          className={`ml-1 flex shrink-0 items-center justify-center rounded-full border-[3px] border-white text-white shadow-md active:scale-90 sm:ml-2 ${face}`}
          style={{ background: go.color, boxShadow: `0 3px 0 ${go.shadow}` }}
          title={confirm + ' · Spelen'}
          data-testid={`animal-picker-go-${player.slot}`}
        >
          {controller ? (
            <svg viewBox="0 0 42 42" className="picker-confirm" aria-hidden>
              <circle cx="21" cy="21" r="20" fill="#204162" />
              <g fill="#bfdae3">
                <circle cx="10" cy="20" r="4.3" />
                <circle cx="21" cy="9" r="4.3" />
                <circle cx={right ? 21 : 32} cy={right ? 30 : 20} r="4.3" />
              </g>
              <circle cx={right ? 31 : 21} cy={right ? 20 : 30} r="8.3" fill="#42e578" stroke="white" strokeWidth="2" />
              <text x={right ? 31 : 21} y={right ? 24 : 34} fill="#143044" fontSize="12" fontWeight="bold" textAnchor="middle">{actionLabels(player.padId)[0]}</text>
            </svg>
          ) : (
            <svg viewBox="0 0 36 36" className="picker-confirm" aria-hidden>
              <path d="m7 18 8 8 14-16" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      </div>
      {/* the coats: each blob is the fur with a dab of the markings */}
      <div
        className="pointer-events-auto -mt-1 flex animate-pop items-center gap-1 rounded-b-3xl border-4 border-t-0 bg-white/90 px-3 pb-1.5 pt-2.5 shadow-lg sm:gap-2"
        style={{ borderColor: player.color }}
        data-testid={`coat-picker-${player.slot}`}
      >
        {COATS[player.species].map((c, i) => {
          const on = i === player.coat;
          return (
            <button
              key={i}
              onClick={() => {
                setCoat(player.slot, i);
                playTap();
              }}
              className={`shrink-0 rounded-full border-[3px] transition-transform duration-150 ${blob} ${on ? 'scale-125 border-white shadow-lg' : 'border-black/10 active:scale-90'}`}
              style={{
                background: `radial-gradient(circle at 68% 30%, ${c.mane ? c.mane[1] : c.mark} 0 24%, transparent 26%), radial-gradient(circle at 30% 72%, ${c.mane ? c.mane[4] : c.light} 0 16%, transparent 18%), ${c.fur}`,
                outline: on ? `3px solid ${player.color}` : undefined
              }}
              aria-label={`Kleur ${i + 1}`}
              data-coat={i}
              data-selected={on}
            />
          );
        })}
      </div>
    </div>
  );
}

function Trick({ species }: { species: Species }) {
  switch (species) {
    case 'dog':
      return <FindArt id="dig" />;
    case 'goat':
      return ACTION_UI.bonk.icon;
    case 'pig':
      return <FindArt id="mud" />;
    case 'sheep':
      return <FindArt id="splash" />;
    case 'duck':
      return <FindArt id="ducks" />;
    case 'cat':
      return <FindArt id="bounce" />;
    case 'cow':
      return ACTION_UI.noise.icon;
    case 'unicorn':
      return <FindArt id="combo" />;
    case 'unisheep':
      return <FindArt id="magic" />;
  }
}

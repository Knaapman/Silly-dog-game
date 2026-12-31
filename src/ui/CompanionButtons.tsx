import { useGallery } from '../game/drawing/gallery';
import { padIdOf } from '../game/input';
import { actionLabels, layout } from '../game/padProfile';
import { useGardens } from '../game/play/Companions';
import { callCompanion, toggleDaycare, useGatePlayers } from '../game/play/CompanionActions';
import { useCompanions } from '../game/play/companion-state';
import { useGame, type PlayerInfo } from '../game/store';
import { useHome } from '../game/village/home-state';
import { HomeIcon } from './Icons';
import './companion-buttons.css';

function keyFor({ source }: PlayerInfo, gate: boolean) {
  if (source === 'touch') return '';
  if (source === 'kb1') return gate ? 'Spatie' : 'Z';
  if (source === 'kb2') return gate ? 'Enter' : ';';
  const id = padIdOf(source);
  if (gate) return actionLabels(id)[0];
  return layout(id) === 'switch' ? 'L' : 'LB';
}

function CompanionButton({ child }: { child: PlayerInfo }) {
  const { slot, color } = child;
  const drawing = useGallery(s => s.albums[slot].active >= 0);
  const dino = useGardens(s => s.homes[slot].active >= 0);
  const littleFriend = useHome(s => s.pets[slot] > 0);
  const mode = useCompanions(s => s.modes[slot]);
  const gate = useGatePlayers(mask => !!(mask & (1 << slot)));
  if (!drawing && !dino && !littleFriend) return null;
  const staying = mode === 'daycare';
  const label = gate ? (staying ? 'Ophalen' : 'Brengen') : staying ? 'Opvang' : mode === 'wait' ? 'Kom mee' : 'Wacht';
  const key = staying && !gate ? '' : keyFor(child, gate);
  const hint = staying && !gate ? 'Bij de opvang links naast het clubhuis' : label + (key ? ' (' + key + ')' : '');
  return (
    <button
      data-companion={slot} data-mode={mode} data-gate={gate}
      style={{ borderColor: color }} title={hint} aria-label={hint}
      disabled={staying && !gate}
      onClick={() => gate ? toggleDaycare(slot) : callCompanion(slot)}
    >
      <span className="pet-command">
        {gate || staying ? <HomeIcon size={20} /> : mode === 'follow' ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M6 14V6a1.6 1.6 0 0 1 3.2 0v5h.7V3a1.6 1.6 0 0 1 3.2 0v8h.7V4a1.6 1.6 0 0 1 3.2 0v7h.7V7a1.6 1.6 0 0 1 3.2 0v8a7.6 7.6 0 0 1-7.6 7.6h-1c-3 0-5.3-1.6-7-4l-3.4-5a1.9 1.9 0 0 1 2.8-2.4Z"/>
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <ellipse cx="4" cy="10" rx="2.4" ry="3"/><ellipse cx="9" cy="5" rx="2.5" ry="3.3"/>
            <ellipse cx="15" cy="5" rx="2.5" ry="3.3"/><ellipse cx="20" cy="10" rx="2.4" ry="3"/>
            <path d="M12 10c-3.7 0-8 5-8 8 0 6 6 2 8 2s8 4 8-2c0-3-4.3-8-8-8Z"/>
          </svg>
        )}
        {key && <kbd>{key}</kbd>}
      </span>
      {label}
    </button>
  );
}

export function CompanionButtons({ members }: { members?: number[] }) {
  const kids = useGame(s => s.players);
  return <div className="pet-controls">
    {kids.map(child => (!members || members.includes(child.slot)) && !child.picking && !child.bot && !child.asleep && <CompanionButton key={child.slot} child={child} />)}
  </div>;
}

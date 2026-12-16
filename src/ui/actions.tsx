import type { ReactNode } from 'react';
import type { ActionName } from '../game/input';
import { ArrowUpIcon } from './Icons';

// SVG keeps the same illustrated controls on the TV, tablet and keyboard guide.
const glyphs = {
  bonk: (
    <>
      <path d="M4 3l10 5 5-7 2 9 9-4-4 9 5 6-10 1-3 9-5-7-10 3 4-9-6-4 7-2Z" fill="#ffb827" />
      <path d="m11 10 5 4 5-3-1 6 4 3-6 1-2 4-2-5-5-1 4-3Z" fill="#fff9cd" stroke="none" />
    </>
  ),
  lick: (
    <>
      <path d="M2 9Q14 2 30 9Q26 24 16 24Q4 22 2 9Z" fill="#632947" />
      <path d="M7 8Q16 6 25 8V11Q16 14 7 11Z" fill="#fff6ec" stroke="none" />
      <path d="M7 17Q17 12 25 17V21C24 33 7 33 7 21Z" fill="#ff7895" />
      <path d="M16 17v5" stroke="#c73a64" />
    </>
  ),
  noise: (
    <g transform="rotate(-12 16 16)">
      <path fill="#66c9ef" d="M6 17h6l2 11Q10 30 9 28Z" />
      <path fill="#fff6dc" d="M9 10Q16 10 22 4V25Q16 19 9 19Z" />
      <rect x="2" y="10" width="9" height="9" rx="3" fill="#41b7e9" />
      <rect x="19" y="3" width="5" height="23" rx="2.5" fill="#ff5c58" />
      <path d="M27 8l2-2m-2 8h3m-3 6 2 2" stroke="#793827" />
    </g>
  ),
  flop: (
    <path stroke="#fff9e2" fill="none" strokeWidth="3.6" d="M19 29C-1 32-4 3 16 3C34 3 32 26 17 24C5 23 8 8 17 10C24 11 22 18 16 17" />
  ),
  poop: (
    <>
      <path fill="#d88848" d="M4 20Q2 14 8 13Q7 9 12 8Q18 7 14 2Q25 3 23 12Q30 13 27 20C34 24 29 30 24 29H8Q-2 28 4 20Z" />
      <path stroke="#ffe0a1" d="M10 13q6 0 9-2" />
      <path d="M10 18v1m11-1v1" strokeWidth="3" />
      <path d="M13 23q3 4 6 0" fill="#fff" />
    </>
  ),
  hat: (
    <g transform="rotate(-12 16 16)">
      <path d="M7 22L5 5Q15 1 27 5L25 22Z" fill="#585085" />
      <path d="M7 16Q17 13 25 16V23H7Z" fill="#ffbb29" />
      <rect fill="#8273ae" x="2" y="21" width="28" height="6" rx="3" />
      <path d="M10 8v4" stroke="#c8c0ff" />
    </g>
  ),
  species: <path fill="none" stroke="#fff" strokeWidth="3.4" d="M4 14Q8 0 24 7L28 11M20 11h8V3M28 18Q24 32 8 25L4 21M12 21H4v8" />
};
function Glyph({ action }: { action: keyof typeof glyphs }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width="1.25em"
      height="1.25em"
      stroke="#412541"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden
    >
      {glyphs[action]}
    </svg>
  );
}

// Colours follow the classic controller face buttons (A green, B red, X blue, Y yellow),
// so the same picture works on screen, in the legend and on the pad in a child's hands.
export const ACTION_UI: Record<ActionName, { color: string; shadow: string; icon: ReactNode; label: string }> = {
  jump: { color: '#22c55e', shadow: '#15803d', icon: <ArrowUpIcon size={34} />, label: 'Jump' },
  bonk: { color: '#ff4d5e', shadow: '#be123c', icon: <Glyph action="bonk" />, label: 'Headbutt' },
  lick: { color: '#3b82f6', shadow: '#1d4ed8', icon: <Glyph action="lick" />, label: 'Lick & grab' },
  noise: { color: '#fbbf24', shadow: '#b45309', icon: <Glyph action="noise" />, label: 'Animal noise' },
  flop: { color: '#a855f7', shadow: '#7e22ce', icon: <Glyph action="flop" />, label: 'Flop' },
  poop: { color: '#8d5a36', shadow: '#5d3a22', icon: <Glyph action="poop" />, label: 'Poop' },
  species: { color: '#14b8a6', shadow: '#0f766e', icon: <Glyph action="species" />, label: 'Choose your animal' },
  hat: { color: '#ec4899', shadow: '#be185d', icon: <Glyph action="hat" />, label: 'Change hat' }
};

/** Controller "diamond" picture: shows which face button does what, by position + colour. */
export function ButtonDiamond({ size = 44, keys, right = false }: { size?: number; keys?: readonly string[]; right?: boolean }) {
  const cell = (action: ActionName, style: React.CSSProperties) => (
    <div
      className="absolute flex items-center justify-center rounded-full border-2 border-white/80 text-white shadow-md"
      style={{ width: size, height: size, background: ACTION_UI[action].color, fontSize: size * 0.5, ...style }}
      title={ACTION_UI[action].label}
    >
      {ACTION_UI[action].icon}
      {keys&&<b style={{position:'absolute',right:-6,bottom:-3,width:18,lineHeight:'18px',textAlign:'center',background:'#0f2542',color:'#fff',borderRadius:10,fontSize:13}}>{keys[['jump','bonk','lick','noise'].indexOf(action)]}</b>}
    </div>
  );
  const span = size * 2.6;
  return (
    <div className="relative" style={{ width: span, height: span }}>
      {cell('noise', { left: (span - size) / 2, top: 0 })}
      {cell('lick', { left: 0, top: (span - size) / 2 })}
      {cell(right ? 'jump' : 'bonk', { right: 0, top: (span - size) / 2 })}
      {cell(right ? 'bonk' : 'jump', { left: (span - size) / 2, bottom: 0 })}
    </div>
  );
}

import { lift,skyAt } from '../game/sky/state';
import { useEffect, useId, useReducer } from 'react';
import {bridges,creek,lanes,branches,riverZ} from '../game/lands/park-plan';
import { zone, zones } from '../game/worldspace';
import { useJourney } from '../game/islands/journey';
import { players } from '../game/runtime';
import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { PlayerShapeIcon } from './PlayerShapeIcon';
import { districtGates } from '../game/lands/gates';
import { titleFor } from '../game/sky/state';
import { unfinishedRounds } from '../game/play/ParkEvents';
import { parkEventNames } from '../game/playStatsSchema';
import { RoundPicture } from './RoundPicture';
import { useGame } from '../game/store';
import { railPoint, terminus } from '../game/festival/rail';
import { districtNames, east, liftName, mapBalloon, mapObstacles, mapStations, placeMapBadges, south } from './walking-layout';

const ink = '#273452',
  cream = '#fff9db';
const drawRoute = (p: [number,number][]) => 'M'+p.map(([x,z])=>east(x).toFixed(1)+' '+south(z).toFixed(1)).join('L');
const river=drawRoute(creek)
const trails=[...lanes,...branches].map(drawRoute);
// The train and map use the same curves. Only sample them once, even
// when children are walking around with a private map open.
const railway = mapStations.map((_, edge) => {
  const to = terminus(edge);
  return drawRoute(Array.from({ length: 25 }, (_, i): [number, number] => {
    const { x, z } = railPoint(edge, to, i / 24);
    return [x, z];
  }));
}).join(' ');
const roundObstacles = [
  ...mapObstacles,
  ...zones.map(b => ({ x: east(b.x), y: south(b.z) - 21, halfWidth: 61, halfHeight: 42 }))
];
function Pine({ x, y, s = 1, snow = false }: { x: number; y: number; s?: number; snow?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse rx="15" ry="5" fill="#326751" opacity=".22" />
      <path d="M0 0v-16" stroke="#985236" strokeWidth="5" />
      <path d="M0-42L-16-9Q0-3 16-9Z" fill={snow ? '#4888aa' : '#198071'} />
      <path d="M0-47L-13-19Q0-14 13-19Z" fill={snow ? '#bce3f3' : '#42ac67'} />
      <path d="M0-49L-10-29Q0-26 10-29Z" fill={snow ? 'white' : '#95d757'} />
    </g>
  );
}
const copses = [
  [57, 95],
  [87, 264],
  [273, 194],
  [73, 432],
  [326, 71],
  [487, 99],
  [543, 189],
  [705, 86],
  [309, 395],
  [539, 459],
  [684, 455],
  [710, 414],
  [235, 483],
  [383, 485],
  [292, 316],
  [319, 245],
  [469, 241],
  [454, 302],
  [88, 184],
  [512, 63]
];
function House({ barn = false }) {
  return (
    <>
      <path d="M-31 13V-22L0-44L31-22V13Z" stroke="#8e4644" strokeWidth="3" fill={barn ? '#e2513d' : cream} />
      <path d="M-36-17L-23-37L0-48L23-37L36-17" stroke={barn ? ink : '#ce453a'} strokeWidth="10" fill="none" />
      <path d="M-11 13V-11H11V13" fill={barn ? '#913a41' : '#69bbbe'} stroke={barn ? cream : ink} strokeWidth="3" />
      {barn && <path d="M-10 12L10-10M-10-10L10 12" stroke={cream} strokeWidth="3" />}
      <circle cy="-26" r="7" stroke={barn ? cream : '#dca255'} strokeWidth="3" fill={barn ? '#a53537' : '#7ed9f3'} />
      {[-21, 21].map((x) => (
        <rect key={x} x={x - 5} y="-10" width="10" height="12" rx="2" fill={barn ? '#ffe07d' : '#4daed3'} />
      ))}
    </>
  );
}
function Landmark({ id }: { id: number }) {
  switch (id) {
    case -1:
      return (
        <>
          <g transform="translate(-36 5) scale(.67)">
            <House barn />
          </g>
          <House />
          <path d="M34-15V12M27-9H44V1H27Z" fill="#e24447" stroke={ink} strokeWidth="3" />
        </>
      );
    case -2:
      return (
        <>
          <path d="M-50 1C-44-78 45-78 50 1" stroke="#fa86b3" strokeWidth="13" fill="none" />
          <path d="M-43 1C-34-63 35-63 43 1" stroke="#ffdc72" strokeWidth="7" fill="none" />
          <path d="M-33 1C-27-50 27-50 33 1" stroke="#8ce5f6" strokeWidth="10" fill="none" />
          <path
            d="M-50 13C-76 9-58-20-42-9Q-26-30-10-9Q13-30 27-8Q49-24 51-6Q75 1 54 13Z"
            fill="white"
            stroke="#a580cc"
            strokeWidth="3"
          />
          <path d="M0-45L7-31L22-30L11-20L14-5L0-12L-14-5L-11-20L-22-30L-7-31Z" fill="#ffe761" stroke="#e6983a" strokeWidth="3" />
        </>
      );
    case -3:
      return (
        <>
          <path d="M-20 12V-53H-9V12M-44-40L-19-58H-7L43-40Z" fill="#ffb921" stroke="#9c522f" strokeWidth="3" />
          <path d="M-43-40H45M35-39V-16L44-7M35-16L25-7" fill="none" stroke={ink} strokeWidth="3" />
          {['#f0593f', '#359add', '#ffbe24'].map((c, i) => (
            <rect key={c} x={i * 23 - 22} y={i === 2 ? -8 : -5} rx="2" width="20" height="18" fill={c} stroke={ink} strokeWidth="2" />
          ))}
        </>
      );
    case -4:
      return (
        <>
          <path d="M-57 9L-32-37L-15-37L6 8" fill="#8f5840" />
          <path d="M-38-25L-32-37H-15L-8-22L-19-28L-25-16L-30-28Z" fill="#ff7638" />
          <path d="M-24-45Q-28-57-44-55Q-37-64-23-54Q-12-66-4-56Q-17-56-18-45Z" fill="#fff5da" />
          <path
            d="M-42-9Q-33 0-22-10Q-9-28 15-12Q20-17 19-33C14-54 50-54 46-35Q44-27 32-29L30-3Q28 9 19 9V16H9V7H-9V15H-20V5Q-39 6-42-9Z"
            fill="#65d6a5"
            stroke="#246358"
            strokeWidth="3"
          />
          <circle cx="34" cy="-40" r="3" fill={ink} />
          <path d="M-9-12L-3-7L3-12" stroke="#fffacc" strokeWidth="5" fill="none" />
        </>
      );
    case -5:
      return (
        <>
          <path d="M27-22Q40-48 51-22V10H27Z" fill="#f3d9bb" stroke="#a45448" strokeWidth="3" />
          <House barn />
        </>
      );
    case -6:
      return (
        <>
          {[-26, 32, 0].map((n) => (
            <g key={n} transform={`translate(${n} 11) scale(${n ? 0.72 : 1})`}>
              <path d="M-43 0L-6-67Q0-79 7-67L43 0Z" fill="#6499c7" stroke="#4779a1" strokeWidth="3" />
              <path d="M-42 0L0-69L-7 0Z" fill="#a2d9ed" />
              <path d="M-26-31L-5-68Q0-76 6-68L26-31L12-39L3-24L-7-40L-15-33L-20-37Z" fill="white" />
            </g>
          ))}
        </>
      );
    case -7:
      return (
        <>
          <path d="M-50 9Q-20-13 39 5L54 13H-48" fill="#ffba52" />
          <path d="M-19 10L-12-38H12L19 10Z" fill={cream} stroke={ink} strokeWidth="3" />
          <path d="M-17 0L-15-13H15L17 0ZM-14-22L-12-34H12L14-22ZM-18-47L0-60L18-47Z" fill="#f45040" />
          <path d="M-11-47H11V-36H-11Z" fill="#ffdf4a" stroke={ink} strokeWidth="3" />
          <path d="M-47 15q8-11 16 0q8-11 16 0M10 15q8-11 16 0q8-11 16 0" fill="none" stroke="#50b9dc" strokeWidth="5" />
        </>
      );
    case -8:
      return (
        <>
          <circle cy="-23" r="32" fill="#ffece6" stroke="#b04667" strokeWidth="5" />
          {['#f1505f', '#009bad', '#ffbc24', '#9561d3', '#ff7a56', '#22bfa0', '#e94284', '#ffbf24'].map((c, i) => (
            <g key={c} transform={`rotate(${i * 45} 0 -23)`}>
              <path d="M0-23V-55" stroke="#ea8897" strokeWidth="3" />
              <circle cy="-55" r="7" fill={c} stroke={cream} strokeWidth="2" />
            </g>
          ))}
          <path d="M-24 14L0-23L24 14M-34 14H34" stroke={ink} strokeWidth="6" fill="none" />
          <circle cy="-23" r="8" fill="#ffd440" />
        </>
      );
    default:
      return (
        <>
          <Pine x={-34} y={11} s={1.18} />
          <Pine x={32} y={13} />
          <path d="M-6 15V-27H6V15M-24 14V-9M-14 14V-9M-24 2H-14M-24 10H-14" stroke="#844b30" strokeWidth="3" fill="#9d593c" />
          <g transform="translate(0 -17) scale(.72)">
            <House />
          </g>
          <path d="M-30-8H30" stroke="#70402a" strokeWidth="6" />
        </>
      );
  }
}
export function WalkingMap({ back }: { back: () => void }) {
  const privateMap = useGame(s => s.mapSlot != null);
  const [, refresh] = useReducer(n => n + 1, 0);
  useEffect(() => {
    if (!privateMap) return;
    // Other children can walk past each other while one studies the map.
    const timer = window.setInterval(refresh, 300);
    return () => window.clearInterval(timer);
  }, [privateMap]);
  const anchor = useJourney((s) => s.island),
    a = anchor !== null && anchor < 0 ? zone(anchor) : null;
  const uid = useId();
  const coast = 'M747 -8 Q790 79 735 174 C711 211 668 244 713 299 S693 363 753 408 Q786 444 760 525';
  const walkers = a
    ? Array.from(players.values())
        .filter((p) => !p.bot)
        .map((p) => skyAt(a.x+p.position.x)?{slot:p.slot,x:east(lift.x),y:south(lift.z)}:{ slot: p.slot, x: east(a.x + p.position.x), y: south(a.z + p.position.z) })
    : [];
  const rounds = placeMapBadges(unfinishedRounds().map(({ id, place }) => {
    const area = zone(place.id);
    return { id, area, x: east(area.x) - 85, y: south(area.z) - 39 };
  }), roundObstacles, 21);
  const pins = placeMapBadges(walkers, [...mapObstacles, ...rounds.map(r => r.box)], 18, 24);
  return (
    <div className="travel-overlay" role="dialog" aria-label="Wandelkaart" onClick={back}>
      <svg
        viewBox="0 0 800 520"
        style={{ width: 'min(94cqw,140cqh)', maxHeight: '92cqh', fontFamily: '"Lilita One",sans-serif', cursor: 'pointer' }}
        role="img"
        aria-label="Wandelkaart van het park"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <defs>
          <clipPath id={uid}>
            <rect width="800" height="520" rx="32" />
          </clipPath>
          <linearGradient id={uid + 'grass'} x2="0" y2="1">
            <stop stopColor="#b6e686" />
            <stop offset=".55" stopColor="#d0ed8b" />
            <stop offset="1" stopColor="#88cc72" />
          </linearGradient>
          <pattern id={uid + 'grassland'} width="93" height="79" patternUnits="userSpaceOnUse">
            <path d="M25 35l-3-6m9 6l3-4" stroke="#548f4f" strokeWidth="3" opacity=".34" />
            <circle cx="69" cy="57" r="3" fill="#fff5c3" />
            <circle cx="76" cy="61" r="2" fill="white" />
          </pattern>
        </defs>
        <g clipPath={'url(#' + uid + ')'}>
          <rect width="800" height="520" fill={'url(#' + uid + 'grass)'} />
          <path d="M0 166Q106 215 147 189T265 175Q192 208 253 261Q221 335 0 363Z" fill="#96d362" />
          <path d="M0 0H323Q282 61 282 105C249 208 144 153 94 189Q32 218 0 171Z" fill="#c6b7ef" />
          <path d="M240 0H544Q491 70 538 108C490 110 526 176 427 181S287 137 289 99Q296 57 240 0Z" fill="#d5f6fb" />
          <path d="M279 71Q356 29 397 65T508 87L478 40L330 28Z" fill="#abdfef" />
          <path d="M0 400 C76 440 129 324 218 386S226 487 280 520H0Z" fill="#f3ce88" />
          <path d="M464 520C495 446 472 395 550 378S680 382 775 355V520Z" fill="#79c881" />
          <rect width="800" height="520" fill={'url(#' + uid + 'grassland)'} />
          <path d="M763 140Q732 186 646 194C530 213 582 263 555 289Q549 336 679 334L760 375Z" fill="#ffe59e" />
          <path d={coast + ' H806 V-8Z'} fill="#64d8eb" stroke="#baf4f5" strokeWidth="10" />
          <path d={coast} fill="none" stroke="#fff9db" strokeWidth="3" strokeDasharray="18 13" />
          {[122, 200, 290, 376, 468].map((y, i) => (
            <path
              key={y}
              transform={`translate(${i % 2 ? 744 : 755} ${y})`}
              d="M0 0q6 6 12 0q6 6 12 0"
              fill="none"
              stroke="#d6ffff"
              strokeWidth="4"
            />
          ))}
          <path d={river} fill="none" stroke="#ffedb9" strokeWidth="23" />
          <path d={river} fill="none" stroke="#55cce9" strokeWidth="17" />
          <path d={river} fill="none" stroke="#aff7fa" strokeWidth="3" strokeDasharray="22 38" />
          {['#d59b57', '#fcd986', cream].map((stroke, i) => (
            <path
              key={stroke}
              d={trails.join(' ')}
              fill="none"
              stroke={stroke}
              strokeWidth={[15, 11, 3][i]}
              strokeDasharray={i === 2 ? '5 9' : undefined}
            />
          ))}
          {bridges.map(a=>[east(a),south(riverZ(a)),0]).map(([x,y,r])=>(
            <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
              <rect x="-11" y="-17" width="22" height="34" rx="3" fill="#d58547" stroke="#884a37" strokeWidth="3" />
              <path d="M-8 -12H8M-8 -4H8M-8 4H8M-8 12H8" stroke="#ffce80" strokeWidth="5" />
            </g>
          ))}
          <g fill="none" strokeLinecap="butt" opacity=".84" aria-hidden="true">
            <path d={railway} stroke={cream} strokeWidth="8" />
            <path d={railway} stroke="#514760" strokeWidth="5.5" />
            <path d={railway} stroke={cream} strokeWidth="2.6" strokeDasharray="5 3" />
          </g>
          {copses.map(([x, y], i) => (
            <g key={i}>
              <Pine x={x} y={y} s={0.92} snow={i === 4 || i === 5} />
              <Pine x={x - 16} y={y + 6} s={0.66} snow={i === 4 || i === 5} />
            </g>
          ))}
          {zones.map((b) => (
            <g key={b.id} transform={`translate(${east(b.x)} ${south(b.z)})`}>
              <ellipse cy="12" rx="50" ry="9" fill="#3c6547" opacity=".24" />
              <Landmark id={b.id} />
            </g>
          ))}
          {pins.map(({ item, box }) => (
            <g key={item.slot} stroke={ink} strokeWidth={3} fill="white">
              <path d={`M${item.x} ${item.y} L${box.x} ${box.y}`} strokeWidth={6} />
              <path d={`M${item.x} ${item.y} L${box.x} ${box.y}`} stroke="white" />
              <circle cx={item.x} cy={item.y} r="4" fill={PLAYER_COLORS[item.slot]} />
            </g>
          ))}
          {districtNames.map(({ id, x, y, name, length }) => (
            <text key={id} x={x} y={y} textLength={length} lengthAdjust="spacingAndGlyphs"
              textAnchor="middle" fill={ink} fontSize={23} stroke={cream} strokeWidth={7} paintOrder="stroke">
              {name}
            </text>
          ))}
          {districtGates.map(g => (
            <g key={g.to} transform={`translate(${east(g.x)} ${south(g.z)})`}>
              <title>{titleFor(g.to)}</title>
              <circle r="10" fill="#6040ac" stroke={cream} strokeWidth="2"/>
              <path d="M-5 0L0 -5L5 0M0 -5V5" stroke={cream} strokeWidth="3" fill="none"/>
            </g>
          ))}
          <g transform={`translate(${mapBalloon.x} ${mapBalloon.y})`} data-balloon-pad="">
            <title>Startveld van de luchtballon</title>
            <path d="M-4 5 C-14 -5 -8 -12 0 -12 S14 -5 4 5Z" fill="#fa575e" stroke={cream} strokeWidth="3" />
            <path d="M-4 5 C-14 -5 -8 -12 0 -12 S14 -5 4 5Z" fill="none" stroke={ink} strokeWidth="1.6" />
            <path d="M-1.6 4 Q-5 -9 0 -11 Q5 -9 1.6 4Z" fill="#ffda54" />
            <rect x="-3.6" y="7" width="7.2" height="5" rx="1.5" fill="#ffda54" stroke={ink} strokeWidth="1.5" />
          </g>
          {mapStations.map(({ id, name, x, y }) => (
            <g key={id} transform={`translate(${x} ${y})`} data-station={id}>
              <title>{`Treinstation ${name}`}</title>
              <rect x="-11" y="-11" width="22" height="22" rx="6" fill={ink} stroke={cream} strokeWidth="2" />
              <rect x="-6.5" y="-8" width="13" height="13" rx="3" fill={cream} />
              <rect x="-4.5" y="-5.5" width="9" height="5" rx="1" fill={ink} />
              <path d="M-3.5 2h.1M3.5 2h.1" stroke="#cf4035" strokeWidth="2.5" />
              <path d="M-3 5l-3 3M3 5l3 3" stroke="#ffcb44" strokeWidth="2" />
            </g>
          ))}
          <g transform={`translate(${east(lift.x)} ${south(lift.z)})`}>
            <title>Lift naar Wolkenhaven</title>
            <path d="M0 -15V-37" stroke={cream} strokeWidth="6" />
            <path d="M0 -15V-37" stroke="#6040ac" strokeWidth="2.5" />
            <circle r="14" fill="#6040ac" stroke={cream} strokeWidth="3"/>
            <path d="M-7 0L0 -7L7 0M0 -7V8" stroke={cream} strokeWidth="4" fill="none"/>
          </g>
          <text x={liftName.x} y={liftName.y} textLength={liftName.length} lengthAdjust="spacingAndGlyphs"
            fontSize="16" textAnchor="middle" stroke={cream} strokeWidth="5" paintOrder="stroke" fill={ink}>Wolkenhaven</text>
          <text x="400" y="34" fontSize="30" textAnchor="middle" stroke={cream} strokeWidth="8" paintOrder="stroke" fill={ink}>
            Wandelkaart
          </text>
          <rect x="666" y="464" width="116" height="40" rx="20" fill={ink} stroke={cream} strokeWidth="3" />
          <text x="724" y="491" textAnchor="middle" fontSize="22" fill={cream}>
            ‹ Terug
          </text>
          {rounds.map(({ item: { id, area }, box }) => (
            <g key={id} data-unfinished={id}>
              <title>{parkEventNames[id]} · {area.name}</title>
              <svg x={box.x - 21} y={box.y - 21} width="42" height="42">
                <RoundPicture id={id} />
              </svg>
            </g>
          ))}
          {pins.map(({ item: { slot }, box }) => (
            <g key={slot} data-walker={slot} transform={`translate(${box.x} ${box.y})`}>
              <circle r="16" fill="white" stroke={ink} strokeWidth="3" />
              <g transform="translate(-12 -12)">
                <PlayerShapeIcon shape={PLAYER_SHAPES[slot]} color={PLAYER_COLORS[slot]} size={24} />
              </g>
            </g>
          ))}
        </g>
        <rect x="3" y="3" width="794" height="514" rx="30" stroke={cream} strokeWidth="6" fill="none" />
      </svg>
    </div>
  );
}

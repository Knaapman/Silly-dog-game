import { crossings, zone, zones } from '../game/worldspace';
import { useJourney } from '../game/islands/journey';
import { players } from '../game/runtime';
import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { PlayerShapeIcon } from './PlayerShapeIcon';
import { Postmark } from './Postmark';
import { dreamOpen } from '../game/village/book';

const places = ['home', 'moon', 'yard', 'dino', 'farm', 'winter', 'beach', 'carnival'];
export function WalkingMap({ back }: { back: () => void }) {
  const anchor = useJourney((s) => s.island);
  const a = anchor !== null && anchor < 0 ? zone(anchor) : null;
  const x = (n: number) => 300 + n * 1.5,
    z = (n: number) => 196 + n * 1.36;
  return (
    <div className="travel-overlay" role="dialog" aria-label="Wandelkaart" onClick={back}>
      <svg
        viewBox="-8 -72 616 504"
        style={{ width: 'min(94vw,109vh)', maxHeight: '92vh', fontFamily: '"Lilita One",sans-serif', cursor: 'pointer' }}
        role="img"
        aria-label="Wandelkaart van het park"
      >
        <rect x="-8" y="-72" width="616" height="504" fill="#9ae2ee" rx="26" />
        {crossings.map((c) => (
          <g key={c.a.id + ',' + c.b.id}>
            {['#965539', '#ffcd76', '#f7a849'].map((stroke, i) => (
              <line
                key={stroke}
                x1={x(c.a.x)}
                y1={z(c.a.z)}
                x2={x(c.b.x)}
                y2={z(c.b.z)}
                stroke={stroke}
                strokeWidth={[19, 14, 12][i]}
                strokeDasharray={i === 2 ? '2 7' : undefined}
              />
            ))}
          </g>
        ))}
        {zones.map((b) => (
          <g key={b.id} transform={`translate(${x(b.x)} ${z(b.z)})`}>
            <rect x="-73" y="-49" width="146" height="106" rx="24" fill="#4ab7c8" />
            <rect x="-73" y="-53" width="146" height="106" rx="24" fill="#fffae3" stroke={b.hue} strokeWidth="4" />
            <svg x="-61" y="-44" width="122" height="68" style={{ borderRadius: 13, overflow: 'hidden' }}>
              <Postmark place={places[-1 - b.id]} />
            </svg>
            <text y="44" textAnchor="middle" fill="#372958" fontSize="18">
              {b.name}
            </text>
            {b.id === -2 && !dreamOpen() && (
              <path d="M43 -30v-6a8 8 0 0 1 16 0v6M40 -30h22v18H40Z" fill="#ffca37" stroke="#43285b" strokeWidth="4" />
            )}
          </g>
        ))}
        {a &&
          Array.from(players.values())
            .filter((p) => !p.bot)
            .map((p) => {
              const px = a.x + p.position.x,
                pz = a.z + p.position.z;
              return (
                <g key={p.slot} data-walker={p.slot} transform={`translate(${x(px)} ${z(pz)})`}>
                  <circle r="13" fill="white" stroke="#36234c" strokeWidth="2" />
                  <g transform="translate(-10 -10)">
                    <PlayerShapeIcon shape={PLAYER_SHAPES[p.slot]} color={PLAYER_COLORS[p.slot]} size={20} />
                  </g>
                </g>
              );
            })}
        <text x="492" y="338" textAnchor="middle" fill="#392657" fontSize="23">
          Wandelkaart
        </text>
        <rect x="436" y="348" width="112" height="34" rx="17" fill="#453065" />
        <text x="492" y="371" textAnchor="middle" fontSize="18" fill="white">
          ‹ Terug
        </text>
      </svg>
    </div>
  );
}

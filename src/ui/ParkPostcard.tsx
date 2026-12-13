import { challenges } from '../game/village/trips';
import { Postmark } from './Postmark';

export const parkCards = [
  ['free', 'Vrij spelen'],
  ['forest', 'Springbos'],
  ['sky', challenges.sky.name],
  ['xylo', challenges.xylo.name],
  ['sled', challenges.sled.name],
  ['coop', challenges.coop.name],
  ['carnival', 'Kermis'],
  ['trail', 'Speurtocht']
] as const;
type ParkCard = (typeof parkCards)[number][0];

/** Hand-drawn signposts for the activities that used to be hidden in the big park. */
export function ParkPostcard({ id }: { id: ParkCard }) {
  if (id === 'carnival') return <Postmark place="carnival" />;
  if (id === 'coop') return (
    <svg viewBox="0 0 160 100" aria-hidden>
      <rect width="160" height="100" fill="#87def3" />
      <path d="M0 56Q72 34 160 52V100H0Z" fill="#8ad655" />
      <path d="M86 34L115 12L144 34V72H86Z" fill="#f35d54" stroke="#fff4dd" strokeWidth="5" />
      <path d="M76 37L115 7L154 37" stroke="#803e54" strokeWidth="8" fill="none" />
      <path d="M104 72V53a11 11 0 0 1 22 0V72" fill="#6d3340" />
      <path d="M36 76V88M51 76V88" stroke="#de6324" strokeWidth="5" />
      <path d="M51 33Q38 12 54 19Q61 2 65 21Q82 17 70 35" fill="#fc394d" />
      <path d="M21 57L7 38Q21 35 33 46Q39 20 64 30Q79 35 71 55Q79 82 44 82Q17 82 21 57" fill="#fffdf3" />
      <circle cx="61" cy="41" r="4" fill="#493552" />
      <path d="M70 42L88 49L69 54M27 57Q41 47 50 63Q36 81 27 57" fill="#ffb132" />
    </svg>
  );
  if (id === 'free' || id === 'forest') return <Postmark place={id === 'free' ? 'park' : 'forest'} />;
  return (
    <svg viewBox="0 0 160 100" aria-hidden>
      <rect
        width="160"
        height="100"
        fill={id === 'trail' ? '#65d6b7' : id === 'xylo' ? '#ffbebc' : id === 'sky' ? '#7dccff' : '#8cacf2'}
      />
      <circle cx="130" cy="17" r="13" fill="#ffdd58" />
      <path fill="#ffffff" opacity=".8" d="M5 22q3-9 12-6q10-21 25-2q12-4 16 8zm98 10q5-7 12-5q9-15 19-2q9-3 15 7z" />
      {id === 'sky' && (
        <>
          <path d="M0 72 Q24 40 66 66T160 68V100H0Z" fill="#4ab7f7" />
          {[0, 1, 2].map((n) => (
            <g key={n} transform={'translate(' + (n * 43 + 37) + ' ' + (76 - n * 17) + ')'}>
              <ellipse rx="23" ry="9" fill="#b5ecfe" />
              <path d="M-21 1Q-27-12-13-11Q-8-28 7-14Q22-17 22-4Q24 6 0 6T-21 1Z" fill="white" />
            </g>
          ))}
          <path d="M89 54V14" stroke="#363660" strokeWidth="5" strokeLinecap="round" />
          <path d="M89 13L119 22L89 33Z" fill="#ff5260" stroke="#ce314c" strokeWidth="2" />
          <circle cx="89" cy="12" r="4" fill="#ffdc40" />
          <path d="M17 51Q46 25 61 48l-4-12M61 48l-14-2" stroke="#fff4a8" strokeLinecap="round" fill="none" strokeWidth="4" />
        </>
      )}
      {id === 'xylo' && (
        <>
          <path d="M0 57Q42 29 84 54T160 46V100H0Z" fill="#ff906f" />
          <g transform="rotate(-8 80 50)">
            <path d="M27 57H135" stroke="#893842" strokeWidth="20" strokeLinecap="round" />
            {['#f04659', '#fe9b14', '#ffda32', '#92dd4b', '#30beab', '#36aaff', '#965edd', '#ff77b2'].map((c, i) => (
              <g key={i}>
                <rect
                  x={20 + i * 15}
                  y={20 + i * 2}
                  width="14"
                  height={68 - i * 4}
                  rx="6"
                  fill={c}
                  stroke="#fff5c3"
                  strokeWidth="1.5"
                />
                <circle cx={27 + i * 15} cy={27 + i * 2} r="2" fill="white" />
              </g>
            ))}
          </g>
          <path d="M58 93L94 43" stroke="#823c37" strokeWidth="8" strokeLinecap="round" />
          <path d="M58 91L94 41" stroke="#ffe6aa" strokeWidth="5" strokeLinecap="round" />
          <circle cx="95" cy="39" r="11" stroke="white" strokeWidth="3" fill="#fc5763" />
        </>
      )}
      {id === 'sled' && (
        <>
          <path d="M0 62L34 16L73 56L112 10L160 62V100H0Z" fill="#6883d5" />
          <path d="M20 35L34 16L54 37L37 33L31 38L28 32ZM91 35L112 10L134 34L116 30L113 38L106 31Z" fill="#fff" />
          <path d="M0 47L160 84V100H0Z" fill="#fff" />
          <path d="M0 66L160 94V100H0Z" fill="#bbeaff" />
          <ellipse cx="106" cy="55" rx="15" ry="32" fill="none" stroke="#ef7f29" strokeWidth="10" />
          <ellipse cx="106" cy="54" rx="15" ry="32" fill="none" stroke="#ffdc39" strokeWidth="6" />
          <g transform="translate(61 54) rotate(14)" strokeWidth="6" strokeLinecap="round" fill="none">
            <path d="M-18 3V14M18 3V14M-30 14H24Q40 14 33 0" stroke="#903b43" />
            <path d="M-28 0H22" stroke="#ff4354" strokeWidth="11" />
            <path d="M-26 -3H19" stroke="#ff9d59" strokeWidth="3" />
          </g>
        </>
      )}
      {id === 'trail' && (
        <>
          <path d="M0 60Q55 28 99 53T160 48V100H0Z" fill="#96dc4b" />
          <path d="M0 87Q42 65 74 66T147 30" stroke="#d7f789" strokeWidth="23" fill="none" />
          <path d="M0 87Q42 65 74 66T147 30" stroke="#45725c" strokeWidth="4" strokeDasharray="5 6" fill="none" />
          <path d="M113 20l22 17m0-18l-22 20" fill="none" stroke="#ef414a" strokeWidth="8" strokeLinecap="round" />
          <path d="M81 57l25 23" stroke="#553874" strokeWidth="15" strokeLinecap="round" />
          <circle cx="64" cy="42" r="26" fill="#cdf9ff" stroke="#285190" strokeWidth="8" />
          <path d="M49 44Q49 29 65 28" stroke="white" strokeWidth="5" strokeLinecap="round" fill="none" />
        </>
      )}
    </svg>
  );
}

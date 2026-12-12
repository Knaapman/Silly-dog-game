import type { ReactElement } from 'react';
import type { Find } from '../game/village/book';

// The pictures use the same shapes and colours as the toys. Keep broad
// silhouettes and a single contour weight so the small map markers stay legible.
const ink = '#392848',
  milk = '#fff9e6',
  gold = '#ffc832',
  apricot = '#ff882a',
  berry = '#fa4b50',
  rose = '#ff8da3',
  sea = '#26b5a6',
  sky = '#47bcf3',
  foam = '#b5f6ff',
  grape = '#8358d7',
  cocoa = '#bb6c3e',
  sand = '#ffd498',
  leaf = '#82d751';

const dot = (x: number, y: number, r: number, fill = ink) => <circle cx={x} cy={y} r={r} fill={fill} stroke="none" />;
const star = <path d="M0-12 3.8-4 12-3 6 3 7 11 0 7-7 11-6 3-12-3-3.8-4Z" fill={gold} />;
const shine = <path d="M0-7Q1-1 6 0 1 1 0 7-1 1-6 0-1-1 0-7Z" strokeWidth="1.8" fill={gold} />;
const heart = <path d="M0 10C-20-3-7-15 0-7 7-15 20-3 0 10Z" fill={berry} />;
const happy = (
  <g>
    {dot(-9, 0, 2.4)}
    {dot(9, 0, 2.4)}
    <path d="M-3.5 2q3.5 5 7 0" fill="none" strokeWidth="2.4" />
    <path d="M-14 4h3m22 0h3" stroke={rose} strokeWidth="3.3" />
  </g>
);
const kitten = (
  <g fill={apricot}>
    <path d="M-19-2Q-22-25-16-22L-6-15Q0-17 6-15L16-22Q22-25 19-2C26 17-26 17-19-2Z" />
    <path d="M-16-16l5 4-5 3ZM16-16l-5 4 5 3Z" fill={rose} stroke="none" />
    <path d="M-4-14v3m8-3v3" stroke={cocoa} />
    {dot(-8, -5, 2.35)}
    {dot(8, -5, 2.35)}
    <path d="M-4 0Q-1 3 0-1 1 3 4 0M-16-1l-6-1m38 1 6-1" fill="none" strokeWidth="2.2" />
  </g>
);
const cart = (
  <g>
    <path d="M5 18h6l6 30h36" fill="none" strokeWidth="4" />
    <circle cx="23" cy="53" r="5" fill={gold} />
    <circle cx="48" cy="53" r="5" fill={gold} />
    <path d="M13 24h45l-5 18H17Z" fill={sea} />
    <path d="M23 30l1 7m7-7v7m9-7v7m9-7-1 7" stroke={foam} strokeWidth="4" />
    <rect x="11" y="21" width="49" height="6" rx="3" fill={berry} />
  </g>
);
const duck = (
  <g fill={gold}>
    <path d="M-15 0Q-21-19-5-21C8-22 11-8 7-2Q13 1 20-5C21 19-17 20-17 5Z" />
    <path d="M-16-10Q-30-8-16-3L-9-6Z" fill={apricot} strokeWidth="2.4" />
    {dot(-8, -12, 2.4)}
    <path d="M-2 2Q2-2 12 1Q7 11 0 7" fill="#ffac23" strokeWidth="2" />
  </g>
);
const wave = <path d="M6 48Q13 56 21 48 32 56 42 48 50 56 58 48" stroke="#2689df" fill="none" strokeWidth="4" />;
const paw = (
  <g fill="currentColor" stroke="none">
    <ellipse rx="9" ry="7" cy="5" />
    {dot(-10, -3, 3.8, 'currentColor')}
    {dot(10, -3, 3.8, 'currentColor')}
    <ellipse cx="-4" cy="-9" rx="3.2" ry="4" />
    <ellipse cx="4" cy="-9" rx="3.2" ry="4" />
  </g>
);

const pictures: Record<Find, ReactElement> = {
  cat: (
    <g transform="rotate(-7 32 32)">
      <g transform="translate(32 28)">{kitten}</g>
      <rect x="9" y="30" width="46" height="27" rx="4" fill={milk} />
      <path d="M10 55 31 39 53 55" stroke="#eda669" fill="none" />
      <path d="M10 32 32 46 54 32" fill="#ffe1aa" />
      <g transform="translate(32 43) scale(.71)">{heart}</g>
    </g>
  ),
  wake: (
    <g>
      <g transform="translate(28 36) rotate(-8)">
        <circle cx="-16" cy="-13" r="7" fill={cocoa} />
        <circle cx="16" cy="-13" r="7" fill={cocoa} />
        {dot(-16, -13, 4, sand)}
        {dot(16, -13, 4, sand)}
        <ellipse rx="22" ry="19" fill={cocoa} />
        <ellipse cy="-17" rx="11" ry="4" fill={milk} strokeWidth="2" />
        <ellipse cy="7" rx="12" ry="9" fill={sand} stroke="none" />
        <path d="M-10 10Q-9 5 0 5 9 5 10 10L0 8Z" fill={milk} stroke="none" />
        <path d="M-3 3Q0 1 3 3L0 6Z" fill={ink} strokeWidth="2" />
        <g fill="#ffdcaa" strokeWidth="2.5">
          <circle cx="-9" cy="-3" r="6.8" />
          <circle cx="9" cy="-3" r="6.8" />
          <path d="M-2-3h4m-14-1q3 4 6 0M6-4q3 4 6 0" fill="none" />
        </g>
      </g>
      <path d="M43 5h13L43 17h13" stroke={grape} fill="none" strokeWidth="4" />
    </g>
  ),
  wash: (
    <g>
      <rect x="10" y="6" width="44" height="51" rx="7" fill={milk} />
      <path d="M11 20h42" fill="none" />
      <path d="M18 13h8" stroke={sea} strokeWidth="5" />
      {dot(38, 13, 2.2, berry)}
      {dot(45, 13, 2.2, ink)}
      <circle cx="32" cy="38" r="13.7" fill={sky} />
      <path d="M21 39Q32 47 43 34C43 48 25 52 21 39Z" fill={foam} stroke="none" />
      <path d="M25 35q2-5 7-5" stroke="white" fill="none" />
      <circle cx="53" cy="46" r="5" fill={foam} strokeWidth="2" />
      {dot(58, 36, 3.2, sky)}
    </g>
  ),
  decor: (
    <g>
      <rect x="5" y="16" width="9" height="39" rx="3" fill={apricot} />
      <rect x="13" y="28" width="41" height="17" rx="5" fill={milk} />
      <path d="M25 29Q27 22 35 23H47Q54 23 54 31V43H25Z" fill={sea} />
      <path d="M32 25v15" stroke={foam} strokeWidth="4" />
      <path d="M14 41H58V49H14Z" fill={gold} />
      <rect x="51" y="30" width="8" height="25" rx="3" fill={apricot} />
      <g transform="translate(27 12) scale(.85)">{heart}</g>
    </g>
  ),
  roof: (
    <g>
      <rect x="43" y="17" width="10" height="17" rx="2" fill={berry} />
      <path d="M12 36 32 19 52 36V56H12Z" fill={sand} />
      <path d="M6 36 32 12 58 36 54 42 32 23 10 42Z" fill={berry} />
      <path d="M19 28 31 17" stroke="#ffafa3" />
      <circle cx="32" cy="42" r="9" fill={sky} />
      <path d="M32 35v14m-7-7h14" stroke={milk} strokeWidth="2.6" />
      <g transform="translate(13 14)">{shine}</g>
    </g>
  ),
  cart: (
    <g transform="rotate(-6 32 32)">
      <path d="M18 24Q15 9 27 13 40 9 35 24Z" fill={berry} />
      <path d="M27 13Q26 6 35 7" stroke="#41964a" fill="none" strokeWidth="4.3" />
      <path d="M35 23 43 9C49 1 57 9 53 16L48 25Z" fill={gold} />
      <path d="M43 11l4 4m-7 3 4 4" stroke="#b36123" />
      {cart}
    </g>
  ),
  crash: (
    <g>
      <circle cx="25" cy="27" r="19" fill={leaf} />
      <path d="M26 10Q12 26 26 44M27 10Q40 26 27 44" stroke="#2e8c52" strokeWidth="4.7" fill="none" />
      <path d="M13 35 58 28C65 59 20 69 13 35Z" fill={leaf} />
      <path d="M18 36 54 30C56 51 24 59 18 36Z" fill={berry} stroke={milk} strokeWidth="2.3" />
      <path d="M27 39l1 2m8-4v3m9-3-1 2" strokeWidth="2.67" />
      <path d="M44 16l5-8m1 12 8-3" stroke={berry} strokeWidth="4" />
    </g>
  ),
  freeze: (
    <g>
      <rect x="12" y="4" width="40" height="55" rx="6" fill={sky} />
      <path d="M15 13V9Q15 7 22 7H45" stroke={foam} fill="none" />
      <path d="M12 22h40M18 12v4m0 12v7" fill="none" />
      <g transform="translate(34 40)" stroke="white" strokeWidth="3">
        {[0, 60, 120].map((a) => (
          <path key={a} transform={'rotate(' + a + ')'} d="M0-12v24M-3-10l3 3 3-3M-3 10l3-3 3 3" fill="none" />
        ))}
      </g>
    </g>
  ),
  taxi: (
    <g transform="rotate(6 32 32)">
      <g transform="translate(27 21) scale(.69)">{kitten}</g>
      <circle cx="47" cy="18" r="9.5" fill={gold} />
      {dot(44, 16, 1.43)}
      {dot(50, 16, 1.43)}
      <ellipse cx="47" cy="20" rx="4.5" ry="1.7" fill={apricot} stroke="none" />
      {cart}
      <g transform="translate(35 34) scale(.69)">{heart}</g>
    </g>
  ),
  bounce: (
    <g>
      <path d="M14 43v11m36-11v11M32 49v10" strokeWidth="5" />
      <ellipse cx="32" cy="41" rx="26" ry="10" fill={sea} />
      <ellipse cx="32" cy="36" rx="26" ry="10" fill={gold} />
      <ellipse cx="32" cy="36" rx="19" ry="6.5" fill="#35518b" strokeWidth="2" />
      <path d="M11 35l4-3m35 0 4 3M28 44h8" stroke={berry} strokeWidth="5" />
      <path d="M26 29V17H18L32 4 46 17H38V29Z" fill={berry} />
    </g>
  ),
  ducks: (
    <g>
      <g transform="translate(23 36) scale(.94)">{duck}</g>
      <g transform="translate(48 43) scale(.63)">{duck}</g>
      {wave}
    </g>
  ),
  splash: (
    <g>
      <path
        d="M17 51C21 39-2 34 6 26 12 21 17 33 21 33 24 32 16 7 28 6 40 5 28 28 35 29 40 30 43 12 53 19 62 26 42 36 46 40 50 42 57 36 59 44Q59 50 49 53Z"
        fill={sky}
      />
      <path d="M24 49Q17 30 30 41Q34 34 40 33L38 48Z" fill={foam} stroke="none" />
      {dot(10, 14, 4, sky)}
      {dot(44, 9, 3.4, sky)}
      {wave}
      <path d="M16 57h18" stroke="#2689df" />
    </g>
  ),
  button: (
    <g>
      <path d="M5 36V44C5 60 59 60 59 44V36" fill="#465578" />
      <ellipse cx="32" cy="36" rx="27" ry="11" fill={gold} />
      <path d="M14 35 15 27C15 12 49 12 49 27L50 35C50 44 14 44 14 35Z" fill="#f43142" />
      <path d="M22 28Q23 23 30 23" stroke="#ffc2be" fill="none" strokeWidth="4" />
      <path d="M32 10V4M15 15l-5-4m39 4 5-4" stroke={apricot} strokeWidth="4.4" />
    </g>
  ),
  dig: (
    <g>
      <path d="M5 48Q2 38 14 38 28 22 44 36 56 36 59 48C57 58 7 59 5 48Z" fill={cocoa} />
      <path d="M8 32q-5-7-4-12 14-1 14 15" fill={leaf} strokeWidth="2.4" />
      <g transform="translate(34 26) rotate(-33)">
        <path d="M-14-6C-19-18-32-7-25 0-32 8-18 17-14 6H14C18 17 32 8 25 0 32-7 19-18 14-6Z" fill={gold} />
        <path d="M-7-6H7V6H-7Z" fill={berry} strokeWidth="1.7" />
        <g transform="scale(.34)">{star}</g>
      </g>
      {dot(18, 46, 2, sand)}
      {dot(42, 43, 3, sand)}
      {dot(49, 48, 1.5, sand)}
    </g>
  ),
  magic: (
    <g>
      <path d="M17 29C0 21-1 42 13 40M47 29C64 21 65 42 51 40" fill={rose} />
      <path d="M13 31C4 21 16 13 22 17 25 8 39 8 42 17 48 13 60 21 51 31L49 45Q50 56 41 54 31 63 23 54 14 56 15 45Z" fill={milk} />
      <path d="M18 35C18 18 46 18 46 35L47 41C47 56 17 56 17 41Z" fill="#ffd7de" strokeWidth="2.2" />
      <g transform="translate(32 37)">{happy}</g>
      <path d="M15 29Q19 19 32 19" stroke={berry} fill="none" strokeWidth="8" />
      <path d="M32 19Q42 18 48 28" stroke={sky} fill="none" strokeWidth="8" />
      <path d="M25 23 32 3 39 23Q32 28 25 23Z" fill={gold} />
      <path d="M29 19l6-3" stroke="#db8737" strokeWidth="2" />
      <g transform="translate(54 13)">{shine}</g>
    </g>
  ),
  combo: (
    <g>
      <path d="M6 46C-2 25 23 18 30 30L34 32Q39 28 44 32C66 31 62 57 45 53H16Q4 54 6 46Z" fill={milk} />
      <g transform="translate(22 37) scale(.9)">{kitten}</g>
      <g transform="translate(44 43) scale(.73)">{duck}</g>
      <path d="M43 21V8L55 6V18" fill="none" stroke={grape} strokeWidth="4" />
      <ellipse cx="40" cy="22" rx="5.3" ry="4.2" fill={grape} stroke="none" />
      <ellipse cx="52" cy="19" rx="5.3" ry="4.2" fill={grape} stroke="none" />
    </g>
  ),
  mud: (
    <g>
      <path d="M5 38C5 31 17 34 18 27S41 19 45 29 64 30 58 43Q57 54 42 52C27 61 2 54 5 38Z" fill="#ae613c" />
      <path d="M12 39Q14 36 20 36M43 47Q51 46 52 42" stroke="#ecad6e" fill="none" />
      <g transform="translate(32 35) rotate(24)" color="#713d2d">
        {paw}
      </g>
      <path d="M24 7C7 22 27 28 24 7ZM44 5C29 20 47 24 44 5Z" fill={cocoa} strokeWidth="2.1" />
      {dot(51, 21, 3.1, cocoa)}
    </g>
  ),
  float: (
    <g>
      <path d="M5 42Q3 53 21 48L19 58Q31 54 37 42L24 31Z" fill={rose} />
      <path d="M8 57 21 44" stroke={grape} strokeWidth="4" />
      <g transform="translate(37 26) rotate(12) scale(1.86)" strokeWidth="1.6">
        {star}
      </g>
      <g transform="translate(36 28) rotate(12) scale(.76)">{happy}</g>
      <g transform="translate(10 19)">{shine}</g>
      <g transform="translate(52 52) scale(.87)">{shine}</g>
    </g>
  ),
  whale: (
    <g>
      <path d="M44 39C47 34 45 29 43 24Q51 22 52 30 56 23 61 25Q62 34 54 36C54 59 4 64 4 39 4 15 39 13 44 39Z" fill={sky} />
      <path d="M7 43Q31 51 48 43C41 56 14 59 7 43Z" fill={milk} stroke="none" />
      <path d="M32 43Q39 42 38 51 28 53 29 46" fill={sky} strokeWidth="2.5" />
      {dot(14, 35, 2.4)}
      {dot(28, 35, 2.4)}
      <path d="M18 38q3 4 6 0" strokeWidth="2.4" fill="none" />
      <path d="M21 15Q19 6 14 9M24 16Q29 4 35 9" stroke="#2ba4eb" fill="none" strokeWidth="4.6" />
    </g>
  ),
  dream: (
    <g>
      <circle cx="33" cy="36" r="22" fill={gold} />
      <path d="M12 38Q17 53 38 55" stroke="#e6942c" fill="none" strokeWidth="4" />
      <path d="M18 20Q11 14 7 20C9 0 43-1 48 18Z" fill={grape} />
      <circle cx="8" cy="21" r="5" fill={milk} />
      <g transform="translate(31 11) scale(.44)">{star}</g>
      <rect x="14" y="16" width="38" height="9" rx="4.5" fill={milk} />
      <path d="M19 33q4 6 8 0m12 0q4 6 8 0" fill="none" />
      <path d="M17 40h4m24 0h4" stroke={rose} strokeWidth="4" />
      <ellipse cx="33" cy="41" rx="2.7" ry="3.3" fill={ink} stroke="none" />
    </g>
  ),
  farm: (
    <g>
      <path d="M23 18C12 12 22 3 29 10 31 1 41 4 40 11 50 7 52 18 43 21" fill={berry} />
      <path d="M24 49v8h-5m21-8v8h5" fill="none" strokeWidth="4" />
      <path d="M14 28C14 9 50 9 50 28Q62 52 32 52T14 28Z" fill={milk} />
      <path d="M14 33Q4 34 6 46 17 47 18 38M50 33Q60 34 58 46 47 47 46 38" fill="#ffdaad" />
      {dot(23, 28, 2.5)}
      {dot(41, 28, 2.5)}
      <ellipse cx="32" cy="39" rx="4" ry="5" fill={berry} strokeWidth="2.1" />
      <path d="M25 33 32 29 39 33 32 38Z" fill={apricot} strokeWidth="2.2" />
    </g>
  ),
  forest: (
    <g>
      <path d="M21 32Q8 59 32 58T43 32Z" fill={sand} />
      <path d="M5 30C5 18 19 6 32 6S59 18 59 30C59 42 5 42 5 30Z" fill={berry} />
      {dot(31, 19, 7, milk)}
      {dot(14, 27, 4, milk)}
      {dot(48, 26, 4.7, milk)}
      <g transform="translate(32 46) scale(.76)">{happy}</g>
    </g>
  ),
  beach: (
    <g>
      <path d="M15 9 5 52M11 22h10M9 34h10M6 45h10M20 14l-3 39" fill="none" strokeWidth="4" />
      <path d="M12 14Q23 2 33 20C40 35 39 39 55 36L59 48C26 55 34 19 17 25Z" fill={gold} />
      <path d="M14 14C37 1 29 44 55 36" stroke={berry} strokeWidth="5" fill="none" />
      <path d="M7 52Q13 58 21 52 32 58 42 52 50 58 58 52" stroke="#2689df" fill="none" strokeWidth="5" />
      {dot(51, 23, 4, sky)}
      {dot(58, 30, 2.7, sky)}
    </g>
  ),
  carnival: (
    <g>
      <path d="M15 34V9h12" fill="none" />
      <path d="M15 9 27 5V15Z" fill={gold} />
      <path d="M13 38V21Q20 19 23 28H37L42 22M37 18l10 8" fill="none" strokeWidth="4" />
      <rect x="7" y="30" width="49" height="21" rx="10" fill={berry} />
      <path d="M14 37h15" stroke="#ffafa3" fill="none" />
      {dot(48, 37, 4, milk)}
      <rect x="4" y="43" width="56" height="11" rx="5.5" fill="#635480" />
      <path d="M11 47h18" stroke="#b8afdb" strokeWidth="2" />
      <g transform="translate(53 16)">{shine}</g>
    </g>
  ),
  winter: (
    <g>
      <path d="M19 44 6 32m2 3 1-7m36 16 13-13-1 7" stroke={cocoa} strokeWidth="4.2" fill="none" />
      <ellipse cx="32" cy="45" rx="18" ry="14" fill={milk} />
      <circle cx="32" cy="24" r="14" fill={milk} />
      <path d="M17 35Q32 39 47 35V41L42 42 49 49 44 53 35 43Q26 44 17 41Z" fill={berry} />
      {dot(26, 23, 2.2)}
      {dot(38, 23, 2.2)}
      {dot(32, 49, 2)}
      <path d="M30 27 42 29 31 32Z" fill={apricot} strokeWidth="1.8" />
      <path d="M22 17V6H41V17M16 17H47" fill={grape} />
    </g>
  ),
  dino: (
    <g>
      <path d="M20 25Q8 17 19 14 12 4 25 10 30 0 37 9L40 19" fill={apricot} />
      <path d="M15 42V25C15 7 46 5 46 20Q60 29 48 38L39 39 37 46Z" fill={leaf} />
      {dot(29, 22, 3)}
      {dot(42, 22, 2.3)}
      <path d="M39 32q3 4 6 0" fill="none" strokeWidth="2.3" />
      <path d="M9 34 20 40 25 33 33 41 42 37 46 41 55 34C56 65 8 65 9 34Z" fill={milk} />
      {dot(22, 48, 3.9, sea)}
      {dot(40, 47, 3, sea)}
    </g>
  )
};

export function FindArt({ id }: { id: Find }) {
  return (
    <svg
      className="find-art"
      width="100%"
      height="100%"
      viewBox="0 0 64 64"
      aria-hidden="true"
      fill="none"
      stroke={ink}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {pictures[id]}
    </svg>
  );
}

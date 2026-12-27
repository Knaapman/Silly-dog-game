import type { ParkEventId } from '../game/play/park-rounds';

const ink = '#253761';
function Eyes({ y = 22 }: { y?: number }) {
  return <g fill={ink} stroke="none"><circle cx="18" cy={y} r="2" /><circle cx="30" cy={y} r="2" /></g>;
}

// Use the same silhouettes on the map and its continue buttons, even on
// devices where emoji have different colours or are unavailable offline.
function Picture({ id }: { id: ParkEventId }) {
  switch (id) {
    case 'hat':
      return <>
        <path fill="#f3a156" d="M12 30L15 14Q16 10 21 12L27 12Q33 9 34 15L37 30Z" />
        <path fill="#ff594c" d="M13 21Q24 24 35 21L36 27Q25 32 12 27Z" />
        <ellipse fill="#ffbc5f" cx="24" cy="31" rx="19" ry="5" />
      </>;
    case 'ice':
      return <>
        <path fill="#ffbb68" d="M14 24L24 43L34 24Z" />
        <circle cx="24" cy="15" r="9" fill="#ff7a96" />
        <circle cx="17" cy="23" r="8" fill="#fff3cd" />
        <circle cx="31" cy="23" r="8" fill="#80dfd2" />
        <path d="M15 22h1m13 3h1m2-5h1" />
      </>;
    case 'bear':
      return <>
        <g fill="#e69f60">
          <circle cx="13" cy="14" r="7" /><circle cx="35" cy="14" r="7" />
          <ellipse cx="24" cy="26" rx="16" ry="14" />
        </g>
        <Eyes y={24} /><ellipse fill="#ffe5ae" stroke="none" cx="24" cy="31" rx="8" ry="6" />
        <path d="M22 29h4l-2 2Z" fill={ink} />
      </>;
    case 'bridge':
      return <>
        <path d="M7 32Q12 28 18 32T30 32T41 32M11 38H37" stroke="#1b9cc5" />
        <path d="M6 22Q24 8 42 22V28Q24 16 6 28Z" fill="#f4a348" />
        <path d="M11 15V29M37 15V29" strokeWidth="4" />
      </>;
    case 'crab':
      return <>
        <g fill="#ff7051">
          <path d="M10 26Q3 23 7 15L11 19L15 14Q20 23 10 26ZM38 26Q45 23 41 15L37 19L33 14Q28 23 38 26Z" />
          <path d="M7 31L15 28M11 37L17 32M41 31L33 28M37 37L31 32" />
          <ellipse cx="24" cy="28" rx="13" ry="9" />
        </g>
        <Eyes y={26} /><path d="M21 31q3 3 6 0" />
      </>;
    case 'balloons':
      return <>
        <path d="M15 21q0 12 11 19M33 21q-1 13-7 19M24 24l2 16" fill="none" />
        <ellipse cx="14" cy="20" rx="8" ry="10" fill="#4fcff3" />
        <ellipse cx="34" cy="20" rx="8" ry="10" fill="#ffac2d" />
        <ellipse cx="24" cy="16" rx="9" ry="11" fill="#ff6280" />
        <path d="M20 14l2-3" stroke="white" />
      </>;
    case 'lights':
      return <>
        <path fill="#95ecff" d="M24 24C3 8 1 36 24 29C47 36 45 8 24 24Z" />
        <path d="M24 17L17 9M24 17L31 9" />
        <ellipse cx="24" cy="29" rx="8" ry="11" fill="#ffdf29" />
        <circle cx="24" cy="20" r="8" fill="#405177" />
        <path stroke="white" d="M21 19v1m6-1v1" />
      </>;
    case 'cloud':
      return <>
        <path stroke="#ff5c84" strokeWidth="5" fill="none" d="M10 27a14 14 0 0 1 28 0" />
        <path stroke="#f8bc38" strokeWidth="4" fill="none" d="M14 27a10 10 0 0 1 20 0" />
        <path d="M13 36Q2 33 10 24Q13 21 18 23Q24 14 31 23Q43 21 41 31Q40 36 34 36Z" fill="white" />
        <Eyes y={29} />
      </>;
    case 'dino':
      return <>
        <path d="M12 20L8 10L19 12L24 5L30 12L40 10L36 20Z" fill="#ff864a" />
        <rect x="9" y="13" rx="13" width="30" height="26" fill="#61d6a1" />
        <Eyes /><rect x="10" y="27" width="28" height="12" rx="6" fill="#d2f39a" />
        <path d="M19 32h1m8 0h1" />
      </>;
    case 'chick':
    case 'penguin':
      return <>
        <path fill={id === 'chick' ? '#ffd447' : '#344e75'} d="M8 27C8 3 40 3 40 27Q40 39 24 39Q8 39 8 27Z" />
        {id === 'penguin' ? <path fill="white" stroke="none" d="M11 27Q11 11 24 19Q37 11 37 27Q37 37 24 37Q11 37 11 27Z" />
          : <path d="M20 12L18 7M24 12L25 6M28 13L32 9" />}
        <Eyes y={24} /><path fill="#ff9141" d="M18 29L24 26L30 29L24 34Z" />
      </>;
  }
}

export function RoundPicture({ id }: { id: ParkEventId }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" stroke={ink} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="24" cy="24" r="22.5" fill="#fff7d1" />
      <Picture id={id} />
    </svg>
  );
}

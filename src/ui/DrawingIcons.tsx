import { paints } from '../game/drawing/sketch';

export const menu = [
  'red', 'gold', 'green', 'blue', 'purple', 'pink', 'white', 'black',
  'brush', 'size', 'eraser', 'fill', 'body', 'heart', 'eye', 'ear',
  'leg', 'wing', 'tail', 'mirror', 'undo', 'redo', 'blank', 'paper',
  'exit', 'magic', 'gallery', 'life'
] as const;
export type Choice = typeof menu[number];
export const titles: Record<Choice, string> = {
  red: 'Rood', gold: 'Geel', green: 'Groen', blue: 'Blauw', purple: 'Paars', pink: 'Roze', white: 'Wit', black: 'Zwart',
  brush: 'Penseel', size: 'Penseeldikte', eraser: 'Gum', fill: 'Vul met kleur', body: 'Lijfje', heart: 'Hartje',
  eye: 'Ogen', ear: 'Oor', leg: 'Pootje', wing: 'Vleugel', tail: 'Staart', mirror: 'Spiegel',
  undo: 'Ongedaan maken', redo: 'Opnieuw doen', blank: 'Nieuw vel', paper: 'Naar je tekening',
  exit: 'Terug naar het clubhuis', magic: 'Tover een vriendje', gallery: 'Mijn vriendjes', life: 'Kom tot leven!'
};

const star = 'M20 3L25 14L37 15L28 24L30 36L20 30L9 36L12 24L3 15L15 14Z';
export function DrawingIcon({ id, width = 1, color = 4 }: { id: Choice; width?: number; color?: number }) {
  const index = menu.indexOf(id);
  const paint = paints[color], ink = '#26375c', gold = '#ffcb2c';
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke={ink} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      {index < 8 && <>
        <circle cx="20" cy="21" r="15" fill={paints[index + 1]} stroke="#00000022" />
        <path d="M10 19Q11 12 18 11" stroke="#ffffffa0" strokeWidth="4" />
      </>}
      {id === 'brush' && <>
        <path d="M14 24L30 5Q37 1 36 8L19 28Z" fill="#ffb940" />
        <path d="M17 20L23 25L19 30L13 24Z" fill="#c6e8ed" />
        <path d="M12 23C2 25 12 31 4 35Q22 38 20 29Z" fill={paint} />
      </>}
      {id === 'size' && [3, 5, 8].map((r, i) =>
        <circle key={i} cx={[5.5, 15, 30][i]} cy="21" r={r} fill={i === width ? paint : '#d8e6e9'} strokeWidth={i === width ? 2.2 : 1.4} />)}
      {id === 'eraser' && <>
        <path d="M4 23L23 4L36 17L18 35H15Z" fill="#ff729e" />
        <path d="M4 23L11 16L24 29L18 35H15Z" fill="#fff5c6" />
        <path d="M17 35H35" />
      </>}
      {id === 'fill' && <>
        <path d="M3 19L18 4L32 18L17 33Z" fill="#a5deed" />
        <path d="M4 19H31L17 33Z" fill={paint} />
        <path d="M8 5L17 14" strokeWidth="4" />
        <path d="M33 22Q43 36 33 36Q24 36 33 22" fill={paint} />
      </>}
      {id === 'body' && <ellipse cx="20" cy="21" rx="16" ry="13" fill={paint} />}
      {id === 'heart' && <path d="M20 35C-14 17 10-5 20 11C30-5 54 17 20 35Z" fill="#ff5c80" />}
      {id === 'eye' && [11.5, 28.5].map(x => <g key={x}>
        <ellipse cx={x} cy="20" rx="8.3" ry="11" fill="white" />
        <ellipse cx={x} cy="21" rx="4" ry="6" fill={ink} />
        <circle cx={x - 1} cy="18" r="2" fill="white" stroke="none" />
      </g>)}
      {id === 'ear' && <g transform="rotate(-16 20 20)">
        <ellipse cx="20" cy="20" rx="9" ry="17" fill="#ffb54d" /><ellipse cx="20" cy="21" rx="5" ry="11" fill="#ff7191" stroke="none" />
      </g>}
      {id === 'leg' && <path d="M17 23Q12 4 24 4Q33 4 29 28Q29 36 18 36Q1 35 7 28Q9 23 17 23Z" fill="#ffba58" />}
      {id === 'wing' && <path d="M34 30Q17 39 12 31Q9 28 17 26Q3 25 5 18Q6 16 15 18Q1 8 7 5Q15 1 34 22Z" fill="#67d6fb" />}
      {id === 'tail' && <>
        <path d="M33 32Q8 38 13 12" strokeWidth="10" />
        <path d="M33 32Q8 38 13 12" stroke="#fa9957" strokeWidth="5.5" />
        <circle cx="13" cy="10" r="7" fill="#f65a5d" />
      </>}
      {id === 'mirror' && <>
        <path d="M20 3V37" strokeDasharray="3 4" />
        <path d="M4 27L14 10V30Z" fill="#3ec3c7" /><path d="M36 27L26 10V30Z" fill="#ff698f" />
      </>}
      {(id === 'undo' || id === 'redo') && <g transform={id === 'redo' ? 'translate(40 0) scale(-1 1)' : ''}>
        <path d="M4 17L16 6V13Q34 10 36 31Q29 19 16 22V29Z" fill="#2bb7b3" />
      </g>}
      {id === 'blank' && <><path d="M9 4H24L32 12V36H9Z" fill="white" /><path d="M24 4V12H32M15 23H26M20.5 17.5V28" /></>}
      {id === 'paper' && <><path d="M5 7H35V33H5Z" fill="#fff3c9" /><path d="M10 27L16 18L21 23L26 16L31 27Z" fill="#75d16d"/><circle cx="14" cy="13" r="3" fill={gold} stroke="none" /></>}
      {id === 'exit' && <><path d="M12 5H31V35H12" fill="#ed9674" /><path d="M21 20H3M10 13L3 20L10 27" strokeWidth="4" /></>}
      {id === 'magic' && <>
        <path d="M5 32L24 12L29 17L10 37Z" fill="#9059e3" />
        <path d={star} fill={gold} transform="translate(14 0) scale(.62)" strokeWidth="3.3" />
        <path d="M7 9H15M11 5V13M27 29H35M31 25V33" stroke="#e69217" />
      </>}
      {id === 'gallery' && <><path d="M4 6Q14 3 20 9Q26 3 36 6V33Q28 30 20 35Q12 30 4 33Z" fill="#9fe7fb" /><path d="M20 9V35M9 13H14M9 18H14M25 13H31M25 18H31" /></>}
      {id === 'life' && <>
        <path d={star} fill="#ffdf30" stroke="#b8690b" />
        <path d="M15 18V21M25 18V21M17 24Q20 27 23 24" />
      </>}
    </svg>
  );
}

import { finishedStory, stories, type Story, useStories } from '../game/quests/StoryProgress';
import { cups, useClub } from '../game/play/club-rewards';

export function useStoryCards() {
  const progress = useStories();
  const earned = useClub(s => cups.filter(cup => s.cabinet.includes(cup)).length);
  function card(id: Story, title: string, route: string) {
    const p = progress[id];
    const done = finishedStory(id, p);
    const step = stories[id][p.stage] ?? stories[id][0];
    const count = step.spots.filter((_, i) => p.mask & (1 << i)).length;
    const extra = step.spots.length > 1 ? ' · ' + count + '/' + step.spots.length : '';
    return {
      id, title, done, hint: step.hint,
      route: done ? 'Nog eens spelen' : p.stage || id === progress.active ? 'Ga verder · ' + (p.stage + 1) + '/' + stories[id].length + extra : route
    };
  }
  const { active } = progress;
  const pause = { id: 'pause', title: 'Even pauze', hint: 'Je kunt straks verder spelen.', route: 'Verhaal bewaren', done: false } as const;
  return [
    card('story1', 'Feest voor Beer', 'Buurt → Boerderij → Buurt'),
    card('story2', 'De vlieger', 'Bouwplaats → Bos → Baai'),
    { id: 'club', title: 'Ons clubhuis', hint: 'Tekenen, film kijken of links naar de opvang.', route: 'De buurt · ' + earned + '/' + cups.length + ' bekers', done: false } as const,
    ...(active && !finishedStory(active, progress[active]) ? [pause] : [])
  ];
}

export function StoryCard({ id }: { id: Story | 'club' | 'pause' }) {
  return (
    <svg viewBox="0 0 180 78" aria-hidden="true">
      <path d="M0 22q6-10 15-6q10-19 22 0q13-2 16 6M123 36q2-9 13-7q13-19 24 0q15-1 16 7" fill="#fffdf2" />
      <path d="M0 78V67Q90 37 180 64V78" fill="#89d96b" />
      {id === 'club' ? (
        <g strokeLinejoin="round">
          <path d="M10 69L25 20L40 69" fill="none" stroke="#985036" strokeWidth="5" strokeLinecap="round" />
          <rect x="5" y="27" width="40" height="31" rx="4" fill="#fffdf3" stroke="#db8e48" strokeWidth="3" />
          <path d="M14 37Q8 23 22 35H29Q43 23 36 38Q42 55 25 54Q8 55 14 37" fill="#12bda3" />
          {[20, 30].map(x => <circle key={x} cx={x} cy="43" r="2.6" fill="#342547" />)}
          <path d="M141 69L155 50L169 69" stroke="#342547" strokeWidth="5" fill="none" strokeLinecap="round" />
          {[147, 164].map(x => <circle key={x} cx={x} cy="29" r="8" fill="#f25758" stroke="#342547" strokeWidth="3" />)}
          <rect x="136" y="36" width="39" height="23" rx="5" fill="#087e89" />
          <path d="M151 40L164 47L151 54Z" fill="#fffdf2" />
          <path d="M52 67V34L90 10L128 34V67Z" fill="#ffd46a" stroke="#985036" strokeWidth="4" />
          <path d="M43 39L90 8L137 39" stroke="#eb5247" strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M76 69V51a14 14 0 0 1 28 0V69" fill="#047f87" />
          <circle cx="97" cy="55" r="2" fill="#ffda40" />
          <path d="M60 44h10v12H60zM110 44h10v12h-10z" fill="#62d3f0" stroke="white" strokeWidth="3" />
          <path d="M90 33q-15-9-7-13q5-2 7 3q2-5 7-3q8 4-7 13" fill="#f95365" />
        </g>
      ) : id === 'story1' ? (
        <g>
          <circle cx="79" cy="43" r="30" fill="#bf6a35" />
          {[56, 102].map(x => <circle key={x} cx={x} cy="23" r="9" stroke="#bf6a35" strokeWidth="6" fill="#ffbc88" />)}
          {[68, 90].map(x => <circle key={x} cx={x} cy="38" r="3.3" fill="#432647" />)}
          <ellipse cx="79" cy="51" rx="14" ry="11" fill="#ffe1ae" />
          <path d="M73 45Q79 42 85 45Q79 57 73 45" fill="#432647" />
          <path d="M63 20L80 2L95 20" fill="#ff5078" />
          <circle cx="80" cy="5" r="4" fill="#ffec6e" />
          <rect x="98" y="52" width="38" height="19" rx="5" fill="#f95178" />
          <path d="M100 54h34" stroke="white" strokeWidth="7" strokeLinecap="round" />
          {[110, 124].map(x => <g key={x}><path d={'M' + x + ' 51v-9'} stroke="#02a396" strokeWidth="5" /><ellipse cx={x} cy="37" rx="3.5" ry="5" fill="#ffab23" /></g>)}
        </g>
      ) : id === 'story2' ? (
        <g>
          <path d="M42 61Q41 36 65 61T95 51" fill="none" stroke="#624e75" strokeWidth="3" />
          <path d="M46 40L68 62L46 58L68 42Z" fill="#fd5d63" />
          <path d="M71 23L108 3L129 27L94 56Z" fill="#ff565d" stroke="#fff9cd" strokeWidth="4" />
          <path d="M71 23L108 3L101 25L129 27L94 56L101 25Z" fill="#ffdb39" />
          <circle cx="92" cy="22" r="3" fill="#331c41" /><circle cx="111" cy="26" r="3" fill="#331c41" />
          <path d="M93 32q5 9 13 3" fill="none" stroke="#331c41" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : <path d="M76 20v38m28-38v38" stroke="#135a85" strokeWidth="14" strokeLinecap="round" />}
    </svg>
  );
}

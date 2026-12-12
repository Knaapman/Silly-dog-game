import { useId } from 'react';

// Small illustrated landmarks. Keep the centre readable when a destination is
// clipped to a square button, with the landscape continuing into the margins.
const cream = '#fff8dc';
const ink = '#362c4c';
const accent = '#ffca41';

function Cloud({ x, y, r = 1, color = '#fffef1' }: { x: number; y: number; r?: number; color?: string }) {
  return (
    <path
      fill={color}
      transform={`translate(${x} ${y}) scale(${r})`}
      d="M-26 0C-31 -5 -24 -11 -17 -10C-16 -23 2 -26 7 -15Q18 -17 19 -8C32 -7 33 0 25 0Z"
    />
  );
}

function Star({ x, y, r = 1 }: { x: number; y: number; r?: number }) {
  return <path fill={cream} transform={`translate(${x} ${y}) scale(${r})`} d="M0 -8Q.9 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8" />;
}

function Pine({ x, y, r = 1, snow = false }: { x: number; y: number; r?: number; snow?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <path d="M-2 0L-3 -18H3L2 0" fill="#894e43" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(0 ${-i * 9}) scale(${1 - i * 0.15})`}>
          <path
            d="M-13 -6L-1 -31Q0 -33 1 -31L13 -6Q11 -2 -1 -3Q-11 -3 -13 -6Z"
            fill={snow ? '#2a6087' : ['#146b68', '#158377', '#27976d'][i]}
          />
          <path
            d="M-12 -9L-1 -31Q0 -33 1 -31L10 -13Q7 -9 3 -12Q-1 -4 -6 -9Q-10 -6 -12 -9Z"
            fill={snow ? '#efffff' : ['#238b68', '#36aa69', '#7acd5b'][i]}
          />
        </g>
      ))}
    </g>
  );
}

function Day({ water = false }: { water?: boolean }) {
  return (
    <>
      <circle cx="124" cy="21" r="13" fill="#ffe36b" />
      <Cloud x={19} y={31} r={0.92} />
      <Cloud x={144} y={35} r={0.74} />
      <path fill="#66c9ac" d="M-8 51Q20 21 55 54Q73 27 96 53Q124 31 164 50V72H-8" />
      <path fill="#8bd959" d="M-8 49Q32 37 81 59Q122 38 164 54V94H-8" />
      {water ? (
        <>
          <path d="M0 56H156V90H0" fill="#1eaddf" />
          <path d="M0 62Q50 55 94 64T158 62V90H0" fill="#39d8de" />
          <path stroke={cream} strokeWidth="2" d="M11 68h14m-7 6h21m79-9h19m-11 5h24M50 85h21m34-4h18" />
        </>
      ) : (
        <>
          <path fill="#56bb61" d="M0 66Q38 49 94 64T156 58V90H0" />
          <path fill="#aee456" d="M0 78Q85 51 156 78V90H0" />
          <path fill="#79cf42" d="M0 73Q50 77 94 88Q120 75 156 71V90H0" />
          <path stroke="#389852" strokeWidth="2.5" d="M13 78l-3 -4m6 3l2 -6m111 14l-2 -5m5 5l3 -4M31 87l-1 -3m4 3l2 -4" />
        </>
      )}
    </>
  );
}

function Home() {
  return (
    <>
      <Pine x={33} y={71} r={1.08} />
      <Pine x={119} y={69} r={0.85} />
      <path fill="#f3b26e" d="M63 91Q78 85 72 65H85Q84 82 104 91" />
      <path fill="#ffdb8d" d="M69 91Q80 82 75 67H83Q84 81 98 91" />
      <ellipse cx="79" cy="68" rx="39" ry="5" fill="#468940" opacity=".55" />
      <path fill="#d56449" d="M92 34V15H104V43" />
      <rect x="90" y="12" width="16" height="6" rx="2" fill="#adeded" />
      <path fill="#ffd675" d="M46 41L77 17L111 38V68H46" />
      <path fill="#ffeba8" d="M46 41L77 17L85 24V65H46" />
      <path d="M40 43L74 14Q77 11 80 14L116 43" fill="none" stroke="#ad423d" strokeWidth="9" strokeLinejoin="round" />
      <path d="M40 40L74 11Q77 8 80 11L116 40" fill="none" stroke="#ff6152" strokeWidth="8" strokeLinejoin="round" />
      <circle cx="77" cy="31" r="7" stroke={cream} strokeWidth="3" fill="#3baaaa" />
      <path d="M77 26V36M72 31H82" stroke="#fffbce" strokeWidth="1.8" />
      <path d="M68 68V51C68 39 86 39 86 51V68" fill="#218c8a" stroke={cream} strokeWidth="3" />
      <circle cx="81" cy="58" r="1.8" fill={accent} />
      {[52, 92].map((x) => (
        <g key={x}>
          <rect x={x} y={44} width="12" height="14" rx="2" stroke={cream} strokeWidth="2" fill="#76d4dc" />
          <path d={`M${x + 6} 45v12m-5 -6h10`} stroke={cream} strokeWidth="1.6" />
          <rect x={x - 1} y={58} width="14" height="4" rx="2" fill="#ec7652" />
        </g>
      ))}
      <rect x="64" y="67" width="26" height="5" rx="2" fill="#d58c59" />
      <path d="M24 72Q23 62 34 62C34 50 51 54 51 62Q63 61 63 72ZM100 72Q98 62 107 63Q116 48 124 64Q134 64 131 72Z" fill="#379e51" />
      {[34, 43, 51, 110, 118, 124].map((x) => (
        <circle key={x} cx={x} cy={62 + (x % 7)} r="2.3" fill={x % 2 ? '#ff88a4' : '#ffe64c'} />
      ))}
    </>
  );
}

function Yard() {
  return (
    <>
      <Pine x={18} y={65} r={1.16} />
      <Pine x={137} y={66} r={0.92} />
      <path d="M0 68Q30 53 89 60Q153 57 156 71V91H0Z" fill="#efb15e" />
      <path d="M-5 80Q57 48 164 72V91H-5" fill="#ffda88" />
      <ellipse cx="76" cy="74" rx="60" ry="7" fill="#d48647" />
      <path d="M28 22L57 7L114 21M101 26V37" fill="none" stroke={ink} strokeWidth="2.8" />
      <path d="M49 66L63 57L50 48L64 39" stroke="#df7023" strokeWidth="5" fill="none" />
      <path d="M49 68V24M65 68V24" stroke={accent} strokeWidth="6" />
      <rect x="36" y="64" width="42" height="9" rx="3" fill="#43517c" />
      <path d="M41 69H71" stroke="#839cc4" strokeDasharray="2 6" strokeWidth="3.5" />
      <rect x="26" y="20" width="90" height="9" rx="3" fill="#ed752e" />
      <rect x="26" y="18" width="90" height="7" rx="3" fill="#ffcd33" />
      <path d="M44 21H106" stroke={cream} strokeWidth="2.4" strokeDasharray="12 6" />
      <rect x="25" y="22" width="15" height="12" rx="3" fill="#51456e" />
      <rect x="43" y="16" width="29" height="25" rx="5" fill="#fff19e" />
      <rect x="46" y="19" width="23" height="18" rx="4" fill="#2587a1" />
      <path d="M50 29L56 23M57 32L65 24" strokeWidth="3.5" stroke="#64e6ff" />
      <path d="M89 41L94 35H108L113 41V44H89Z" fill="#fb4250" />
      <path d="M92 44H110" stroke={ink} strokeWidth="2.7" />
      <g transform="rotate(5 101 55)">
        <rect x="89" y="47" width="24" height="16" rx="3" fill="#04bdae" />
        <path d="M93 50H108" stroke="#78fff3" strokeWidth="2" />
        <path d="M95 55h.1m11 0h.1" stroke={ink} strokeWidth="3.1" />
        <path d="M99 57Q101 60 103 57" fill="none" stroke={ink} strokeWidth="1.7" />
      </g>
      <rect x="86" y="67" width="28" height="10" rx="2" fill="#3089e2" />
      <rect x="111" y="62" width="23" height="14" rx="2" fill="#ed4250" />
      <rect x="111" y="62" width="23" height="4" rx="2" fill="#ff9881" />
      <path d="M16 77L23 55Q25 51 27 55L34 77Z" fill="#ff5734" />
      <path d="M22 63H28L30 69H20Z" fill={cream} />
      <path d="M14 78H36" stroke={ink} strokeWidth="4" />
      <Star x={120} y={48} />
      <Star x={81} y={49} r={0.76} />
    </>
  );
}

function Farm() {
  return (
    <>
      <path fill="#ffbc46" d="M0 61Q60 43 156 69V91H0" />
      <path stroke="#ffe182" strokeWidth="4" d="M-9 88L58 61M26 94L69 63M70 95L81 64M113 94L93 62M157 92L103 62" />
      <path fill="#b5dbde" d="M90 69V29C90 9 121 9 121 29V69" />
      <path fill="#679bb4" d="M110 19Q121 18 121 29V69H110Z" />
      <path d="M87 31C87 7 124 7 124 31Z" fill="#467195" />
      <path d="M112 39h9m-9 13h9" stroke="#e4f8e9" strokeWidth="3" />
      <path fill="#db423e" d="M39 69V42L49 22L72 11L94 22L103 43V69" />
      <path stroke="#af3834" strokeWidth="4" d="M47 42v26M55 42v26M94 42v26M86 42v26" />
      <path fill="none" d="M34 43L46 21L72 10L97 21L108 43M40 42H103" stroke={cream} strokeWidth="5.5" />
      <rect x="61" y="41" width="22" height="28" fill="#ae443b" stroke={cream} strokeWidth="3.5" />
      <path d="M61 42L83 68M61 68L83 42" stroke={cream} strokeWidth="3" />
      <rect x="65" y="23" width="13" height="11" rx="1" stroke={cream} strokeWidth="3" fill="#514055" />
      <path d="M0 74H49M7 67v15m15-15v15m15-15v15M118 74h42M124 67v15m13-15v15m13-15v15" stroke="#fef5d0" strokeWidth="4" />
      <path d="M108 60Q107 54 111 56Q116 52 116 60" fill="#ef4d4a" />
      <path d="M100 67Q105 67 106 62C108 55 117 58 116 66C123 66 122 73 127 66Q127 80 114 80Q100 80 100 67" fill="#fffdf3" />
      <path d="M106 62l-8 4 8 2" fill="#ff7c25" />
      <circle cx={110} cy={63} r={1.8} fill={ink} />
    </>
  );
}

function Forest() {
  return (
    <>
      <Pine x={19} y={71} r={1.65} />
      <Pine x={44} y={71} r={1.16} />
      <Pine x={117} y={68} r={1.19} />
      <Pine x={142} y={79} r={1.79} />
      <ellipse cx="75" cy="73" rx="26" ry="5" fill="#63ab38" />
      <path d="M61 70Q70 58 66 40L87 41Q85 55 93 69Q79 80 61 70" fill="#f0bd83" />
      <path d="M62 69Q69 57 66 47L82 46Q79 57 84 70Q76 74 62 69" fill="#fff1cd" />
      <path d="M42 39C45 25 62 9 77 10C94 9 109 26 111 39Q109 50 76 48Q40 48 42 39" fill="#c9343c" />
      <path d="M42 38C46 24 61 8 77 8Q98 8 107 35Q95 45 42 38" fill="#ff5344" />
      <ellipse cx="73" cy="20" rx="9" ry="6" fill={cream} transform="rotate(-14 73 20)" />
      <ellipse cx="54" cy="32" rx="6" ry="4.5" fill={cream} transform="rotate(-30 54 32)" />
      <ellipse cx="94" cy="29" rx="6.5" ry="4.7" fill={cream} transform="rotate(32 94 29)" />
      <circle cx="67" cy="58" r="2.4" fill={ink} />
      <circle cx="83" cy="58" r="2.4" fill={ink} />
      <path d="M72 62Q76 66 79 62" fill="none" stroke={ink} strokeWidth="2" />
      <path d="M108 78l3 -20" stroke={cream} strokeWidth="9" />
      <path d="M96 60Q111 31 125 64Q106 69 96 60" fill="#ff984b" />
      <circle fill={cream} cx="110" cy="55" r="3" />
      <path d="M0 90V75Q13 63 30 80Q49 72 63 90M156 90V74Q130 59 112 90" fill="#248b4e" />
      <Star x={32} y={51} r={0.75} />
      <Star x={112} y={28} />
    </>
  );
}

function Beach() {
  return (
    <>
      <path d="M0 64Q24 53 53 64Q78 75 156 84V90H0Z" fill="#f8c46b" />
      <path d="M0 69Q33 61 64 75Q98 89 156 88V90H0" fill="#ffe38d" />
      <path d="M22 75Q34 52 26 33" fill="none" stroke="#a6633d" strokeWidth="5" />
      <path
        d="M26 36Q12 34 5 49Q1 35 17 30Q5 28 1 34Q8 19 24 26Q22 15 13 13Q26 10 29 24Q43 10 50 23Q36 21 33 29Q54 22 53 39Q40 31 31 35Q39 39 36 52Z"
        fill="#16965d"
      />
      <path d="M53 68V31H80M80 31v36M53 44h20M53 55h20" stroke="#176c87" strokeWidth="5" fill="none" />
      <path d="M50 30V13M80 30V13M50 21H80" stroke={cream} strokeWidth="4" />
      <path d="M45 32h39c26 0 26 17 -1 17C48 49 57 72 110 72" fill="none" stroke="#e0662a" strokeWidth="15" />
      <path d="M45 29h39c26 0 26 17 -1 17C48 46 57 69 110 69" fill="none" stroke="#ffbd2b" strokeWidth="14" />
      <path d="M45 26h39c26 0 26 17 -1 17C48 43 57 66 110 66" fill="none" stroke="#fff598" strokeWidth="3" />
      <path
        d="M91 76C78 66 104 62 107 70Q105 58 96 53C111 50 117 60 117 65Q125 48 139 56Q127 59 126 67Q138 62 145 71Q120 79 91 76"
        fill="#eaffff"
      />
      <circle cx={123} cy={50} r={4} fill={cream} />
      <circle cx={147} cy={60} r={2.5} fill="#fff" />
    </>
  );
}

function Carnival() {
  return (
    <>
      <Cloud x={11} y={30} color="#fcd9b6" />
      <Cloud x={148} y={26} color="#fce6d0" />
      <path fill="#b3649b" d="M0 67V37L15 53L32 44L54 64L76 54L109 64L126 47L138 58L156 43V86H0" />
      <path fill="#784c90" d="M0 70Q81 54 156 68V90H0" />
      <path d="M37 85H120M50 84L78 37L106 84" stroke="#723477" strokeWidth="8" fill="none" />
      <path d="M50 81L78 37L106 81" stroke="#fff0ae" strokeWidth="5" fill="none" />
      <circle cx={78} cy={37} r={29} stroke="#75317d" strokeWidth="5" fill="none" />
      <circle cx={78} cy={37} r={29} stroke={cream} strokeWidth="2.5" fill="none" />
      {Array.from({ length: 8 }, (_, i) => {
        const x = 78 + 29 * Math.sin((i * Math.PI) / 4),
          y = 37 - 29 * Math.cos((i * Math.PI) / 4);
        return (
          <g key={i}>
            <path stroke="#fff0b5" strokeWidth="2" d={`M78 37L${x} ${y}`} />
            <rect
              x={x - 6.5}
              y={y - 4.5}
              width="13"
              height="13"
              rx="4"
              fill={['#fd4d6c', '#32d3dc', '#ffd030', '#8a61ff'][i % 4]}
              stroke="#6e397b"
              strokeWidth="1.5"
            />
            <rect x={x - 4.5} y={y - 2} width="9" height="5" rx="2" fill="#fffcd4" />
          </g>
        );
      })}
      <circle cx={78} cy={37} r={8} fill="#ff5c67" stroke="#fcf1c1" strokeWidth="3" />
      {[11, 144].map((x) => (
        <g key={x} transform={`translate(${x},73)`}>
          <path fill="#ff5572" d="M-22 8V-10L0 -29L22 -10V8" />
          <path fill="#fff6da" d="M-8 8V-10L0 -29L8 -10V8" />
          <path d="M0 -29V-44L13 -39L0 -34" fill={accent} />
        </g>
      ))}
      <Star x={29} y={18} />
      <Star x={122} y={27} r={0.8} />
    </>
  );
}

function Winter() {
  return (
    <>
      <Cloud x={10} y={43} />
      <Cloud x={147} y={49} />
      <path d="M0 64L32 34L56 52L97 7L139 60L151 38L164 70Z" fill="#5f92da" />
      <path d="M49 60L97 7L85 62" fill="#97cef3" />
      <path d="M69 38L97 7L120 37L102 27L96 36L88 26L81 37" fill="#fff" />
      <path d="M0 65Q71 46 156 66V90H0" fill="#b6def9" />
      <path d="M0 70Q114 53 156 78V90H0" fill="#f8fdff" />
      <Pine x={124} y={69} r={0.94} snow />
      <Pine x={140} y={79} r={1.25} snow />
      <Pine x={20} y={71} r={1.4} snow />
      <Pine x={35} y={77} r={1.05} snow />
      <ellipse cx={72} cy={82} rx={25} ry={4.5} fill="#b8daf8" />
      <path d="M48 54L32 44M92 55L108 42" stroke="#6c4740" strokeWidth="4" />
      <circle cx={71} cy={61} r={21} fill="white" />
      <circle cx={71} cy={34} r={15} fill="#fff" />
      <path stroke="#f14557" strokeWidth="8" fill="none" d="M59 46Q70 51 84 46M80 47Q78 60 92 61" />
      <path d="M56 31Q56 16 72 15Q86 13 88 25Z" fill="#ff5661" />
      <path d="M55 31L87 25" stroke="#d72d52" strokeWidth="5" />
      <circle cx={70} cy={13} r={5} fill={cream} />
      <path d="M71 35L90 38L71 40" fill="#fc7c21" />
      {[64, 77].map((x) => (
        <circle key={x} cx={x} cy={34} r="2" fill={ink} />
      ))}
      {[58, 69].map((y) => (
        <circle key={y} cx={70} cy={y} r={3} fill={ink} />
      ))}
      {[11, 36, 47, 122, 142].map((x, i) => (
        <circle key={x} cx={x} cy={10 + (i % 3) * 9} r={2.4} fill="#ffffff" />
      ))}
    </>
  );
}

function Dino() {
  return (
    <>
      <path d="M66 74L104 29L120 31L153 74Z" fill="#946046" />
      <path d="M84 55L104 29L120 31L137 53L121 46L117 52L112 38L99 41L98 50Z" fill="#ff8035" />
      <path d="M106 23L100 10M113 20l5-16M124 24l12-13" stroke="#fd9143" strokeWidth="5" />
      <path d="M80 76Q105 76 112 56Q116 77 94 81" fill="#0b8863" />
      <path d="M85 34Q102 27 94 41L87 43Q104 44 91 52L85 52Q101 54 94 61L82 64Z" fill="#ff9832" />
      <path d="M43 71Q43 51 67 52L67 40C23 47 28 16 53 16C64 5 88 12 88 32C91 53 75 55 95 64C105 69 102 81 94 82H44Z" fill="#0aab71" />
      <path d="M39 32C30 19 50 16 55 16C65 6 79 13 81 19Q86 26 82 32Q55 40 39 32" fill="#49d979" />
      <path d="M37 29Q52 19 64 32Q75 40 75 52Q58 67 68 79Q31 75 59 53L61 40Q43 40 37 29Z" fill="#f3ed98" />
      <circle cx="66" cy="24" r="6.8" fill="#fff" />
      <circle cx="64" cy="24" r="4.3" fill={ink} />
      <circle cx="63" cy="22" r="1.5" fill="#fff" />
      <circle cx="43" cy="26" r="2" fill="#126c4e" />
      <ellipse cx="76" cy="32" rx="5" ry="3" fill="#ffa18c" />
      <path d="M43 33Q52 38 59 32" fill="none" stroke="#393d40" strokeWidth="2" />
      <path
        fill="#26b85c"
        d="M0 89V50Q25 54 30 81Q20 57 43 57Q45 74 61 85Q111 71 119 83Q118 55 135 50Q141 64 137 72Q145 55 156 56V91Z"
      />
      <path fill="#107e5e" d="M0 90V65Q24 69 44 90M100 90Q116 74 131 80Q148 66 156 71V90Z" />
    </>
  );
}

function Moon() {
  return (
    <>
      {[12, 35, 48, 69, 97, 125, 147].map((x, i) => (
        <Star key={x} x={x} y={[27, 12, 35, 16, 8, 47, 19][i]} r={i % 2 ? 0.81 : 0.51} />
      ))}
      <path fill="#ffe280" d="M113 9C100 18 105 40 127 36C118 57 85 48 86 26Q87 7 113 9" />
      <path fill="none" stroke="#7e4f76" strokeWidth="2.3" d="M91 28q4 5 8 -1" />
      <path d="M100 37q4 4 8 0" fill="none" stroke="#a55569" strokeWidth="2" />
      <Cloud x={22} y={72} color="#a894f9" r={1.3} />
      <Cloud x={130} y={78} color="#a894f9" r={1.3} />
      <path fill="#5269c5" d="M0 80Q41 55 86 65Q130 59 156 77V90H0" />
      <path d="M49 56Q42 47 32 48C31 33 23 32 12 31Q14 45 26 50Q14 47 8 60Q21 64 31 56Q34 75 61 78" fill="#6ed4ff" />
      <ellipse cx={74} cy={58} rx={33} ry={23} fill="#60ccfe" />
      <path d="M40 65Q68 73 107 56C105 85 55 91 40 65" fill="#effaff" />
      <path fill="#3c7bde" d="M72 59Q60 54 52 66Q57 81 72 59" />
      <path d="M96 60Q100 63 105 56" fill="none" stroke={ink} strokeWidth="2" />
      <circle fill={ink} cx="87" cy="53" r="4" />
      <circle fill="#fff" cx="88" cy="52" r="1.3" />
      <ellipse fill="#ffb5ce" cx="82" cy="60" rx="5" ry="2.8" />
      <path d="M64 34Q61 24 55 25M68 33q1 -9 8 -8" fill="none" stroke="#9cecff" strokeWidth="3.5" />
      <Cloud x={22} y={97} color="#dac4ff" r={1.26} />
      <Cloud x={126} y={95} color="#d5b9ff" r={1.38} />
      <Star x={40} y={68} r={0.74} />
      <Star x={117} y={61} r={0.91} />
    </>
  );
}

function Islands() {
  return (
    <>
      <ellipse cx="78" cy="71" rx="63" ry="11" fill="#26a7c7" />
      <ellipse cx="78" cy="68" rx="61" ry="11" fill="#ffcc6f" />
      <ellipse cx="78" cy="64" rx="58" ry="10" fill="#71c753" />
      <Pine x={107} y={66} r={0.77} />
      <Pine x={122} y={68} r={0.6} />
      <Pine x={37} y={68} r={0.75} />
      <path d="M58 67L65 28H90L97 67Q77 73 58 67" fill="#ffd6a0" />
      <path d="M58 67L65 28H80L83 67Q77 71 58 67" fill="#fff1d2" />
      <path d="M58 30L77 11L97 30Z" fill="#fa4d3e" />
      <path d="M71 69V60A6 6 0 0 1 83 60V69Z" fill="#a45733" />
      {[41, 131, 221, 311].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 77 32)`}>
          <path d="M77 32V2" stroke="#703f38" strokeWidth="3" />
          <path d="M78 20V3H86V20Z" fill={cream} stroke="#c58543" strokeWidth="2.5" />
        </g>
      ))}
      <circle cx="77" cy="32" r="5" fill="#784637" stroke={accent} strokeWidth="2" />
      {[27, 45, 53, 102, 116].map((x) => (
        <circle key={x} cx={x} cy={68 - (x % 5)} r={2.6} fill={x % 2 ? '#ff6487' : '#ffe05f'} />
      ))}
    </>
  );
}

function Park() {
  return (
    <>
      {['#ff5667', '#ffc741', '#60ce88', '#3696e0'].map((stroke, i) => (
        <path
          key={stroke}
          d={`M${23 + i * 6} 66A${55 - i * 6} ${53 - i * 6} 0 0 1 ${133 - i * 6} 66`}
          stroke={stroke}
          strokeWidth="6.5"
          fill="none"
        />
      ))}
      <Cloud x={20} y={71} />
      <Cloud x={136} y={69} />
      <ellipse cx={78} cy={78} rx={36} ry={6} fill="#6db93c" />
      <path d="M49 72V53Q45 52 52 45L77 27Q79 26 82 29L108 47Q111 52 106 54V72Q80 82 49 72" fill="#e0913d" />
      <path d="M49 69V50L78 28L106 50V69Q80 79 49 69" fill="#ffbb51" />
      <path stroke="#b53a44" strokeWidth="9" fill="none" d="M44 50L78 26L112 50" />
      <path stroke="#ff5352" strokeWidth="8" fill="none" d="M44 47L78 23L112 47" />
      <path fill={cream} d="M65 64C63 59 69 58 72 54Q78 48 84 54C86 58 94 59 91 64C89 68 83 65 78 65Q67 68 65 64" />
      {[
        [-14, 51],
        [-5, 44],
        [5, 44],
        [14, 51]
      ].map(([x, y]) => (
        <ellipse key={x} cx={78 + x} cy={y} rx="3.7" ry="5.1" fill={cream} transform={`rotate(${x * 1.6} ${78 + x} ${y})`} />
      ))}
    </>
  );
}

function Photo() {
  return (
    <>
      <circle cx={18} cy={16} r={28} fill="#fff1ca" opacity=".38" />
      <circle cx={142} cy={86} r={44} fill="#ff677a" opacity=".4" />
      <g transform="rotate(-8 80 46)">
        <rect x={45} y={23} width={17} height={10} rx={4} fill="#604971" />
        <rect x={69} y={14} width={28} height={19} rx={6} fill={cream} />
        <rect x={75} y={18} width={16} height={9} rx={2} fill="#f9cb60" />
        <rect x={36} y={27} width={85} height={50} rx={10} fill="#bc425c" />
        <rect x={36} y={25} width={85} height={47} rx={10} fill="#fc5975" />
        <rect x={36} y={25} width={85} height={19} rx={7} fill={cream} />
        <circle cx={109} cy={34} r={4} fill="#35b3b0" />
        <circle cx={77} cy={49} r={23} fill={cream} />
        <circle cx={77} cy={49} r={19} fill="#3c305c" />
        <circle cx={77} cy={49} r={14} fill="#448ccb" />
        <circle cx={75} cy={47} r={10} fill="#294278" />
        <circle cx={82} cy={43} r={5} fill="#d9ffff" />
        <circle cx={69} cy={54} r={2} fill="#90fdfa" />
      </g>
      <Star x={26} y={38} />
      <Star x={124} y={18} />
      <Star x={135} y={53} r={1.3} />
      <Star x={36} y={79} r={0.65} />
    </>
  );
}

const cards: Record<string, () => React.JSX.Element> = {
  home: Home,
  farm: Farm,
  yard: Yard,
  forest: Forest,
  beach: Beach,
  carnival: Carnival,
  winter: Winter,
  dino: Dino,
  moon: Moon,
  islands: Islands,
  park: Park,
  photo: Photo
};
const palettes: Record<string, [string, string]> = {
  home: ['#5ccefb', '#c6fdfa'],
  yard: ['#34bff4', '#b9efff'],
  farm: ['#52c9fb', '#fff9bd'],
  forest: ['#54ceba', '#ffc467'],
  beach: ['#13adee', '#9dfbef'],
  carnival: ['#b68af4', '#ffaf92'],
  winter: ['#69b0ea', '#b8ecfc'],
  dino: ['#ffa04c', '#fff293'],
  moon: ['#25265e', '#9664db'],
  islands: ['#41bdff', '#cdeefe'],
  park: ['#41c3ed', '#c1efff'],
  photo: ['#ffdc72', '#ff957c']
};

export function Postmark({ place }: { place: string }) {
  const gradient = useId();
  const Art = cards[place] ?? Home;
  const [top, bottom] = palettes[place] ?? palettes.home;
  return (
    <svg
      aria-hidden="true"
      width="100%"
      height="100%"
      viewBox="0 0 156 90"
      preserveAspectRatio="xMidYMid slice"
      style={{ display: 'block' }}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id={gradient} x2="0" y2="1">
          <stop stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <path fill={`url(#${gradient})`} d="M0 0H156V90H0Z" />
      {![Carnival, Winter, Moon, Photo].includes(Art) && <Day water={Art === Beach || Art === Islands} />}
      <Art />
    </svg>
  );
}

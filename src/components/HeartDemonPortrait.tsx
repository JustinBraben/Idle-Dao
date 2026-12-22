import { memo, useId, type ReactNode } from 'react';
import type { HeartDemon } from '../data/soulForging';

function Mirror({ children }: { children: ReactNode }) {
  return <>{children}<g transform="scale(-1 1)">{children}</g></>;
}

export const AbyssGate = memo(function AbyssGate() {
  const id = useId();
  return (
    <svg viewBox="-128 -88 256 176" aria-hidden="true" fill="none" strokeLinejoin="round">
      <defs>
        <radialGradient id={`${id}-mist`}>
          <stop stopColor="#bf85ff" />
          <stop offset=".56" stopColor="#8147e3" stopOpacity=".4" />
          <stop offset="1" stopColor="#7138dc" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-void`}>
          <stop offset=".25" stopColor="#08061a" />
          <stop offset=".68" stopColor="#30186f" />
          <stop offset=".93" stopColor="#9155f1" />
          <stop offset="1" stopColor="#eedaff" />
        </radialGradient>
        <radialGradient id={`${id}-light`}>
          <stop stopColor="#ffbf67" />
          <stop offset="1" stopColor="#ff8438" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-steps`} x2="0" y2="1">
          <stop stopColor="#ecdcff" />
          <stop offset=".4" stopColor="#916be1" />
          <stop offset="1" stopColor="#32234f" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse className="sf-gate-mist" rx="125" ry="87" fill={`url(#${id}-mist)`} />
      <Mirror>
        <path d="M36 37 Q81 10 89 -19 L93 1 100 -6 104 14 119 4 107 39 48 57Z" fill="#30254f" />
        <path d="M89 -19 L81 13 88 6 70 34 62 34Z M119 4 L108 24 96 32Z" fill="#7954a7" />
        <path d="M37 56 Q82 12 125 25 Q93 23 74 43 Q96 33 111 39 Q87 39 67 55Z" fill="#b692f4" opacity=".6" />
        <path d="M91 -28 l2 -6 2 6 5 2 -5 1 -2 6 -2 -6 -5 -1Z M104 -44 l2 3 -2 3 -2 -3Z" fill="#e6caff" />
      </Mirror>
      <g transform="translate(0 4)">
        <circle r="51" fill="#211736" stroke="#d2a169" strokeWidth="2" />
        <circle r="47" stroke="#eac3ff" strokeDasharray="1 4" strokeWidth="3" />
        <circle r="43" fill={`url(#${id}-void)`} stroke="#f7eaff" />
        <g className="sf-gate-vortex">
          {[0, 120, 240].map(angle => (
            <g key={angle} transform={`rotate(${angle})`}>
              <path d="M-38 -16 C-25 -47 20 -42 26 -10 C14 -35 -14 -35 -28 -18 Q-18 -25 -8 -23 Q-29 -16 -30 9 Q-36 -3 -29 -19Z" fill="#b489ff" />
              <path d="M-39 -9 C-32 -40 13 -47 26 -10 M-21 2 Q-18 -19 1 -19" stroke="#f5e1ff" />
              <circle cx="4" cy="-19" r="1.6" fill="#fff3cc" />
            </g>
          ))}
        </g>
      </g>
      <Mirror>
        <g fill="#21183a" stroke="#c39972">
          <path d="M50 -41 H63 V46 H50Z M45 46 H68 V53 H45Z M47 -30 H66 L72 -43 H42Z" />
          <path d="M54 -30 V46 M47 -35 H68 M49 39 H64 V46 H49Z" />
          <path d="M0 -68 Q50 -37 88 -61 Q80 -45 61 -40 H0" fill="#302350" />
          <path d="M0 -61 Q49 -40 78 -54 M0 -53 Q47 -41 67 -48" stroke="#9c80d2" />
          <path d="M0 -43 Q73 -40 88 -61 Q81 -40 59 -37 H12 L0 -29" />
        </g>
        <g className="sf-gate-lantern">
          <path d="M76 -45 V-31 M76 -15 V-3 M73 -17 H79" stroke="#ffd490" />
          <circle className="sf-gate-light" cx="76" cy="-24" r="18" fill={`url(#${id}-light)`} />
          <ellipse cx="76" cy="-24" rx="6" ry="8" fill="#ff9963" stroke="#ffcf70" />
          <ellipse cx="76" cy="-24" rx="3" ry="7" fill="#fff2ab" />
        </g>
        <path d="M16 44 H45 L83 64 48 59 70 73 25 61Z" fill="#241e3e" />
        <path d="M41 44 L83 64 M54 47 Q71 56 97 49 Q78 60 61 57" stroke="#ad83e1" />
      </Mirror>
      <path d="M0 -81 L6 -67 17 -62 0 -30 -17 -62 -6 -67Z" fill="#27163e" stroke="#f0bf75" />
      <path d="M0 -69 L7 -57 0 -40 -7 -57Z" fill="#af78ff" stroke="#ffe2a1" />
      <path d="M0 -66 L2 -56 0 -46 -2 -56Z" fill="#fff6d9" />
      <path d="M-20 43 H20 L59 84 H-59Z" fill={`url(#${id}-steps)`} />
      <path d="M-24 47 H24 M-29 52 H29 M-35 58 H35 M-42 66 H42 M-51 75 H51" stroke="#211531" strokeWidth="2" />
    </svg>
  );
});

function Eyes() {
  return (
    <Mirror>
      <path d="M3 6 Q10 -6 33 -10 Q25 13 3 6Z" fill="#090718" stroke="none" />
      <path d="M6 4 Q14 0 27 -5 Q21 6 6 4Z" fill="#fffbea" strokeWidth="2" />
      <path d="M16 -1 L18 5 20 -3Z" fill="#32122e" stroke="none" />
    </Mirror>
  );
}

function Jewel() {
  return (
    <g stroke="#ffda8a">
      <path d="M0 -13 L8 0 0 13 -8 0Z" fill="#4b2441" />
      <path d="M0 -8 L4 0 0 8 -4 0Z" fill="currentColor" stroke="none" />
      <path d="M0 -8 L0 2 -4 0Z" fill="white" stroke="none" />
    </g>
  );
}

const portraits: Record<HeartDemon['portrait'], { color: string; art: ReactNode }> = {
  doubt: {
    color: '#ff83b2',
    art: <>
      <Mirror>
        <path d="M23 -12 Q56 -13 82 -40 Q77 -23 66 -15 L90 -23 Q78 -4 54 3 Q73 9 97 -2 Q74 23 39 17 L58 31 22 22Z" />
        <path d="M28 11 C100 11 62 55 118 37 C78 67 79 28 45 29 Q65 47 45 71 Q55 44 21 34Z" />
        <path d="M38 21 C89 27 62 66 99 58 M46 -3 Q65 -8 78 -15" fill="none" />
        <path d="M11 -28 Q29 -57 53 -73 Q61 -36 39 -4Z" fill="#ffeddb" stroke="#ffdcaa" />
        <path d="M20 -30 Q32 -49 49 -63 Q50 -35 38 -18 L39 -33 31 -22Z" fill="#672342" />
        <path d="M30 -32 Q34 -42 46 -54 L39 -36 39 -43Z" fill="#ef7495" stroke="none" />
        <path d="M44 8 Q48 26 39 38 L39 51" stroke="#ffd18a" fill="none" />
        <circle cx="39" cy="41" r="4" fill="#ffce76" stroke="#fff0bc" />
        <path d="M39 46 L43 60 39 56 37 65 35 53Z" fill="currentColor" stroke="none" />
      </Mirror>
      <path d="M0 -41 Q36 -40 42 -10 L40 1 53 -5 Q49 7 40 14 L48 13 Q41 24 25 28 C15 33 16 45 0 45 C-16 45 -15 33 -25 28 Q-41 24 -48 13 L-40 14 Q-49 7 -53 -5 L-40 1 -42 -10 Q-36 -40 0 -41Z" fill="#ffebd8" stroke="#ffcf9f" />
      <Mirror>
        <path d="M10 35 Q12 20 21 12 L38 4 29 -15 15 -31 Q34 -28 42 -10 L40 1 51 -4 33 18 44 15 Q37 23 22 27Z" fill="#e7a3a3" stroke="none" />
        <path d="M7 -8 Q13 -25 32 -22 Q18 -18 7 -8 M11 24 Q16 12 40 6 L27 15 30 15Z" fill="#b52152" stroke="none" />
        <path d="M6 5 Q9 -5 23 -6 Q33 -7 38 -14 C34 0 26 10 12 8 L7 17Z" fill="#300e2c" stroke="none" />
        <path d="M10 4 Q17 -2 29 -3 Q20 7 10 4Z" fill="#fff2a5" />
        <path d="M17 0 L19 6 21 -2Z" fill="#69132e" stroke="none" />
        <path d="M19 20 Q43 11 70 14 M17 24 Q37 20 61 29" fill="none" stroke="#ffe4ba" />
      </Mirror>
      <path d="M0 -39 C-17 -25 -8 -18 0 -6 C8 -18 17 -25 0 -39Z" fill="#a31c4a" stroke="none" />
      <g transform="translate(0 -24) scale(.72)"><Jewel /></g>
      <path d="M0 10 C-3 21 -15 22 -14 31 Q-10 42 0 42 Q10 42 14 31 C15 22 3 21 0 10Z" fill="#fffbeb" stroke="none" />
      <path d="M-7 25 Q0 22 7 25 Q6 29 0 31 Q-6 29 -7 25Z" fill="#43132f" stroke="none" />
      <path d="M0 30 V33 M-11 32 Q-6 37 0 33 Q6 37 11 32" stroke="#672342" fill="none" />
    </>,
  },
  greed: {
    color: '#ffba54',
    art: <>
      <Mirror>
        <path d="M21 -26 C39 -73 102 -48 78 -13 C63 8 38 -15 61 -27 Q56 -11 69 -21 C81 -37 47 -42 45 -16Z" />
        <path d="M33 -24 C59 -61 94 -27 69 -10 M65 -42 L68 -51 M75 -34 L83 -39" fill="none" stroke="#fff1b2" />
        <path d="M17 6 L85 -10 69 9 82 7 56 37 62 39 14 62Z" />
        {[0, 1, 2].map(i => (
          <g key={i} transform={`translate(${82 - i * 13} ${20 + i * 15}) rotate(${20 - i * 18})`} stroke="#ffdd86">
            <circle r="9" fill="#a55416" /><circle r="7" fill="#f7b846" />
            <rect x="-3" y="-3" width="6" height="6" fill="#281523" />
          </g>
        ))}
      </Mirror>
      <path d="M0 -48 L48 -27 52 9 35 42 0 56 -35 42 -52 9 -48 -27Z" />
      <Mirror>
        <path d="M2 -6 Q7 -32 33 -25 Q48 -17 33 -10 Q28 -19 22 -13Z" fill="#c27127" stroke="#ffe392" />
        <path d="M40 0 Q57 13 28 28 L16 16 25 10 Q38 5 40 0Z" />
        <path d="M2 23 L13 16 27 24 22 38 18 29 12 40 9 30 4 39Z" fill="#ffdc87" />
      </Mirror>
      <Eyes />
      <path d="M-14 14 Q0 2 14 14 L0 23Z" fill="#291225" />
      <circle cy="-31" r="14" fill="#853c1d" strokeWidth="3" />
      <path d="M-6 -37 H6 V-25 H-6Z" fill="#160e1a" stroke="#fff1ab" />
      <g transform="translate(0 57)"><Jewel /></g>
    </>,
  },
  regret: {
    color: '#78cdff',
    art: <>
      <Mirror>
        <path d="M0 -49 C58 -54 44 17 84 17 Q70 23 57 14 Q68 42 111 36 C70 63 42 26 48 68 L0 47Z" />
        <path d="M0 66 C18 19 55 38 63 18 Q63 45 95 56 Q53 47 33 68 L36 56 9 78Z" />
        <path d="M6 60 L48 37 26 57 M38 -23 Q41 19 68 29" fill="none" stroke="#bed7ff" />
      </Mirror>
      <path d="M-30 -21 Q0 -47 30 -21 L25 15 Q18 32 0 40 Q-18 32 -25 15Z" fill="#c5d9ff" />
      <Mirror>
        <path d="M0 -48 Q43 -48 40 6 Q39 42 25 56 Q35 18 20 0 L22 16 Q8 -3 0 -30Z" />
        <path d="M0 -39 Q19 -31 28 -2 L24 -27 Q43 -6 31 35" fill="none" />
        <path d="M5 0 Q12 6 23 -1 L19 6 16 30 13 8 Q6 6 5 0Z" fill="#172552" stroke="none" />
        <path d="M6 3 L15 6 21 2 M16 9 L16 23" fill="none" stroke="#58edff" strokeWidth="2" />
        <path d="M32 -18 Q58 -43 69 -30 L41 -13 54 -9 30 -6Z" fill="#37619e" />
        <path d="M46 -14 V20 L49 27 46 36 43 27 46 20" stroke="#e7dbff" />
      </Mirror>
      <path d="M-6 26 L0 23 6 26 0 27Z" fill="#493460" stroke="none" />
      <g transform="translate(0 -39)"><Jewel /></g>
    </>,
  },
  reflection: {
    color: '#e0a0ff',
    art: <>
      <Mirror>
        <path d="M28 -23 L67 -71 59 -28 87 -36 46 11 87 -3 66 41 57 22 36 57 25 21Z" />
        <path d="M64 -61 L39 -10 58 -28Z M53 15 L75 5 62 18Z M37 62 L49 47 52 71Z M83 -7 L99 -26 94 -4Z" fill="#efeaff" />
        <path d="M20 22 L0 81 38 42 31 42 53 14Z" />
      </Mirror>
      <path d="M0 -58 L39 -32 42 -5 29 29 0 54 -29 29 -42 -5 -39 -32Z" fill="#211635" />
      <path d="M0 -58 L-9 -24 6 -16 -5 9 5 16 -7 30 0 54 -29 29 -42 -5 -39 -32Z" fill="#e9e0ff" />
      <Mirror>
        <path d="M6 -6 L15 -29 34 -21 19 -20Z M10 16 L31 7 24 23 8 38 21 17Z" fill="#853f9f" />
        <path d="M1 -34 L28 -54 42 -49 23 -40 12 -13Z" />
      </Mirror>
      <Eyes />
      <path d="M0 -58 L-9 -24 6 -16 -5 9 5 16 -7 30 0 54 M6 -16 L24 -10 42 -21 M-5 9 L-19 16 -32 12" fill="none" stroke="#fff7ed" strokeWidth="2" />
    </>,
  },
  specter: {
    color: '#ff6576',
    art: <>
      <Mirror>
        <path d="M0 -48 Q35 -46 42 -12 L66 21 52 15 79 57 32 44 0 74Z" />
        <path d="M0 63 L21 14 66 0 51 27 87 52 35 43 27 64Z" />
        <path d="M13 60 Q20 33 56 15 L26 40Z" fill="currentColor" />
        <path d="M18 -5 C66 -58 70 2 114 -27 C80 13 60 -33 38 5 L96 -5 42 14Z" fill="#9c2344" />
      </Mirror>
      <path d="M0 -32 L30 -16 22 19 0 39 -22 19 -30 -16Z" fill="#130d21" />
      <path d="M-40 -22 Q-1 -4 40 -13 L32 2 -32 8Z M-35 -3 L37 -21 34 -8 -29 11Z" fill="#ad2442" />
      <path d="M-18 14 Q0 26 18 14 Q0 39 -18 14Z" fill="#fff1bb" />
      <Mirror>
        {Array.from({ length: 7 }, (_, i) => (
          <ellipse key={i} cx={15 * i} cy={57 - i * i * 1.4} rx="10" ry={i % 2 ? 3 : 6}
            transform={`rotate(${-i * 9} ${15 * i} ${57 - i * i * 1.4})`} fill="none" stroke="#f5bd81" strokeWidth="2.5" />
        ))}
      </Mirror>
      <g transform="translate(0 -4)"><Jewel /></g>
    </>,
  },
  weaver: {
    color: '#ca8aff',
    art: <>
      <Mirror>
        <path d="M15 12 C48 -9 99 -7 88 30 Q74 30 73 43 C48 42 67 70 38 79 Q48 58 29 42Z" />
        <path d="M28 16 Q89 -3 79 24 Q58 25 49 46 Q41 26 28 16Z" fill="#603eac" />
        <path d="M39 19 Q78 7 58 23 Q49 31 39 19Z M47 38 Q60 53 46 67Z" fill="#8cf4ff" stroke="none" />
        <path d="M18 11 C27 -31 66 -57 116 -62 Q99 -42 105 -24 Q90 -18 91 -6 Q77 10 18 11Z" />
        <path d="M29 2 Q52 -43 103 -53 Q78 -37 83 -16 Q61 -1 29 2Z" fill="#8550c8" />
        <path d="M28 3 Q46 -31 93 -48 Q65 -30 61 -13Z M34 7 Q63 -12 88 -9 Q77 3 34 7Z" fill="#3e2478" />
        <path d="M35 -3 Q49 -31 82 -35 Q75 -11 35 -3Z" fill="#21183e" stroke="#a9ebff" />
        <path d="M46 -10 Q54 -26 73 -29 Q67 -14 46 -10Z" fill="#92fcff" stroke="none" />
        <path d="M58 -16 L61 -25 65 -22Z" fill="#443269" stroke="none" />
        <path d="M24 8 Q85 8 98 -37 M29 12 C118 -4 118 65 78 56 Q68 53 77 46" fill="none" stroke="#e2c2ff" />
        <circle cx="77" cy="46" r="3" fill="#bffaff" />
        <path d="M12 -20 Q23 -58 62 -69 Q49 -57 39 -57 Q23 -47 18 -20Z" fill="#eecbff" />
      </Mirror>
      <path d="M0 -41 Q37 -38 28 6 Q22 41 37 56 L14 43 0 70 -14 43 -37 56 Q-22 41 -28 6 Q-37 -38 0 -41Z" />
      <path d="M0 -25 Q9 -10 23 -8 L18 15 Q13 25 0 33 Q-13 25 -18 15 L-23 -8 Q-9 -10 0 -25Z" fill="#e2d3ff" />
      <Mirror>
        <path d="M3 4 Q10 -4 17 -3 L30 -12 Q20 7 10 8 L7 17 7 7Z" fill="#210f41" stroke="none" />
        <path d="M6 4 Q12 0 19 -1 Q14 6 6 4Z" fill="#85ffff" stroke="none" />
        <path d="M0 -18 Q12 -21 23 -35 L20 -21 35 -25 Q24 -12 8 -10Z" fill="#61319a" stroke="#ffe2af" />
        <path d="M25 10 Q29 40 15 53 L20 31 10 39Z" fill="#9980fc" />
        <path d="M31 4 V26 L34 32 31 39 28 32 31 26" fill="#93fcff" stroke="#f2daff" />
      </Mirror>
      <path d="M-5 20 L0 18 5 20 0 22Z" fill="#6d3785" stroke="none" />
      <g transform="translate(0 -17)"><Jewel /></g>
      <g transform="translate(0 46) scale(.7)"><Jewel /></g>
    </>,
  },
  asura: {
    color: '#ff7347',
    art: <>
      <Mirror>
        <path d="M0 -18 Q15 -44 10 -68 Q34 -56 32 -26 Q72 -11 93 -51 Q95 -23 78 -9 L107 -20 Q94 8 69 13 L91 20 Q77 34 53 32 L70 51 34 44 40 60 0 74Z" fill="#851930" />
        <path d="M40 -3 Q70 1 86 -30 Q82 -8 64 1 L90 -5 54 16 77 21 49 27Z M22 43 L48 47 37 51 22 49 28 58 5 65Z" fill="#fa4927" stroke="none" />
        <path d="M16 -21 C25 -43 59 -30 70 -78 C80 -33 51 -12 32 -8Z" stroke="#ffca73" />
        <path d="M26 -24 Q64 -36 69 -65 Q72 -33 30 -19Z" fill="#ffbd61" stroke="none" />
        <path d="M42 -35 Q48 -28 49 -17 M48 -38 Q53 -33 55 -22" fill="none" stroke="#ffcf76" strokeWidth="3" />
        <path d="M33 2 L72 -10 51 18 35 24Z" fill="#5a102a" />
        <circle cx="52" cy="25" r="11" stroke="#ffc566" strokeWidth="3" fill="none" />
        <circle cx="52" cy="14" r="4" fill="#ffdb88" stroke="#ffe8a8" />
      </Mirror>
      <path d="M0 -46 Q14 -30 37 -26 L45 6 35 24 31 43 14 56 H-14 L-31 43 -35 24 -45 6 -37 -26 Q-14 -30 0 -46Z" fill="#a4262b" />
      <Mirror>
        <path d="M0 -7 Q19 -8 29 -22 L28 -15 53 -26 Q47 -5 26 -5 L5 6Z" fill="#341229" />
        <path d="M5 -5 Q24 -12 42 -16 L28 -8Z" fill="#ffc655" stroke="none" />
        <path d="M13 13 L38 3 32 17 22 16 31 25 29 36Z" fill="#4c1023" />
        <path d="M10 43 L29 38 13 51 4 48Z" fill="#63152a" stroke="none" />
      </Mirror>
      <Eyes />
      <path d="M0 -42 Q22 -22 0 -9 Q-22 -22 0 -42Z" fill="#420e23" stroke="#ffcf61" />
      <path d="M0 -36 Q13 -22 0 -14 Q-13 -22 0 -36Z" fill="#fff3ac" />
      <path d="M0 -33 L3 -24 0 -16 -3 -24Z M-11 14 L-5 9 0 13 5 9 11 14 0 18Z" fill="#2e0c20" stroke="none" />
      <path d="M-24 32 Q0 6 24 32 L18 41 Q0 35 -18 41Z" fill="#220c1c" />
      <Mirror>
        <path d="M0 22 L7 23 5 29 0 28Z M8 23 L17 27 13 36Z M1 36 L5 32 10 37Z" fill="#fff0bf" stroke="none" />
      </Mirror>
    </>,
  },
  mire: {
    color: '#4eeac5',
    art: <>
      <Mirror>
        <path d="M20 -14 Q67 -26 65 -72 L54 -44 42 -62 45 -34 29 -25 27 -54 12 -23Z" />
        <path d="M26 3 Q64 -17 96 -8 Q70 -1 63 15 C85 51 111 8 109 -2 Q118 41 83 43 Q53 42 44 16 C61 57 89 53 86 69 Q76 58 54 58 Q28 54 18 20Z" />
        <path d="M8 10 C46 14 28 75 64 71 C30 84 22 47 13 41 Q23 62 6 77 Q13 48 0 31Z" />
        <path d="M49 14 C66 56 106 46 110 15 M26 31 Q33 55 46 61" stroke="#b4ffde" fill="none" />
      </Mirror>
      <path d="M0 -35 L41 -23 36 8 20 18 12 36 0 42 -12 36 -20 18 -36 8 -41 -23Z" fill="#a1e1d5" />
      <Mirror>
        <path d="M6 2 L32 -12 Q30 12 14 13Z M2 18 L7 26 2 32Z" fill="#091723" />
        <circle cx="19" cy="3" r="4" fill="white" strokeWidth="3" />
        <path d="M0 -11 L-1 -44 14 -67 16 -38 38 -47 29 -22Z" stroke="#ffe199" />
      </Mirror>
      <g transform="translate(0 -30)"><Jewel /></g>
    </>,
  },
  wraith: {
    color: '#a188ff',
    art: <>
      <Mirror>
        <path d="M13 -13 Q58 -25 96 -59 Q95 -34 73 -19 L112 -30 74 2 96 0 49 25 59 31 18 49Z" />
        <path d="M41 -11 L81 -37 66 -20 M49 9 L91 -20 63 7 M40 23 L74 10 54 24" fill="currentColor" stroke="none" />
        <path d="M0 -60 L26 -25 55 0 26 25 0 69Z" />
      </Mirror>
      <path d="M-61 0 Q0 -68 61 0 Q0 68 -61 0Z" fill="#0a071d" strokeWidth="2" />
      <path d="M-47 0 Q0 -45 47 0 Q0 45 -47 0Z" fill="#eddcff" />
      <circle r="24" fill="#372072" strokeWidth="3" />
      <circle r="18" strokeDasharray="1 3" strokeWidth="4" fill="none" stroke="#f8deff" />
      <path d="M0 -24 Q17 0 0 24 Q-17 0 0 -24Z" fill="#060311" />
      <circle cx="-7" cy="-9" r="5" fill="white" />
    </>,
  },
  shade: {
    color: '#82eddc',
    art: <>
      <Mirror>
        <path d="M0 -44 Q42 -38 45 7 L85 36 51 33 69 59 28 48 0 78Z" />
        <path d="M0 67 L38 13 54 23 23 44 37 42Z" fill="#173748" />
        <path d="M54 -22 C81 -45 90 -3 114 -26 Q94 7 68 -9 M29 31 Q71 61 103 37" fill="none" />
      </Mirror>
      <path d="M0 -30 L33 -14 22 16 0 40 -22 16 -33 -14Z" fill="#040b13" />
      <path d="M-88 -15 Q-43 -29 0 -58 Q43 -29 88 -15 Q0 -2 -88 -15Z" />
      <path d="M-74 -16 L0 -50 74 -16 M-36 -14 L0 -50 36 -14" fill="none" stroke="#d4efbd" />
      <Mirror>
        <g transform="translate(49 -10) rotate(-12)">
          <path d="M-7 0 H7 V41 L0 36 -7 43Z" fill="#ffe6a3" stroke="#df8a47" />
          <path d="M-4 6 H4 M0 3 V17 L-4 13 M-4 21 L4 16 0 30 -4 26" fill="none" stroke="#9d3926" strokeWidth="2" />
        </g>
      </Mirror>
      <path d="M-17 3 Q0 -6 17 3 Q0 13 -17 3Z" fill="#e5fff3" />
      <path d="M0 -6 L4 3 0 24 -4 3Z" fill="#0c3533" />
    </>,
  },
  nightmare: {
    color: '#6faeff',
    art: <>
      <Mirror>
        <path d="M0 -18 L27 -58 28 -32 53 -46 47 -25 88 -39 70 -15 101 -17 66 9 80 14 44 30 52 49 11 30Z" />
        <path d="M18 -17 Q54 -50 79 -55 L75 -74 85 -57 108 -66 Q60 -34 36 -9Z" fill="#97b8de" stroke="#c9faff" />
        <path d="M0 -46 L23 -16 48 -25 32 15 18 21 18 51 0 72" />
        <path d="M8 46 Q28 28 51 37 T113 9 Q95 53 51 42 T20 54Z" fill="#bcf4ff" />
        <path d="M34 3 L69 -19 56 -3 38 4 61 6 33 14Z" fill="currentColor" />
      </Mirror>
      <Eyes />
      <path d="M-24 31 Q0 22 24 31 L17 51 Q0 62 -17 51Z" fill="#080d25" />
      <path d="M-12 52 Q0 44 12 52 Q0 58 -12 52Z" fill="#6b528f" stroke="none" />
      <Mirror>
        <path d="M1 37 L8 36 5 46Z M8 36 L15 34 11 47Z" fill="#e1efff" stroke="#5673a0" strokeWidth=".8" />
        <path d="M14 33 L24 29 Q24 47 15 55 Q18 43 14 33Z" fill="#fff9df" stroke="#90bded" />
        <path d="M22 33 Q22 43 17 51 Q20 40 19 34Z" fill="#add5ef" stroke="none" />
      </Mirror>
      <path d="M0 -25 L9 13 25 23 17 36 0 41 -17 36 -25 23 -9 13Z" />
      <path d="M-19 24 L-6 28 -8 33Z M19 24 L6 28 8 33Z" fill="#060719" />
      <g transform="translate(0 -30)"><Jewel /></g>
    </>,
  },
  sovereign: {
    color: '#ff456a',
    art: <>
      <Mirror>
        {[0, 1, 2].map(i => (
          <g key={i} transform={`rotate(${i * 32} 23 8)`}>
            <path d="M18 4 Q79 -9 96 -65 Q101 -27 73 -5 L88 -11 Q74 12 29 20Z" />
            <path d="M32 5 Q78 -10 91 -43 Q81 -9 32 5Z" fill="#ffbc65" stroke="none" />
          </g>
        ))}
        <path d="M0 76 L-1 30 45 -10 67 -9 50 11 76 7 42 42 46 47Z" stroke="#ffcf79" />
        <path d="M11 52 L54 19 35 43Z M28 53 L62 30 45 53Z" fill="#bd2546" />
      </Mirror>
      <path d="M0 -48 L38 -29 32 12 0 45 -32 12 -38 -29Z" fill="#180c21" stroke="#ffd691" />
      <Mirror>
        <path d="M0 -74 L18 -42 31 -61 35 -34 62 -51 44 -19 11 -10 0 0" stroke="#ffcf79" />
        <path d="M11 -18 L19 -33 26 -25 49 -40 36 -22Z M7 13 L30 7 14 18 6 32Z" fill="#ffbb59" stroke="none" />
        <path d="M43 -18 V22 L46 30 43 38 40 30 43 22" stroke="#ffdd8b" />
      </Mirror>
      <Eyes />
      <g transform="translate(0 -31) scale(1.3)"><Jewel /></g>
      <g transform="translate(0 53)"><Jewel /></g>
    </>,
  },
};

export const HeartDemonPortrait = memo(function HeartDemonPortrait({ portrait, boss }: {
  portrait: HeartDemon['portrait'];
  boss: boolean;
}) {
  const id = useId();
  const { color, art } = portraits[portrait];
  return (
    <svg className="sf-demon" viewBox="-128 -88 256 176" color={color} aria-hidden="true"
      stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <defs>
        <radialGradient id={`${id}-aura`}>
          <stop stopColor="currentColor" stopOpacity=".65" />
          <stop offset=".65" stopColor="currentColor" stopOpacity=".2" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-ink`} x2="0" y2="1">
          <stop stopColor="currentColor" />
          <stop offset=".36" stopColor="#33213e" />
          <stop offset=".78" stopColor="#0c0a1c" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
      </defs>
      <ellipse rx="120" ry="88" stroke="none" fill={`url(#${id}-aura)`} />
      <g opacity=".55">
        <circle r="63" />
        <circle r="68" strokeDasharray="1 5" strokeWidth="2" />
        {boss && <g stroke="#ffd58c">
          <circle r="76" />
          <path d="M0 -76 L66 38 H-66Z M0 76 L66 -38 H-66Z" />
        </g>}
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 45})`} d="M0 -82 L4 -68 0 -60 -4 -68Z" fill="currentColor" />
        ))}
      </g>
      <g fill={`url(#${id}-ink)`} strokeWidth="1.4">{art}</g>
    </svg>
  );
});

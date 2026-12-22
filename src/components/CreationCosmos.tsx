import React from 'react';

// Paint the dust once. The tilted disc spins as a single layer, not thousands of animated stars.
function SpiralGalaxy() {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 1200, 1200);
    ctx.globalCompositeOperation = 'lighter';
    const colors = ['#619cff', '#fc80ce', '#ad88ff', '#57dcff', '#ffcb86'];
    const clouds = colors.map((color) => {
      const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      cloud.addColorStop(0, color);
      cloud.addColorStop(1, `${color}00`);
      return cloud;
    });
    for (let i = 0; i < 18000; i++) {
      const arm = i % 4;
      const radius = Math.random() * 555;
      const scatter = Math.random() + Math.random() + Math.random() - 1.5;
      const angle = arm * Math.PI / 2 + radius / 101 + scatter * 0.46;
      const x = 600 + radius * Math.cos(angle);
      const y = 600 + radius * Math.sin(angle);
      const strength = 1 - (radius / 555) ** 3;
      const tint = radius < 150 ? 4 : arm;
      if (i < 2400) {
        const cloudSize = 12 + Math.random() * 54;
        ctx.setTransform(cloudSize, 0, 0, cloudSize, x, y);
        ctx.fillStyle = clouds[tint];
        ctx.globalAlpha = strength * 0.14;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.resetTransform();
      } else {
        const size = 0.7 + Math.random() ** 5 * 2.8;
        ctx.fillStyle = i % 3 ? colors[tint] : '#fff7df';
        ctx.globalAlpha = strength * (0.2 + Math.random() * 0.8);
        ctx.fillRect(x, y, size, size * 1.8);
      }
    }
  }, []);

  return (
    <div className="m2-qi-galaxy">
      <canvas ref={canvas} width="1200" height="1200" />
    </div>
  );
}

function Firmament() {
  const id = React.useId();
  return (
    <>
      <svg className="m2-qi-firmament" width="100%" height="100%">
        <defs>
          <pattern id={`${id}-stars`} width="223" height="173" patternUnits="userSpaceOnUse">
            {Array.from({ length: 100 }, (_, i) => (
              <circle key={i} cx={(i * 83) % 223} cy={(i * i * 37) % 173} r={i % 5 ? 0.55 : 1}
                fill={i % 3 ? '#deebff' : '#ffceac'} opacity={0.3 + (i % 7) * 0.1} />
            ))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id}-stars)`} />
        {Array.from({ length: 18 }, (_, i) => (
          <svg key={i} x={`${3 + (i * 37) % 93}%`} y={`${11 + (i * 23) % 74}%`} width="14" height="14">
            <path className="m2-qi-glint" d="M7 0 L8 6 L14 7 L8 8 L7 14 L6 8 L0 7 L6 6Z"
              fill={i % 2 ? '#fff2c5' : '#cbf9ff'} style={{ animationDelay: `${-i * 0.71}s` }} />
          </svg>
        ))}
      </svg>
      <SpiralGalaxy />
      <div className="m2-qi-distant-world dawn" />
      <div className="m2-qi-distant-world dusk" />
      <div className="m2-qi-shooting-star" />
      <div className="m2-qi-shooting-star" />
      <div className="m2-qi-world-horizon" />
    </>
  );
}

export function CreationCosmos({ isTraining }: { isTraining: boolean }) {
  return (
    <>
      {isTraining && <Firmament />}
      <div className="m2-qi-dao-wheel" />
      <svg className="m2-qi-seals" viewBox="-180 -180 360 360" fill="none" stroke="#fff0bd">
        <g>
          <circle r="122" strokeOpacity=".8" />
          <circle r="115" strokeDasharray="1 6" strokeWidth="6" />
          <path d="M0 -121 L86 86 L-121 0 L86 -86 L0 121 L-86 -86 L121 0 L-86 86 Z" strokeOpacity=".65" />
          <circle r="165" strokeOpacity=".65" />
          <circle r="159" strokeDasharray="1 5" strokeWidth="3" />
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i} transform={`rotate(${45 * i})`}>
              <path d="M-16 -152 H16 L22 -138 L16 -124 H-16 L-22 -138 Z" fill="#24132f" />
              {[0, 1, 2].map((line) => (
                <path key={line} transform={`translate(0 ${-144 + line * 6})`} strokeWidth="3"
                  d={i & (1 << line) ? 'M-11 0 H11' : 'M-11 0 H-2 M2 0 H11'} />
              ))}
              <path d="M0 -173 L5 -165 L0 -157 L-5 -165 Z" fill="#fff0bd" />
            </g>
          ))}
        </g>
      </svg>
    </>
  );
}

const WORLDS = [
  { kind: 'ocean', light: '#69eaff', color: '#2173e7', tilt: -18 },
  { kind: 'ringed', light: '#ffce74', color: '#f89055', tilt: 22 },
  { kind: 'crystal', light: '#efacff', color: '#7136ce', tilt: -32 },
] as const;

export function OrbitingWorlds() {
  return (
    <>
      {WORLDS.map(world => (
        <div key={world.kind} className={`m2-qi-genesis ${world.kind}`} aria-hidden="true">
          <GenesisWorld {...world} />
        </div>
      ))}
    </>
  );
}

function GenesisWorld({ kind, light, color, tilt }: typeof WORLDS[number]) {
  const id = React.useId();
  return (
    <svg viewBox="-64 -64 128 128" width="100%" height="100%">
      <defs>
        <clipPath id={`${id}-globe`}><circle r="22" /></clipPath>
        <radialGradient id={`${id}-night`} cx="74%" cy="22%" r="80%">
          <stop stopColor="#ffffed" stopOpacity=".65" />
          <stop offset=".34" stopColor={light} stopOpacity=".05" />
          <stop offset=".68" stopColor="#130b35" stopOpacity=".38" />
          <stop offset=".93" stopColor="#090423" stopOpacity=".93" />
          <stop offset="1" stopColor="#241858" stopOpacity=".8" />
        </radialGradient>
        <radialGradient id={`${id}-aura`}>
          <stop stopColor="white" />
          <stop offset=".45" stopColor={light} stopOpacity=".75" />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </radialGradient>
        <g id={`${id}-surface`}>
          {kind === 'ringed' && (
            <>
              <path d="M-24 -16 Q0 -10 24 -16 M-24 6 Q0 12 24 6 M-24 15 Q0 19 24 15"
                stroke="#ffde91" strokeWidth="5" fill="none" />
              <path d="M-24 -7 Q0 -2 24 -7 M-24 1 Q0 5 24 1 M-24 12 Q0 17 24 12"
                stroke="#ad403e" strokeWidth="2" fill="none" />
              <ellipse cx="-8" cy="3" rx="6" ry="2.6" fill="#b73c2e" stroke="#ffe297" />
            </>
          )}
          {kind === 'crystal' && (
            <>
              <path fill="#d3adff" d="M-24 -24 H24 V-10 L15 -14 L9 -6 L0 -11 L-8 -4 L-14 -13 L-24 -10Z
                M-24 24 H24 V12 L16 6 L11 13 L3 9 L-5 16 L-15 7 L-24 12Z" />
              <path fill="#f3edff" d="M-24 -17 L-9 -20 L-8 -4 L-14 -13 L-24 -10Z M0 -11 L12 -22 L9 -6Z
                M-15 7 L-5 16 L-18 21Z M3 9 L11 13 L16 6 L10 20Z" />
              <path fill="none" stroke="#ff95ed" strokeWidth="2" d="M-24 2 L-14 -3 L-3 6 L7 0 L16 2 L21 -2 L24 2" />
            </>
          )}
          {kind === 'ocean' && (
            <>
              <path fill="#54edc1" d="M-21 -12 L-15 -16 L-8 -13 L-7 -8 L-12 -6 L-10 -2 L-6 0 L1 2 L-1 7 L-5 10 L-9 18 L-12 10 L-11 4 L-17 0Z
                M0 -13 L6 -18 L14 -15 L22 -16 L21 -6 L16 -7 L14 0 L8 -5 L3 -3 L2 -8 L-3 -8Z M4 -1 L13 2 L9 11 L5 14 L4 8 L0 5Z M15 11 L20 8 L22 14 L15 15Z" />
              <path d="M-24 -9 Q-9 -5 2 -11 T24 -9 M-24 4 Q-15 7 1 2 T24 4 M-24 13 Q-8 9 8 15 T24 13"
                stroke="#effffd" strokeWidth="2" opacity=".7" fill="none" />
            </>
          )}
        </g>
      </defs>
      <circle className="m2-qi-world-light" r="44" fill={`url(#${id}-aura)`} />
      <g className="m2-qi-world-dust">
        {Array.from({ length: 24 }, (_, i) => (
          <ellipse key={i} transform={`rotate(${i * 137.5})`} cx={24 + (i * 13) % 31}
            rx={i % 3 ? 1 : 1.7} ry={i % 4 ? 2 : 4} fill={i % 3 ? light : '#fffdea'} />
        ))}
      </g>
      <g className="m2-qi-world-birth">
        <g transform={`rotate(${tilt})`}>
          {kind === 'ringed' && <ellipse rx="40" ry="8" stroke="#f6ae69" strokeWidth="4" fill="none" />}
          <circle r="22" fill={color} />
          <g clipPath={`url(#${id}-globe)`}>
            <g className="m2-qi-world-turn">
              <use href={`#${id}-surface`} />
              <use href={`#${id}-surface`} x="48" />
            </g>
          </g>
          <circle r="22" fill={`url(#${id}-night)`} stroke={light} strokeWidth="1.2" />
          <g className="m2-qi-world-fissures" stroke="#fff6b2" strokeLinejoin="round">
            <circle r="22" fill="#ff5315" fillOpacity=".58" />
            <path fill="none" strokeWidth="1.6" d="M-13 -17 L-4 -9 L-6 -5 L2 1 L-1 7 L7 10 L11 19
              M2 1 L10 -5 L13 -3 L21 -6 M-1 7 L-9 6 L-12 12 L-19 11 M10 -5 L6 -11 L10 -19" />
          </g>
          {kind === 'ringed' && (
            <path d="M-42 0 A42 10 0 0 0 42 0 M-38 0 A38 7 0 0 0 38 0"
              fill="none" stroke="#fff3bc" strokeWidth="1.6" />
          )}
          {kind === 'crystal' && (
            <g className="m2-qi-crystal-shards">
              {[0, 90, 180, 270].map(angle => (
                <g key={angle} transform={`rotate(${angle}) translate(0 -32)`}>
                  <path d="M0 -8 L4 0 L0 6 L-4 0Z" fill="#bc71ff" stroke="#ffd9ff" />
                  <path d="M0 -8 V6 L-4 0Z" fill="#fff2ff" />
                </g>
              ))}
            </g>
          )}
          {kind === 'ocean' && (
            <g className="m2-qi-moon">
              <circle r="29" fill="none" stroke="#bcf9ff" strokeOpacity=".45" />
              <circle cx="29" r="3.6" fill="#edfcff" />
            </g>
          )}
        </g>
      </g>
      <circle className="m2-qi-world-blast" r="54" fill="none" stroke={light} strokeWidth="2" />
      <g className="m2-qi-world-fragments">
        {Array.from({ length: 18 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 137.5}) translate(${32 + (i * 11) % 26} 0) scale(${0.5 + (i % 5) * 0.2})`}
            fill={i % 3 ? '#ffba62' : light} stroke="#fff6cc" strokeWidth=".7" d="M-6 -1 L3 -2 L6 1 L1 2Z" />
        ))}
      </g>
      <path className="m2-qi-genesis-flash" fill="#fffdea" d="M0 -30 L3 -3 L42 0 L3 3 L0 19 L-3 3 L-42 0 L-3 -3Z" />
    </svg>
  );
}

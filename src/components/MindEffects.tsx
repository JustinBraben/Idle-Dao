interface EffectProps {
  tier: number;
  id: string;
}

export function MindAura({ tier, id }: EffectProps) {
  const core = `url(#${id}-core)`;
  if (tier === 2) return (
    <g transform="translate(261 89)" stroke="currentColor">
      {[0, 1].map(row => (
        <g key={row} transform={`scale(${1 - row * .25}) rotate(${row * 18})`}>
          {Array.from({ length: 10 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 36})`}>
              <path className="mind-petal" d="M0 0 Q-39 -26 0 -84 Q39 -26 0 0" fill="#f472b63d"
                style={{ animationDelay: `${-row * 1.5}s` }} />
            </g>
          ))}
        </g>
      ))}
      <circle r="65" fill={core} />
    </g>
  );
  if (tier === 3) return (
    <g transform="translate(261 36)">
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          {[0, 1, 2, 3].map(i => (
            <g key={i} className="mind-tether" style={{ animationDelay: `${-i - side * .6}s` }}>
              <path d={`M0 0 Q${50 + i * 30} ${i * 18 - 15} ${72 + i * 28} ${i * 37 + 23}`}
                stroke="currentColor" strokeOpacity=".68" fill="none" />
              <g transform={`translate(${72 + i * 28} ${i * 37 + 23})`}>
                <circle r="21" fill={core} />
                <path d="M0 4 Q-9 2 2 -17 Q0 -7 4 -2 Q6 4 0 4" fill="#e0f2fe" />
              </g>
            </g>
          ))}
        </g>
      ))}
    </g>
  );
  if (tier === 4) return (
    <g transform="translate(261 162)">
      <circle className="mind-ward" r="109" fill="#facc1512" stroke="currentColor" strokeWidth="3" />
      <circle r="116" fill="none" stroke="currentColor" strokeOpacity=".6" />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} transform={`rotate(${40 * i})`} style={{ animationDelay: `${-i * .73}s` }}>
          <path className="mind-wraith" d="M0 -110 Q-22 -125 6 -158 Q-4 -138 12 -140 Q16 -120 0 -110"
            stroke="#b099ef" fill="#180f30" />
          <path className="mind-shatter" d="M0 -110 l-16 -19 19 10 12 -20 -5 28 18 7 -23 -1 -8 15 -2 -16 -19 3Z"
            fill="#ffefaa" />
        </g>
      ))}
    </g>
  );
  if (tier === 5) return (
    <g color="#d8b4fe">
      <circle cx="261" cy="120" r="155" fill={core} opacity=".6" />
      <use href={`#${id}-figure`} transform="translate(261 -33) scale(1.57 1.27) translate(-261 0)" opacity=".53" />
      <g transform="translate(261 152)" stroke="currentColor" fill="none" strokeWidth="2">
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i} transform={`rotate(${36 * i})`}>
            <path className="mind-arc" d="M-22 -92 L-5 -121 -19 -119 14 -148 7 -132 35 -154"
              style={{ animationDelay: `${-i * .31}s` }} />
          </g>
        ))}
      </g>
    </g>
  );
  return null;
}

export function MindFocus({ tier, id }: EffectProps) {
  return (
    <g fill={`url(#${id}-core)`}>
      <circle cx="261" cy="78" r="16" />
      {tier === 1 && [0, 1, 2].map(i => (
        <ellipse key={i} className="mind-ripple" cx="261" cy="78" rx="87" ry="47"
          stroke="currentColor" fill="none" style={{ animationDelay: `${-i * 1.4}s` }} />
      ))}
      {tier === 6 && <>
        <g transform="translate(261 172)">
          <circle r="63" />
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} className="mind-wave" d={`M-32 ${i * 5 - 16} q16 -13 32 0 t32 0`}
              stroke={i % 2 ? '#98e9ff' : '#fff6ce'} fill="none" style={{ animationDelay: `${-i * .3}s` }} />
          ))}
          {Array.from({ length: 24 }, (_, i) => (
            <g key={i} transform={`rotate(${15 * i})`}>
              <path className="mind-ray" d="M0 -54 L-2 -109 0 -147 2 -109Z" fill="currentColor"
                style={{ animationDelay: `${-i * .37}s` }} />
            </g>
          ))}
        </g>
        <g className="mind-spirit">
          <circle cx="261" cy="18" r="38" />
          <use href={`#${id}-figure`} transform="translate(261 0) scale(.115) translate(-261 0)" />
        </g>
      </>}
    </g>
  );
}

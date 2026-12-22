import { useLayoutEffect, useRef } from 'react';

export function SoulMeter({ value, max = 100, color, label, loop = false }: {
  value: number; max?: number; color: string; label: string; loop?: boolean;
}) {
  const pct = Math.min(100, Math.max(0, value * 100 / max));
  const fill = useRef<HTMLDivElement>(null);
  const previous = useRef(pct);
  useLayoutEffect(() => {
    if (fill.current) {
      fill.current.style.transitionDuration = loop && pct < previous.current ? '0s' : '';
    }
    previous.current = pct;
  }, [pct, loop]);

  return (
    <div className="sf-meter" role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)}>
      <div ref={fill} key={label} style={{ transform: `scaleX(${pct / 100})`, background: color }} />
    </div>
  );
}

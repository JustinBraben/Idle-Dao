import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getScaledViewport, toUiRect } from '../utils/uiScale';

type TooltipTone = 'default' | 'gold' | 'emerald' | 'crimson' | 'azure' | 'violet';

interface ActiveTooltip {
  el: HTMLElement;
  text: string;
  sub?: string;
  tone: TooltipTone;
  rect: DOMRect;
}

const VALID_TONES: Record<string, TooltipTone> = {
  default: 'default',
  gold: 'gold',
  emerald: 'emerald',
  crimson: 'crimson',
  azure: 'azure',
  violet: 'violet',
};

export const ThemedTooltipLayer: React.FC = () => {
  const [active, setActive] = useState<ActiveTooltip | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; ready: boolean }>({
    left: 0,
    top: 0,
    ready: false,
  });

  useEffect(() => {
    const readFromElement = (el: HTMLElement): ActiveTooltip | null => {
      const text = el.getAttribute('data-tooltip')?.trim();
      if (!text) return null;
      const sub = el.getAttribute('data-tooltip-sub')?.trim() || undefined;
      const rawTone = el.getAttribute('data-tooltip-tone') ?? 'default';
      const tone: TooltipTone = VALID_TONES[rawTone] ?? 'default';
      return {
        el,
        text,
        sub,
        tone,
        rect: el.getBoundingClientRect(),
      };
    };

    const handlePointerOver = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || typeof target.closest !== 'function') return;
      const host = target.closest('[data-tooltip]') as HTMLElement | null;
      if (!host) {
        setActive((prev) => (prev ? null : prev));
        return;
      }
      const next = readFromElement(host);
      if (!next) {
        setActive((prev) => (prev ? null : prev));
        return;
      }
      setActive((prev) => {
        if (
          prev &&
          prev.el === next.el &&
          prev.text === next.text &&
          prev.sub === next.sub &&
          prev.tone === next.tone
        ) {
          return prev;
        }
        return next;
      });
    };

    const handlePointerOut = (e: PointerEvent) => {
      const related = e.relatedTarget as HTMLElement | null;
      if (related && typeof related.closest === 'function') {
        const nextHost = related.closest('[data-tooltip]') as HTMLElement | null;
        if (nextHost) {
          const next = readFromElement(nextHost);
          setActive(next);
          return;
        }
      }
      setActive(null);
    };

    const handleHide = () => setActive(null);

    document.addEventListener('pointerover', handlePointerOver, true);
    document.addEventListener('pointerout', handlePointerOut, true);
    document.addEventListener('pointerdown', handleHide, true);
    document.addEventListener('scroll', handleHide, true);
    window.addEventListener('blur', handleHide);
    window.addEventListener('resize', handleHide);

    return () => {
      document.removeEventListener('pointerover', handlePointerOver, true);
      document.removeEventListener('pointerout', handlePointerOut, true);
      document.removeEventListener('pointerdown', handleHide, true);
      document.removeEventListener('scroll', handleHide, true);
      window.removeEventListener('blur', handleHide);
      window.removeEventListener('resize', handleHide);
    };
  }, []);

  // Auto-dismiss if the hovered DOM node was unmounted during a tick/click
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      if (!active.el.isConnected) {
        setActive(null);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [active]);

  useLayoutEffect(() => {
    if (!active || !tipRef.current) return;
    const anchor = toUiRect(active.rect);
    const tipRect = toUiRect(tipRef.current.getBoundingClientRect());
    const { vw, vh } = getScaledViewport();
    const pad = 10;
    const gap = 8;

    let left = anchor.left + anchor.width / 2 - tipRect.width / 2;
    left = Math.max(pad, Math.min(vw - tipRect.width - pad, left));

    let top = anchor.bottom + gap;
    if (top + tipRect.height > vh - pad) {
      top = anchor.top - tipRect.height - gap;
    }
    top = Math.max(pad, Math.min(vh - tipRect.height - pad, top));

    setPos({ left, top, ready: true });
  }, [active]);

  if (!active) return null;

  return createPortal(
    <div
      ref={tipRef}
      role="tooltip"
      className={`m2-themed-tooltip tone-${active.tone}`}
      style={{
        left: pos.left,
        top: pos.top,
        opacity: pos.ready ? 1 : 0,
      }}
    >
      <div className="m2-themed-tt-title">{active.text}</div>
      {active.sub && <div className="m2-themed-tt-sub">{active.sub}</div>}
    </div>,
    document.body
  );
};

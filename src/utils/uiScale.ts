import { useLayoutEffect } from 'react';

// Reference desktop canvas where TopBar, Sidebar, Combat Stage, Shop, Spatial Ring,
// and all Melvor-style modals fit comfortably with zero wrapping or clipping.
const REF_WIDTH = 1520;
const REF_HEIGHT = 960;
const MOBILE_BREAKPOINT = 640;
const MIN_SCALE = 0.45;
const MAX_SCALE = 1.25;

export interface UiRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

let currentScale = 1;

export function computeUiScale(viewportWidth: number, viewportHeight: number): number {
  if (viewportWidth < MOBILE_BREAKPOINT) {
    return 1;
  }
  const raw = Math.min(viewportWidth / REF_WIDTH, viewportHeight / REF_HEIGHT);
  const clamped = Math.max(MIN_SCALE, Math.min(MAX_SCALE, raw));
  return Math.round(clamped * 10000) / 10000;
}

export function applyUiScale(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    currentScale = 1;
    return 1;
  }

  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);
  const scale = computeUiScale(vw, vh);
  currentScale = scale;

  const root = document.documentElement;
  root.style.zoom = scale === 1 ? '' : String(scale);
  root.style.setProperty('--ui-scale', String(scale));
  root.style.setProperty('--app-w', `${(vw / scale).toFixed(2)}px`);
  root.style.setProperty('--app-h', `${(vh / scale).toFixed(2)}px`);
  root.dataset.mobileLayout = vw < MOBILE_BREAKPOINT ? 'true' : 'false';
  return scale;
}

export function getUiScale(): number {
  return currentScale;
}

export function getScaledViewport(): { vw: number; vh: number } {
  if (typeof window === 'undefined') {
    return { vw: REF_WIDTH, vh: REF_HEIGHT };
  }
  const scale = currentScale || 1;
  return {
    vw: window.innerWidth / scale,
    vh: window.innerHeight / scale,
  };
}

export function toUiRect(rect: DOMRect): UiRect {
  const scale = currentScale || 1;
  return {
    left: rect.left / scale,
    right: rect.right / scale,
    top: rect.top / scale,
    bottom: rect.bottom / scale,
    width: rect.width / scale,
    height: rect.height / scale,
  };
}

export function useViewportScale(): void {
  useLayoutEffect(() => {
    applyUiScale();
    let rafId = 0;
    const handleResize = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        applyUiScale();
      });
    };
    window.addEventListener('resize', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
    };
  }, []);
}

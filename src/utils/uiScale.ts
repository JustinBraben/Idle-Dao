import { useLayoutEffect } from 'react';

// Reserve the full content-wrap width plus the sidebar before scaling the desktop.
const REF_WIDTH = 1520 + 218;
const REF_HEIGHT = 960;
const MOBILE_BREAKPOINT = 640;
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
  return Math.min(viewportWidth / REF_WIDTH, viewportHeight / REF_HEIGHT, MAX_SCALE);
}

export function applyUiScale(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    currentScale = 1;
    return 1;
  }

  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);
  const mobileLayout = vw < MOBILE_BREAKPOINT && window.matchMedia('(pointer: coarse)').matches;
  const scale = mobileLayout ? 1 : computeUiScale(vw, vh);
  currentScale = scale;

  const root = document.documentElement;
  root.style.zoom = scale === 1 ? '' : String(scale);
  root.style.setProperty('--ui-scale', String(scale));
  root.style.setProperty('--app-w', `${(vw / scale).toFixed(2)}px`);
  root.style.setProperty('--app-h', `${(vh / scale).toFixed(2)}px`);
  root.dataset.mobileLayout = String(mobileLayout);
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

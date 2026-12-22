import React, { useLayoutEffect, useRef } from 'react';

const HOLD_MS = 1000;

export const HoldToSellButton: React.FC<{
  onSell: () => void;
  disabled?: boolean;
}> = ({ onSell, disabled }) => {
  const fill = useRef<HTMLSpanElement>(null);
  const hold = useRef<{ timer: number; animation: Animation } | null>(null);

  function cancel() {
    if (!hold.current) return;
    window.clearTimeout(hold.current.timer);
    hold.current.animation.cancel();
    hold.current = null;
  }

  useLayoutEffect(() => {
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', cancel);
    return () => {
      cancel();
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', cancel);
    };
  }, [disabled]);

  function start() {
    if (disabled || hold.current || !fill.current) return;
    const timer = window.setTimeout(() => {
      cancel();
      onSell();
    }, HOLD_MS);
    const animation = fill.current.animate(
      [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
      HOLD_MS
    );
    hold.current = { timer, animation };
  }

  return (
    <button
      type="button"
      className="btn btn-sm m2-ring-hold-sell"
      disabled={disabled}
      title={`Hold for ${HOLD_MS / 1000} second to sell. Release early to cancel.`}
      onPointerDown={(e) => {
        if (e.isPrimary && e.button === 0) start();
      }}
      onPointerMove={(e) => {
        if (!hold.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        // Touch implicitly captures the pointer, so leaving the button may not fire pointerleave.
        const rect = e.currentTarget.getBoundingClientRect();
        if (e.clientX < rect.left || e.clientX > rect.right ||
            e.clientY < rect.top || e.clientY > rect.bottom) cancel();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') cancel();
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (!e.repeat) start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') cancel();
      }}
    >
      <span ref={fill} aria-hidden="true" />
      Hold to Sell Items
    </button>
  );
};

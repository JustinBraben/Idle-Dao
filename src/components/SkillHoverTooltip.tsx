import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SKILLS } from '../data/skills';
import { getLevelProgress, MAX_LEVEL } from '../engine/xp';
import { SkillId } from '../types/game';
import { getScaledViewport, toUiRect } from '../utils/uiScale';
import { SkillIcon } from './Icons';

export interface HoveredSkillState {
  skillId: SkillId;
  anchorRect: DOMRect;
}

interface SkillHoverTooltipProps {
  hovered: HoveredSkillState | null;
  xp: number;
}

export const SkillHoverTooltip: React.FC<SkillHoverTooltipProps> = ({ hovered, xp }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    if (!hovered) {
      setPos(null);
      return;
    }
    const { vw, vh } = getScaledViewport();
    const anchor = toUiRect(hovered.anchorRect);
    const el = ref.current;
    const measured = el ? toUiRect(el.getBoundingClientRect()) : null;
    const w = measured ? measured.width : 238;
    const h = measured ? measured.height : 106;

    // Position cleanly to the right of the sidebar row, clamped vertically inside viewport
    let left = anchor.right + 10;
    if (left + w > vw - 12) {
      left = Math.max(12, anchor.left + 32);
    }
    let top = anchor.top - 8;
    if (top + h > vh - 12) {
      top = Math.max(12, vh - h - 12);
    }
    if (top < 12) top = 12;

    setPos({ left, top });
  }, [hovered]);

  if (!hovered) return null;

  const meta = SKILLS[hovered.skillId];
  if (!meta) return null;

  const prog = getLevelProgress(xp);
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(100, prog.pct)) / 100);

  const anchor = toUiRect(hovered.anchorRect);
  const fallbackLeft = anchor.right + 10;
  const fallbackTop = Math.max(12, anchor.top - 8);

  const node = (
    <div
      ref={ref}
      className="m2-skill-tooltip"
      style={{
        left: pos?.left ?? fallbackLeft,
        top: pos?.top ?? fallbackTop,
      }}
      role="tooltip"
    >
      <div className="m2-skill-tt-header">
        <SkillIcon skill={hovered.skillId} size={20} color={meta.accentColor} />
        <strong>{meta.name}</strong>
      </div>

      <div className="m2-skill-tt-body">
        <div className="m2-skill-tt-xp-col">
          <div className="m2-skill-tt-xp-label">
            <span>Skill XP</span>
            <svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true">
              <rect x="1" y="6" width="3.5" height="7" rx="0.8" fill="#ef4444" />
              <rect x="6.2" y="1" width="3.5" height="12" rx="0.8" fill="#4ade80" />
              <rect x="11.4" y="4" width="3.5" height="9" rx="0.8" fill="#38bdf8" />
            </svg>
          </div>
          <div className="m2-skill-tt-xp-val mono">
            {prog.isMax ? (
              `${Math.floor(xp).toLocaleString()} (MAX)`
            ) : (
              <>
                {Math.floor(xp).toLocaleString()}{' '}
                <span style={{ color: 'var(--text-muted)' }}>/</span>{' '}
                {prog.nextLevelXp.toLocaleString()}
              </>
            )}
          </div>
        </div>

        {/* Circular Level Progress Ring (Matches Melvor Idle 2!) */}
        <div className="m2-skill-tt-ring">
          <svg width="50" height="50" viewBox="0 0 50 50" aria-hidden="true">
            <circle
              cx="25"
              cy="25"
              r={radius}
              fill="rgba(10, 14, 21, 0.85)"
              stroke="rgba(255, 255, 255, 0.12)"
              strokeWidth="4"
            />
            <circle
              cx="25"
              cy="25"
              r={radius}
              fill="none"
              stroke="#22d3ee"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 25 25)"
            />
          </svg>
          <div className="m2-skill-tt-ring-text mono">
            <span className="cur">{prog.level}</span>
            <span className="sep" />
            <span className="max">{MAX_LEVEL}</span>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return node;
  return createPortal(node, document.body);
};

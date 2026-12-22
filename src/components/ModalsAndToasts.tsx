import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import { SKILLS } from '../data/skills';
import { formatDuration, formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import type { ToastItem } from '../state/toasts';
import { SkillId } from '../types/game';
import { ItemGlyph } from './Icons';

export const OfflineRetreatModal: React.FC = () => {
  const { offlineSummary, dismissOfflineSummary } = useGame();
  if (!offlineSummary) return null;

  const xpEntries = Object.entries(offlineSummary.xpGained) as [SkillId, number][];
  const gainedItems = Object.entries(offlineSummary.itemsGained).filter(([, qty]) => qty > 0);
  const consumedItems = Object.entries(offlineSummary.itemsConsumed).filter(([, qty]) => qty > 0);

  return (
    <div className="modal-backdrop" onClick={dismissOfflineSummary}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title" style={{ fontSize: 19, color: 'var(--gold)' }}>
              <Sparkles size={18} color="var(--gold)" /> Welcome Back, Fellow Daoist
            </h2>
            <p className="panel-subtitle">
              Secluded Retreat Summary • {offlineSummary.actionLabel}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-xs btn-ghost"
            onClick={dismissOfflineSummary}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="grid-3" style={{ gap: 8 }}>
            <div className="stat-box">
              <div className="stat-label">Time Simulated</div>
              <div className="stat-value" style={{ fontSize: 14 }}>
                {formatDuration(offlineSummary.simulatedSeconds)}
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Path Essence</div>
              <div className="stat-value" style={{ fontSize: 12.5, color: 'var(--jade)' }}>
                +{formatNumber(offlineSummary.qiGained)} Qi / +{formatNumber(offlineSummary.bodyEssenceGained)} Body / +{formatNumber(offlineSummary.soulEssenceGained)} Soul
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Spirit Stones</div>
              <div className="stat-value" style={{ fontSize: 14, color: 'var(--gold)' }}>
                +{formatNumber(offlineSummary.spiritStonesGained)}
              </div>
            </div>
          </div>

          {offlineSummary.monstersSlain > 0 && (
            <div className="badge crimson" style={{ alignSelf: 'flex-start' }}>
              Defeated {formatNumber(offlineSummary.monstersSlain)} enemies while away
            </div>
          )}

          {offlineSummary.stoppedReason && (
            <div
              style={{
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(224, 90, 71, 0.1)',
                border: '1px solid rgba(224, 90, 71, 0.35)',
                fontSize: 12.5,
                color: '#fecaca',
              }}
            >
              Retreat paused early: {offlineSummary.stoppedReason}
            </div>
          )}

          {xpEntries.length > 0 && (
            <div>
              <div className="stat-label" style={{ marginBottom: 6 }}>
                Dao Experience Gained
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {xpEntries.map(([skillId, xp]) => (
                  <span key={skillId} className="badge jade">
                    {SKILLS[skillId].name}: +{formatNumber(xp)} XP
                  </span>
                ))}
              </div>
            </div>
          )}

          {gainedItems.length > 0 && (
            <div>
              <div className="stat-label" style={{ marginBottom: 6 }}>
                Treasures &amp; Materials Acquired
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {gainedItems.map(([id, qty]) => {
                  const item = ITEMS[id];
                  if (!item) return null;
                  const rar = RARITY_META[item.rarity];
                  return (
                    <span
                      key={id}
                      className="badge"
                      style={{ color: rar.color, borderColor: rar.border, background: rar.bg }}
                    >
                      +{formatNumber(qty)} {item.name}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {consumedItems.length > 0 && (
            <div>
              <div className="stat-label" style={{ marginBottom: 6 }}>
                Materials &amp; Pills Consumed
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {consumedItems.map(([id, qty]) => {
                  const item = ITEMS[id];
                  if (!item) return null;
                  return (
                    <span key={id} className="badge">
                      -{formatNumber(qty)} {item.name}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            className="btn btn-gold"
            onClick={dismissOfflineSummary}
            style={{ width: '100%', marginTop: 4 }}
          >
            Resume Cultivation
          </button>
        </div>
      </div>
    </div>
  );
};

const ToastCard = React.memo(function ToastCard({
  toast,
  bankCount,
  onDismiss,
}: {
  toast: ToastItem;
  bankCount: number;
  onDismiss: (id: string) => void;
}) {
  const { gain, title, detail } = toast;
  const rarity = gain && RARITY_META[gain.item.rarity];
  return (
    <div className={`toast ${toast.kind}${gain ? ' item-toast' : ''}`}>
      {gain && rarity ? (
        <>
          <div className="item-icon-box sm" style={{ background: rarity.bg, borderColor: rarity.border }}>
            <ItemGlyph icon={gain.item.icon} size={19} color={rarity.color} />
          </div>
          <div title={detail && `${title} ${detail}`}>
            <div className="toast-title">
              <span className="item-toast-gain">+{gain.quantity.toLocaleString()}</span> {gain.item.name}
            </div>
            <div className="toast-detail">{bankCount.toLocaleString()} in Spatial Ring</div>
          </div>
        </>
      ) : (
        <div>
          <div className="toast-title">{title}</div>
          {detail && <div className="toast-detail">{detail}</div>}
        </div>
      )}
      <button
        type="button"
        className="btn btn-xs btn-ghost"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
      >
        <X size={13} />
      </button>
    </div>
  );
});

export const ToastStack: React.FC = () => {
  const { state, toasts, dismissToast } = useGame();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <ToastCard
          key={toast.id}
          toast={toast}
          bankCount={toast.gain ? state.inventory[toast.gain.item.id] ?? 0 : 0}
          onDismiss={dismissToast}
        />
      ))}
    </div>
  );
};

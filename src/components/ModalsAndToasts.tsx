import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import { SKILLS } from '../data/skills';
import { formatDuration, formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { SkillId } from '../types/game';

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

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useGame();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          <div>
            <div className="toast-title">{t.title}</div>
            {t.detail && <div className="toast-detail">{t.detail}</div>}
          </div>
          <button
            type="button"
            className="btn btn-xs btn-ghost"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
};

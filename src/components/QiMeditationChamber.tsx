import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Check,
  Clock,
  Lock,
  Play,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import {
  QI_MANUAL_IDS,
  QI_MEDITATION_THEME_META,
  STARTER_QI_MANUAL_ID,
} from '../data/qiCultivation';
import { getPathStage, isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import { getPathTrainingAction } from '../data/skills';
import {
  getActionModifiers,
  getEquippedQiManual,
  getSkillLevel,
  isQiManualUnlocked,
} from '../engine/modifiers';
import { formatNumber, formatSecondsDecimal } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { QiMeditationTheme } from '../types/game';
import { ItemGlyph } from './Icons';

const MOTE_CONFIGS = [
  { left: '18%', bottom: '20%', size: 5, delay: 0.0, dur: 3.1, alt: false },
  { left: '28%', bottom: '16%', size: 6, delay: 0.45, dur: 2.8, alt: true },
  { left: '41%', bottom: '14%', size: 5, delay: 0.9, dur: 3.3, alt: false },
  { left: '59%', bottom: '14%', size: 5, delay: 1.35, dur: 2.9, alt: true },
  { left: '72%', bottom: '16%', size: 6, delay: 1.8, dur: 2.8, alt: false },
  { left: '82%', bottom: '20%', size: 5, delay: 2.2, dur: 3.2, alt: true },
  { left: '24%', bottom: '32%', size: 4, delay: 0.3, dur: 2.5, alt: true },
  { left: '76%', bottom: '32%', size: 4, delay: 0.75, dur: 2.6, alt: false },
  { left: '47%', bottom: '12%', size: 6, delay: 1.15, dur: 2.4, alt: true },
  { left: '53%', bottom: '12%', size: 5, delay: 1.6, dur: 2.7, alt: false },
  { left: '15%', bottom: '26%', size: 6, delay: 0.2, dur: 2.3, alt: false },
  { left: '85%', bottom: '26%', size: 6, delay: 0.65, dur: 2.3, alt: true },
  { left: '35%', bottom: '24%', size: 7, delay: 1.05, dur: 2.2, alt: true },
  { left: '65%', bottom: '24%', size: 7, delay: 1.45, dur: 2.2, alt: false },
  { left: '11%', bottom: '18%', size: 5, delay: 0.5, dur: 2.1, alt: true },
  { left: '89%', bottom: '18%', size: 5, delay: 0.95, dur: 2.1, alt: false },
  { left: '44%', bottom: '28%', size: 7, delay: 1.25, dur: 2.0, alt: true },
  { left: '56%', bottom: '28%', size: 7, delay: 1.7, dur: 2.0, alt: false },
];

const MeditatingSilhouetteStage: React.FC<{
  theme: QiMeditationTheme;
  tier: number;
  isTraining: boolean;
  manualName: string;
  accentColor: string;
}> = ({ theme, tier, isTraining, manualName, accentColor }) => {
  const themeMeta = QI_MEDITATION_THEME_META[theme];
  const clampedTier = Math.max(1, Math.min(8, tier));
  const moteCount = Math.min(MOTE_CONFIGS.length, 2 + clampedTier * 2); // T1=4 .. T8=18
  const haloScale = 0.78 + clampedTier * 0.1; // T1=0.88 .. T8=1.58
  const floatPx = 2 + clampedTier * 1.1; // T1=3.1px .. T8=10.8px
  const auraFlameOpacity = Math.min(0.95, 0.22 + clampedTier * 0.1);
  const showEnergyPillars = clampedTier >= 5;
  const showShockwaves = clampedTier >= 3;
  const showShoulderPlumes = clampedTier >= 4;

  return (
    <div
      className={`m2-qi-stage theme-${theme} tier-${clampedTier} ${isTraining ? 'training' : 'idle'}`}
      style={
        {
          '--qi-primary': themeMeta.primary,
          '--qi-secondary': themeMeta.secondary,
          '--qi-glow': themeMeta.glow,
          '--qi-halo-scale': haloScale,
          '--qi-float-px': `-${floatPx.toFixed(1)}px`,
          '--qi-flame-opacity': auraFlameOpacity,
        } as React.CSSProperties
      }
    >
      {/* Technique-Specific Animated Backdrop Layers */}
      <div className="m2-qi-stage-bg" aria-hidden="true">
        <div className="m2-qi-ambient-halo" />

        {showEnergyPillars && (
          <>
            <div className="m2-qi-pillar pillar-left" />
            <div className="m2-qi-pillar pillar-center" />
            <div className="m2-qi-pillar pillar-right" />
          </>
        )}

        {showShockwaves && (
          <>
            <div className="m2-qi-shockwave sw-1" />
            {clampedTier >= 6 && <div className="m2-qi-shockwave sw-2" />}
          </>
        )}

        {showShoulderPlumes && (
          <>
            <div className="m2-qi-aura-plume plume-left" />
            <div className="m2-qi-aura-plume plume-right" />
            {clampedTier >= 6 && <div className="m2-qi-aura-plume plume-crown" />}
          </>
        )}

        {theme === 'azure_mist' && (
          <>
            <div className="m2-qi-mist-wave wave-1" />
            <div className="m2-qi-mist-wave wave-2" />
          </>
        )}

        {theme === 'five_elements' && (
          <div className="m2-qi-elements-ring">
            <span className="m2-qi-elem-orb orb-wood" />
            <span className="m2-qi-elem-orb orb-fire" />
            <span className="m2-qi-elem-orb orb-earth" />
            <span className="m2-qi-elem-orb orb-metal" />
            <span className="m2-qi-elem-orb orb-water" />
          </div>
        )}

        {theme === 'golden_lotus' && (
          <svg className="m2-qi-lotus-svg" viewBox="0 0 280 280">
            <g transform="translate(140 140)">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <path
                  key={deg}
                  d="M0 -20 C 21 -52, 26 -96, 0 -124 C -26 -96, -21 -52, 0 -20 Z"
                  transform={`rotate(${deg})`}
                  fill="rgba(245, 200, 92, 0.16)"
                  stroke="rgba(245, 200, 92, 0.62)"
                  strokeWidth="1.25"
                />
              ))}
              <circle
                cx="0"
                cy="0"
                r="58"
                fill="none"
                stroke="rgba(251, 191, 36, 0.52)"
                strokeWidth="1.4"
                strokeDasharray="4 4"
              />
            </g>
          </svg>
        )}

        {theme === 'void_vortex' && (
          <>
            <div className="m2-qi-vortex-ring outer" />
            <div className="m2-qi-vortex-ring mid" />
            <div className="m2-qi-vortex-ring inner" />
          </>
        )}

        {theme === 'celestial_thunder' && (
          <>
            <div className="m2-qi-thunder-halo outer" />
            <div className="m2-qi-thunder-halo inner" />
            <svg className="m2-qi-lightning-svg" viewBox="0 0 420 340">
              <polyline
                className="m2-qi-bolt bolt-1"
                points="66,34 108,94 88,104 134,182 114,196 144,252"
                fill="none"
                stroke="#7dd3fc"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                className="m2-qi-bolt bolt-2"
                points="354,38 312,98 332,108 286,184 306,198 276,254"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                className="m2-qi-bolt bolt-3"
                points="210,16 194,58 218,68 202,118"
                fill="none"
                stroke="#e0f2fe"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                className="m2-qi-bolt bolt-4"
                points="126,24 156,70 140,80 168,132"
                fill="none"
                stroke="#bae6fd"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                className="m2-qi-bolt bolt-5"
                points="294,24 264,70 280,80 252,132"
                fill="none"
                stroke="#bae6fd"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </>
        )}

        {theme === 'imperial_sun' && (
          <>
            <div className="m2-qi-sun-rays" />
            <div className="m2-qi-sun-corona" />
          </>
        )}

        {theme === 'star_sea' && (
          <>
            <div className="m2-qi-star-orbit orbit-1" />
            <div className="m2-qi-star-orbit orbit-2" />
            <div className="m2-qi-star-orbit orbit-3" />
            <svg className="m2-qi-constellation-svg" viewBox="0 0 440 340">
              <g stroke="rgba(129, 140, 248, 0.45)" strokeWidth="1.2" fill="none">
                <polyline points="46,74 106,44 158,92 128,154" />
                <polyline points="282,58 344,38 392,98 338,148 376,208" />
                <polyline points="56,226 110,192 84,274" />
              </g>
              {[
                [46, 74, 3],
                [106, 44, 3.6],
                [158, 92, 2.6],
                [128, 154, 2.5],
                [282, 58, 3],
                [344, 38, 3.8],
                [392, 98, 2.9],
                [338, 148, 2.6],
                [376, 208, 2.8],
                [56, 226, 3],
                [110, 192, 2.5],
                [84, 274, 2.7],
              ].map(([cx, cy, r], idx) => (
                <circle
                  key={idx}
                  className={`m2-qi-star-dot s-${(idx % 3) + 1}`}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="#e0e7ff"
                />
              ))}
            </svg>
          </>
        )}

        {theme === 'creation_dao' && (
          <>
            <div className="m2-qi-sun-rays creation" />
            <div className="m2-qi-dao-wheel" />
            <div className="m2-qi-vortex-ring outer" />
            <div className="m2-qi-vortex-ring mid" />
            <div className="m2-qi-vortex-ring inner" />
            <svg className="m2-qi-lightning-svg" viewBox="0 0 420 340">
              <polyline
                className="m2-qi-bolt bolt-1"
                points="68,36 112,96 92,108 136,182"
                fill="none"
                stroke="#f9a8d4"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                className="m2-qi-bolt bolt-2"
                points="352,36 308,96 328,108 284,182"
                fill="none"
                stroke="#fde68a"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </>
        )}

        {MOTE_CONFIGS.slice(0, moteCount).map((m, i) => (
          <div
            key={i}
            className="m2-qi-mote"
            style={{
              left: m.left,
              bottom: m.bottom,
              width: m.size + (clampedTier >= 6 ? 1 : 0),
              height: m.size + (clampedTier >= 6 ? 1 : 0),
              background: m.alt ? themeMeta.secondary : themeMeta.primary,
              animationDelay: `${m.delay}s`,
              animationDuration: `${Math.max(1.6, m.dur - clampedTier * 0.12)}s`,
            }}
          />
        ))}
      </div>

      {/* Status Pill Top-Left & Technique Animation Pill Top-Right */}
      <div className="m2-qi-stage-overlay-top">
        <span
          className="badge"
          style={{
            color: isTraining ? '#6ee7b7' : 'var(--text-muted)',
            borderColor: isTraining ? 'rgba(52, 211, 153, 0.45)' : 'var(--border-subtle)',
            background: isTraining ? 'rgba(16, 185, 129, 0.14)' : 'rgba(10, 14, 22, 0.72)',
            fontSize: 10.5,
          }}
        >
          <Sparkles size={10} />
          {isTraining ? `Meditating: ${manualName}` : 'Meditation Idle'}
        </span>
        <span
          className="badge"
          style={{
            color: accentColor,
            borderColor: `${accentColor}44`,
            background: 'rgba(10, 14, 22, 0.72)',
            fontSize: 10.5,
          }}
        >
          T{clampedTier} • {themeMeta.label}
        </span>
      </div>

      {/* Meditating Cultivator Silhouette (Lotus Posture) */}
      <svg
        className="m2-qi-silhouette-svg"
        viewBox="0 0 240 215"
        aria-label="Meditating cultivator silhouette"
      >
        <defs>
          <radialGradient id="qiDantianGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="45%" stopColor={themeMeta.primary} stopOpacity="0.85" />
            <stop offset="100%" stopColor={themeMeta.secondary} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="qiBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1b2637" />
            <stop offset="100%" stopColor="#0a1019" />
          </linearGradient>
          <linearGradient id="qiDaisGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(148,163,184,0.04)" />
            <stop offset="50%" stopColor={themeMeta.primary} stopOpacity="0.34" />
            <stop offset="100%" stopColor="rgba(148,163,184,0.04)" />
          </linearGradient>
        </defs>

        {/* Stone Meditation Dais / Cushion Glow */}
        <ellipse cx="120" cy="186" rx="82" ry="13" fill="url(#qiDaisGrad)" />
        <ellipse
          cx="120"
          cy="185"
          rx="68"
          ry="8"
          fill="#0b121c"
          stroke={themeMeta.primary}
          strokeOpacity={isTraining ? 0.55 : 0.22}
          strokeWidth="1.2"
        />

        {/* Cultivator Body Group (Subtle Hover / Breathing Motion when Meditating) */}
        <g className="m2-qi-cultivator-body">
          {/* Daoist Hairpin */}
          <line
            x1="103"
            y1="38"
            x2="137"
            y2="34"
            stroke={themeMeta.secondary}
            strokeOpacity={isTraining ? 0.85 : 0.45}
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Topknot */}
          <circle
            cx="120"
            cy="36"
            r="7.5"
            fill="url(#qiBodyGrad)"
            stroke={themeMeta.primary}
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          {/* Head */}
          <ellipse
            cx="120"
            cy="57"
            rx="14.5"
            ry="16.5"
            fill="url(#qiBodyGrad)"
            stroke={themeMeta.primary}
            strokeOpacity="0.5"
            strokeWidth="1.1"
          />
          {/* Neck & Torso with Flowing Daoist Robes */}
          <path
            d="M113 72 L127 72 L134 80 C150 86, 160 104, 162 126 C164 138, 174 148, 177 159 C179 169, 168 179, 152 181 L88 181 C72 179, 61 169, 63 159 C66 148, 76 138, 78 126 C80 104, 90 86, 106 80 Z"
            fill="url(#qiBodyGrad)"
            stroke={themeMeta.primary}
            strokeOpacity={isTraining ? 0.65 : 0.3}
            strokeWidth="1.35"
          />
          {/* Robe Lapel Collar Lines */}
          <path
            d="M107 80 L120 108 L133 80"
            fill="none"
            stroke={themeMeta.primary}
            strokeOpacity={isTraining ? 0.55 : 0.22}
            strokeWidth="1.2"
          />
          {/* Wide Sleeves & Clasped Meditation Hands over Dantian */}
          <path
            d="M91 102 C 84 122, 86 139, 104 146 C 112 149, 128 149, 136 146 C 154 139, 156 122, 149 102"
            fill="none"
            stroke={themeMeta.primary}
            strokeOpacity={isTraining ? 0.5 : 0.2}
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          {/* Crossed Lotus Legs Fold */}
          <path
            d="M68 164 C 84 152, 104 156, 120 166 C 136 156, 156 152, 172 164"
            fill="none"
            stroke={themeMeta.primary}
            strokeOpacity={isTraining ? 0.48 : 0.2}
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          {/* Meridian Spine Line (Subtle Qi Channel when Meditating) */}
          <line
            className="m2-qi-meridian-line"
            x1="120"
            y1="74"
            x2="120"
            y2="136"
            stroke={themeMeta.primary}
            strokeWidth="1.6"
            strokeDasharray="3 4"
          />
          {/* Glowing Dantian Core */}
          <circle
            className="m2-qi-dantian-glow"
            cx="120"
            cy="134"
            r={isTraining ? 18 + clampedTier * 1.6 : 12}
            fill="url(#qiDantianGrad)"
          />
          <circle
            className="m2-qi-dantian-core"
            cx="120"
            cy="134"
            r={isTraining ? 4.4 + clampedTier * 0.35 : 3.2}
            fill="#ffffff"
            fillOpacity={isTraining ? 0.95 : 0.45}
          />
        </g>
      </svg>
    </div>
  );
};

export const QiMeditationChamber: React.FC = () => {
  const { state, onEquipQiManual, onStartPathTraining } = useGame();
  const [manualModalOpen, setManualModalOpen] = useState(false);

  const skillLevel = getSkillLevel(state, 'qiCultivation');
  const pathStage = state.paths.cultivation.stageIndex;
  const equippedManual = getEquippedQiManual(state) ?? ITEMS[STARTER_QI_MANUAL_ID];
  const manualMeta = equippedManual?.qiManual;
  const actionId = manualMeta?.actionId ?? 'med_azure_cloud';
  const action = getPathTrainingAction(actionId);
  const rar = equippedManual ? RARITY_META[equippedManual.rarity] : RARITY_META.mortal;

  const ownedManualCount = QI_MANUAL_IDS.filter((id) => isQiManualUnlocked(state, id)).length;

  const isTraining =
    state.activeAction.type === 'qiCultivation' && state.activeAction.actionId === actionId;
  const mods = action
    ? getActionModifiers(state, 'qiCultivation', action.id, action.baseIntervalMs)
    : null;

  const qiGain = action && mods ? Math.round(action.baseEssence * mods.meditationQiMultiplier) : 0;
  const xpGain = action && mods ? Math.round(action.xp * mods.xpMultiplier) : 0;
  const qiPerMin = mods ? Math.round((qiGain * 60_000) / mods.intervalMs) : 0;
  const progressPct =
    isTraining && state.activeAction.type === 'qiCultivation' && mods
      ? Math.min(100, (state.activeAction.elapsedMs / mods.intervalMs) * 100)
      : 0;

  const reqStage = action ? getPathStage('cultivation', action.minPathStageIndex) : null;
  const canTrain = Boolean(
    action &&
      isWorldRealmUnlocked(state.worldRealm, action.worldRealm) &&
      skillLevel >= action.levelReq &&
      pathStage >= action.minPathStageIndex
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Slotted Qi Cultivation Manual Card */}
      <div
        className="panel"
        style={{
          padding: '12px 14px',
          borderColor: manualMeta ? `${manualMeta.accentColor}55` : rar.border,
          background:
            'linear-gradient(135deg, rgba(45, 212, 191, 0.08) 0%, rgba(16, 22, 32, 0.96) 55%)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 240, flex: 1 }}>
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 10,
              border: `1.5px solid ${rar.border}`,
              background: rar.bg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              flexShrink: 0,
            }}
          >
            <ItemGlyph icon={equippedManual?.icon ?? 'scroll'} size={22} color={rar.color} />
            {manualMeta && (
              <span
                className="mono"
                style={{
                  position: 'absolute',
                  bottom: 2,
                  right: 4,
                  fontSize: 9.5,
                  fontWeight: 800,
                  color: '#fff',
                  textShadow: '0 1px 2px #000',
                }}
              >
                T{manualMeta.tier}
              </span>
            )}
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--text-muted)',
                }}
              >
                Slotted Qi Manual
              </span>
              <span className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                {ownedManualCount}/{QI_MANUAL_IDS.length} Discovered
              </span>
              {action && (
                <span
                  className="badge"
                  style={{
                    fontSize: 9.5,
                    color: WORLD_REALMS[action.worldRealm].color,
                    borderColor: `${WORLD_REALMS[action.worldRealm].color}44`,
                  }}
                >
                  {WORLD_REALMS[action.worldRealm].name}
                </span>
              )}
            </div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: rar.color, marginTop: 1 }}>
              {equippedManual?.name ?? 'Azure Cloud Breathing'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {action?.subtitle ?? equippedManual?.description}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-gold"
          onClick={() => setManualModalOpen(true)}
        >
          <BookOpen size={14} /> Change Manual
        </button>
      </div>

      {/* Compact Centered Meditating Cultivator Sanctuary + Start/Stop Button */}
      <div
        className="panel m2-qi-chamber-card"
        style={{
          borderColor: isTraining
            ? `${manualMeta?.accentColor ?? '#2dd4bf'}77`
            : 'var(--border-subtle)',
        }}
      >
        <MeditatingSilhouetteStage
          theme={manualMeta?.animationTheme ?? 'azure_mist'}
          tier={manualMeta?.tier ?? 1}
          isTraining={isTraining}
          manualName={equippedManual?.name ?? 'Azure Cloud Breathing'}
          accentColor={manualMeta?.accentColor ?? '#2dd4bf'}
        />

        {/* Cycle Progress & Yield Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="progress-track lg">
            <div
              className="progress-fill"
              style={{
                width: `${progressPct}%`,
                background: `linear-gradient(90deg, ${manualMeta?.accentColor ?? '#2dd4bf'}99, ${manualMeta?.accentColor ?? '#2dd4bf'})`,
              }}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 8,
            }}
          >
            <div className="stat-box" style={{ padding: '7px 10px' }}>
              <div className="stat-label">Spirit Qi / Cycle</div>
              <div className="stat-value mono" style={{ fontSize: 13.5, color: '#2dd4bf' }}>
                +{formatNumber(qiGain)}{' '}
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 500 }}>
                  ({formatNumber(qiPerMin)}/m)
                </span>
              </div>
            </div>
            <div className="stat-box" style={{ padding: '7px 10px' }}>
              <div className="stat-label">Qi Cultivation XP</div>
              <div className="stat-value mono" style={{ fontSize: 13.5, color: '#fde68a' }}>
                +{formatNumber(xpGain)} XP
              </div>
            </div>
            <div className="stat-box" style={{ padding: '7px 10px' }}>
              <div className="stat-label">Cycle Time</div>
              <div
                className="stat-value mono"
                style={{ fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Clock size={12} color="var(--azure)" />
                {mods ? formatSecondsDecimal(mods.intervalMs) : '--'}
              </div>
            </div>
          </div>
        </div>

        {/* Start / Stop Training Button */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button
            type="button"
            className={`btn ${isTraining ? 'btn-crimson' : 'btn-jade'}`}
            style={{ minWidth: 230, padding: '10px 24px', fontSize: 13.5, fontWeight: 700 }}
            disabled={!canTrain && !isTraining}
            onClick={() => {
              if (action) onStartPathTraining(action.id);
            }}
          >
            {isTraining ? (
              <>
                <Square size={14} /> Stop Cultivating
              </>
            ) : canTrain ? (
              <>
                <Play size={14} /> Start Cultivating
              </>
            ) : (
              <>
                <Lock size={14} /> Requires Lv {action?.levelReq ?? 1}
                {reqStage && pathStage < (action?.minPathStageIndex ?? 0)
                  ? ` & ${reqStage.fullTitle}`
                  : ''}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Qi Cultivation Manual Picker Modal (2-Column Grid — Zero Scrollbar) */}
      {manualModalOpen &&
        createPortal(
          <div className="modal-backdrop" onClick={() => setManualModalOpen(false)}>
            <div
              className="m2-equip-picker m2-manual-picker"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="m2-equip-picker-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <BookOpen size={17} color="#2dd4bf" />
                  <h3 className="serif" style={{ margin: 0, fontSize: 16 }}>
                    Qi Cultivation Manuals ({ownedManualCount}/{QI_MANUAL_IDS.length})
                  </h3>
                </div>
                <button
                  type="button"
                  className="m2-equip-picker-close"
                  onClick={() => setManualModalOpen(false)}
                  aria-label="Close Qi Manual Picker"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="m2-manual-picker-grid">
                {QI_MANUAL_IDS.map((manualId) => {
                  const mItem = ITEMS[manualId];
                  if (!mItem?.qiManual) return null;
                  const meta = mItem.qiManual;
                  const mAct = getPathTrainingAction(meta.actionId);
                  const mRar = RARITY_META[mItem.rarity];
                  const unlocked = isQiManualUnlocked(state, manualId);
                  const isEquipped = equippedManual?.id === manualId;
                  const planeOk = isWorldRealmUnlocked(state.worldRealm, mItem.worldRealm);
                  const lvlOk = skillLevel >= meta.levelReq;
                  const stageOk = pathStage >= meta.minPathStageIndex;
                  const reqSt = getPathStage('cultivation', meta.minPathStageIndex);
                  const canEquip = unlocked && planeOk && lvlOk && stageOk;
                  const mMods = mAct
                    ? getActionModifiers(state, 'qiCultivation', mAct.id, mAct.baseIntervalMs)
                    : null;
                  const mQi =
                    mAct && mMods
                      ? Math.round(mAct.baseEssence * mMods.meditationQiMultiplier)
                      : 0;
                  const mXp = mAct && mMods ? Math.round(mAct.xp * mMods.xpMultiplier) : 0;

                  return (
                    <div
                      key={manualId}
                      className="m2-manual-card"
                      style={{
                        borderColor: isEquipped
                          ? meta.accentColor
                          : unlocked
                            ? mRar.border
                            : 'var(--border-subtle)',
                        background: isEquipped
                          ? `${meta.accentColor}16`
                          : unlocked
                            ? 'var(--bg-card)'
                            : 'rgba(12, 16, 24, 0.65)',
                        opacity: unlocked ? 1 : 0.72,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 7,
                            border: `1.5px solid ${unlocked ? mRar.border : 'var(--border-subtle)'}`,
                            background: unlocked ? mRar.bg : 'var(--bg-inset)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            position: 'relative',
                            flexShrink: 0,
                          }}
                        >
                          {unlocked ? (
                            <ItemGlyph icon={mItem.icon} size={17} color={mRar.color} />
                          ) : (
                            <Lock size={14} color="var(--text-muted)" />
                          )}
                          <span
                            className="mono"
                            style={{
                              position: 'absolute',
                              bottom: 1,
                              right: 3,
                              fontSize: 8.5,
                              fontWeight: 800,
                              color: '#fff',
                            }}
                          >
                            T{meta.tier}
                          </span>
                        </div>

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: 12.5, color: unlocked ? mRar.color : 'var(--text-secondary)' }}>
                              {mItem.name}
                            </strong>
                            <span
                              className="badge"
                              style={{
                                fontSize: 9,
                                padding: '1px 5px',
                                color: WORLD_REALMS[mItem.worldRealm].color,
                                borderColor: `${WORLD_REALMS[mItem.worldRealm].color}44`,
                              }}
                            >
                              {WORLD_REALMS[mItem.worldRealm].name.split(' ')[0]}
                            </span>
                            <span
                              className="badge"
                              style={{
                                fontSize: 9,
                                padding: '1px 5px',
                                color: meta.accentColor,
                                borderColor: `${meta.accentColor}44`,
                              }}
                            >
                              {QI_MEDITATION_THEME_META[meta.animationTheme].label}
                            </span>
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                            <span className="badge jade" style={{ fontSize: 9.5, padding: '1px 5px' }}>
                              +{formatNumber(mQi)} Qi
                            </span>
                            <span className="badge gold" style={{ fontSize: 9.5, padding: '1px 5px' }}>
                              +{formatNumber(mXp)} XP
                            </span>
                            {mMods && (
                              <span className="badge" style={{ fontSize: 9.5, padding: '1px 5px' }}>
                                {formatSecondsDecimal(mMods.intervalMs)}
                              </span>
                            )}
                          </div>

                          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3 }}>
                            {unlocked ? (
                              <>
                                Req: Qi Lv {meta.levelReq}
                                {meta.minPathStageIndex > 0 ? ` • ${reqSt.fullTitle}` : ''}
                              </>
                            ) : (
                              <>Source: {meta.sourceHint}</>
                            )}
                          </div>
                        </div>
                      </div>

                      <div style={{ flexShrink: 0 }}>
                        {isEquipped ? (
                          <span className="badge jade" style={{ padding: '4px 8px', fontSize: 10.5 }}>
                            <Check size={11} /> Slotted
                          </span>
                        ) : canEquip ? (
                          <button
                            type="button"
                            className="btn btn-xs btn-jade"
                            onClick={() => {
                              onEquipQiManual(manualId);
                              setManualModalOpen(false);
                            }}
                          >
                            Slot
                          </button>
                        ) : unlocked ? (
                          <span className="badge crimson" style={{ fontSize: 9.5 }}>
                            <Lock size={9} />{' '}
                            {!planeOk
                              ? WORLD_REALMS[mItem.worldRealm].name.split(' ')[0]
                              : !lvlOk
                                ? `Lv ${meta.levelReq}`
                                : reqSt.fullTitle}
                          </span>
                        ) : (
                          <span className="badge" style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
                            <Lock size={9} /> Locked
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

import React from 'react';
import {
  Clock,
  Lock,
  Play,
  Sparkles,
  Square,
} from 'lucide-react';
import { ITEMS } from '../data/items';
import {
  QI_MEDITATION_THEME_META,
  STARTER_QI_MANUAL_ID,
} from '../data/qiCultivation';
import { getPathStage, isWorldRealmUnlocked } from '../data/realms';
import {
  getEquippedQiManual,
  getQiTrainingPreview,
  getSkillLevel,
} from '../engine/modifiers';
import { formatNumber, formatSecondsDecimal } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { QiMeditationTheme } from '../types/game';
import { CreationCosmos, OrbitingWorlds } from './CreationCosmos';
import { ManualPicker } from './ManualPicker';
import { MindAura, MindFocus } from './MindEffects';

// Each tier adds a mirrored pair. Keep the first two pairs clear of the silhouette.
const MOTE_CONFIGS = [
  { left: '18%', bottom: '20%', size: 5, delay: 0.0, dur: 3.1, alt: false },
  { left: '82%', bottom: '20%', size: 5, delay: 0.45, dur: 3.2, alt: true },
  { left: '28%', bottom: '16%', size: 6, delay: 0.9, dur: 2.8, alt: true },
  { left: '72%', bottom: '16%', size: 6, delay: 1.35, dur: 2.8, alt: false },
  { left: '41%', bottom: '14%', size: 5, delay: 1.8, dur: 3.3, alt: false },
  { left: '59%', bottom: '14%', size: 5, delay: 2.2, dur: 2.9, alt: true },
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

// The golden angle spreads consecutive particles around the chamber instead of forming spokes.
const VOID_PARTICLES = Array.from({ length: 64 }, (_, i) => {
  const angle = i * Math.PI * (3 - Math.sqrt(5));
  return {
    width: 1.5 + (i % 5) * 0.65,
    transform: `rotate(0deg) translate(${48 * Math.cos(angle)}cqw, ${172 * Math.sin(angle)}px) scale(1)`,
    animationDelay: `${-i * 0.73}s`,
    animationDuration: `${2.5 + (i % 7) * 0.24}s`,
  };
});

function VoidVortex({ isTraining }: { isTraining: boolean }) {
  return (
    <div className="m2-qi-void">
      {isTraining && VOID_PARTICLES.map((style, i) => (
        <span key={i} className="m2-qi-infall" style={style} />
      ))}
      <div className="m2-qi-horizon" />
      <svg className="m2-qi-disk" viewBox="0 0 600 100" preserveAspectRatio="none" fill="none">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i} stroke={['#6366f1', '#a78bfa', '#f5eaff'][i % 3]}>
            <ellipse cx="300" cy="50" rx={284 - i * 18} ry={42 - i * 5} opacity=".42" />
            <ellipse cx="300" cy="50" rx={284 - i * 18} ry={42 - i * 5} pathLength="100"
              strokeDasharray="18 4 2 10 5 9 22 30" strokeWidth={i % 2 ? 2.5 : 1.5}
              style={{ animationDuration: `${4.5 - i * 0.5}s`, animationDelay: `${-i * 0.7}s` }} />
          </g>
        ))}
      </svg>
    </div>
  );
}

// Each mirrored pair has a main discharge and a fork starting at one of its bends.
const THUNDER_PATHS = [
  {
    bolt: 'M85 40 L46 101 L68 94 L24 163 L52 151 L39 178 L93 228 L83 207 L161 266',
    fork: 'M24 163 L31 201 L22 192 L48 248',
  },
  {
    bolt: 'M164 18 L134 66 L142 58 L102 131 L130 116 L111 165 L174 214',
    fork: 'M102 131 L65 157 L74 156 L33 218',
  },
  {
    bolt: 'M28 84 L81 134 L63 130 L109 187 L86 176 L132 255 L124 230 L183 310',
    fork: 'M109 187 L146 198 L139 186 L180 229',
  },
  {
    bolt: 'M218 36 L186 86 L194 83 L133 166 L160 153 L120 239 L143 227 L101 294',
    fork: 'M133 166 L71 188 L84 171 L31 190',
  },
];

function HeavenlyThunder() {
  return (
    <svg className="m2-qi-storm" viewBox="0 0 600 340" preserveAspectRatio="none"
      fill="none" strokeLinecap="round" strokeLinejoin="round">
      {THUNDER_PATHS.flatMap(({ bolt, fork }, i) => [0, 1].map((side) => (
        <g key={`${i}-${side}`} transform={side ? 'translate(600 0) scale(-1 1)' : undefined}
          style={{ animationDelay: `${-(i * 2 + side) * 0.37}s` }}>
          <path d={bolt} pathLength="100" stroke={i % 2 ? '#e0faff' : '#7dd3fc'} strokeWidth={i % 2 ? 2.2 : 3} />
          <path d={fork} pathLength="100" stroke="#7dd3fc" strokeWidth="1.25" />
        </g>
      )))}
      <g style={{ animationDelay: '-2.96s' }}>
        <path d="M407 42 L346 62 L357 40 L256 78 L267 56 L171 106 L190 85 L86 159"
          pathLength="100" stroke="#e0faff" strokeWidth="3" />
        <path d="M256 78 L217 114 L221 99 L161 160" pathLength="100" stroke="#7dd3fc" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

function ImperialSun() {
  return (
    <>
      <div className="m2-qi-sunburst" />
      <svg className="m2-qi-prominences" viewBox="-170 -170 340 340" fill="none">
        <g>
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 30})`}>
              <path d={i % 2
                ? 'M-37 -105 C-61 -161 24 -178 9 -128 Q3 -111 27 -107'
                : 'M-24 -105 Q-47 -130 -32 -147 Q-16 -122 18 -137 Q44 -144 33 -99'}
                stroke={i % 2 ? '#ffb530' : '#ff782b'} strokeWidth={i % 2 ? 2 : 3}
                style={{ animationDelay: `${-i * 0.65}s` }} />
            </g>
          ))}
        </g>
      </svg>
      <div className="m2-qi-sun-corona" />
    </>
  );
}

export const MeditatingSilhouetteStage: React.FC<{
  theme: QiMeditationTheme | 'mind';
  tier: number;
  isTraining: boolean;
  manualName: string;
  accentColor: string;
}> = React.memo(function MeditatingSilhouetteStage({ theme, tier, isTraining, manualName, accentColor }) {
  const id = React.useId();
  const themeMeta = theme === 'mind'
    ? { primary: accentColor, secondary: '#f1f5ff', glow: `${accentColor}42`, label: 'Mind & Soul' }
    : QI_MEDITATION_THEME_META[theme];
  const mind = theme === 'mind' && isTraining;
  const clampedTier = Math.max(1, Math.min(8, tier));
  const moteCount = Math.min(MOTE_CONFIGS.length, 2 + clampedTier * 2); // T1=4 .. T8=18
  const power = (clampedTier - 1) / 7;
  const haloScale = 0.88 + power * 0.6;
  const floatPx = 3.1 + power * 13;
  const auraFlameOpacity = Math.min(0.95, 0.22 + clampedTier * 0.1);
  const creatingWorlds = theme === 'creation_dao' && isTraining;

  return (
    <div
      className={`m2-qi-stage theme-${theme} tier-${clampedTier} ${isTraining ? 'training' : 'idle'}`}
      style={
        {
          '--qi-primary': themeMeta.primary,
          '--qi-secondary': themeMeta.secondary,
          '--qi-glow': themeMeta.glow,
          '--qi-halo-scale': haloScale,
          '--qi-power': power,
          '--qi-float-px': `-${floatPx.toFixed(1)}px`,
          '--qi-flame-opacity': auraFlameOpacity,
        } as React.CSSProperties
      }
    >
      {/* Technique-Specific Animated Backdrop Layers */}
      <div className="m2-qi-stage-bg" aria-hidden="true">
        {(clampedTier <= 3 || theme === 'star_sea') && <div className="m2-qi-ambient-halo" />}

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

        {theme === 'golden_lotus' && <div className="m2-qi-shockwave sw-1" />}
        {theme === 'golden_lotus' && (
          <svg className="m2-qi-lotus-svg" viewBox="0 0 280 280">
            <g transform="translate(140 140)">
              {isTraining && (
                <g className="m2-qi-lotus-echo" stroke="#fde68a" fill="#f59e0b" fillOpacity=".14">
                  {Array.from({ length: 8 }, (_, i) => (
                    <path key={i} transform={`rotate(${i * 45})`}
                      d="M0 -38 Q46 -92 0 -132 Q-46 -92 0 -38 Z M0 -98 V-126" />
                  ))}
                </g>
              )}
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

        {theme === 'void_vortex' && <VoidVortex isTraining={isTraining} />}
        {theme === 'celestial_thunder' && isTraining && <HeavenlyThunder />}
        {theme === 'imperial_sun' && <ImperialSun />}

        {theme === 'star_sea' && (
          <>
            <div className="m2-qi-pillar pillar-left" />
            <div className="m2-qi-pillar pillar-center" />
            <div className="m2-qi-pillar pillar-right" />
            <div className="m2-qi-shockwave sw-1" />
            <div className="m2-qi-shockwave sw-2" />
            <div className="m2-qi-aura-plume plume-left" />
            <div className="m2-qi-aura-plume plume-right" />
            <div className="m2-qi-aura-plume plume-crown" />
            {[1, 2, 3].map((orbit) => (
              <div key={orbit} className={`m2-qi-star-orbit orbit-${orbit}`}>
                {isTraining && <span className="m2-qi-comet" />}
              </div>
            ))}
            <svg className="m2-qi-constellation-svg" viewBox="0 0 440 340" preserveAspectRatio="none">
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
                <g key={idx} className={`m2-qi-star-dot s-${(idx % 3) + 1}`}
                  transform={`translate(${cx} ${cy})`} fill="#e0e7ff">
                  {isTraining && <path d="M0 -14 L2 -2 L10 0 L2 2 L0 14 L-2 2 L-10 0 L-2 -2 Z" />}
                  <circle r={r} />
                </g>
              ))}
            </svg>
          </>
        )}

        {theme === 'creation_dao' && <CreationCosmos isTraining={isTraining} />}

        {theme !== 'void_vortex' && theme !== 'creation_dao' && MOTE_CONFIGS.slice(0, moteCount).map((m, i) => (
          <div
            key={i}
            className="m2-qi-mote"
            style={{
              left: m.left,
              bottom: m.bottom,
              width: m.size + power * 3,
              height: m.size + power * 3,
              background: m.alt ? themeMeta.secondary : themeMeta.primary,
              animationDelay: `${-m.delay}s`,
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
          <span>{isTraining ? `Meditating: ${manualName}` : 'Meditation Idle'}</span>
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
        viewBox="81 0 360 360"
        role="img"
        aria-label="Meditating cultivator silhouette"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <defs>
          <radialGradient id={`${id}-core`}>
            <stop offset="0%" stopColor="#fff" />
            <stop offset="20%" stopColor={themeMeta.secondary} stopOpacity="0.86" />
            <stop offset="50%" stopColor={themeMeta.primary} stopOpacity="0.38" />
            <stop offset="100%" stopColor={themeMeta.primary} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-robe`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#192339" />
            <stop offset="100%" stopColor="#060c17" />
          </linearGradient>
          <linearGradient id={`${id}-hair`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop stopColor="#121d30" />
            <stop offset="100%" stopColor="#030913" />
          </linearGradient>
          <linearGradient id={`${id}-meridian`} gradientUnits="userSpaceOnUse" x1="261" y1="112" x2="261" y2="188">
            <stop stopColor="currentColor" stopOpacity="0" />
            <stop offset="14%" stopColor="currentColor" />
            <stop offset="84%" stopColor="currentColor" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`${id}-dais`}>
            <stop stopColor={themeMeta.primary} stopOpacity="0.48" />
            <stop offset="100%" stopColor={themeMeta.primary} stopOpacity="0" />
          </radialGradient>
        </defs>

        {!creatingWorlds && (
          <g stroke={themeMeta.primary} fill="none">
            <ellipse cx="261" cy="308" rx="170" ry="32" fill={`url(#${id}-dais)`} strokeOpacity="0.2" />
            <ellipse cx="261" cy="308" rx="154" ry="25" strokeDasharray="14 9" strokeWidth="2" strokeOpacity="0.6" />
            <ellipse cx="261" cy="308" rx="122" ry="17" fill="#060d16" strokeOpacity="0.8" />
          </g>
        )}

        {mind && <MindAura tier={tier} id={id} />}
        <g className="m2-qi-cultivator-body" opacity={mind && tier === 6 ? 0.56 : 1}>
        <g id={`${id}-figure`} fill={`url(#${id}-robe)`} stroke="currentColor" strokeWidth="1.25">
          {/* The locks pivot behind the temples, independently of the floating body. */}
          <g fill={`url(#${id}-hair)`} strokeOpacity="0.68">
            <path d="M237 72 Q237 104 223 131 L299 131 Q285 104 285 72 Z" stroke="none" />
            {['left', 'right'].map(side => (
              <g key={side} transform={side === 'right' ? 'translate(522 0) scale(-1 1)' : undefined}>
                <g className={`m2-qi-hair ${side}`}>
                  <path d="M241 76 C231 132 177 134 183 192 Q183 168 217 153 L243 108Z" />
                  <g className="m2-qi-hair-layer">
                    <path d="M239 76 C229 139 147 127 175 202 C168 155 221 161 242 106Z" />
                    <path d="M174 197 C170 156 204 149 220 127" fill="none" strokeWidth=".65" />
                  </g>
                  <path d="M238 68 C228 120 175 116 158 150 Q146 169 157 186 C150 161 171 147 189 142 C211 136 235 97 239 76Z" />
                  <path d="M156 180 C153 126 221 134 237 78 M212 132 Q232 107 239 84 M216 132 Q234 104 239 91"
                    fill="none" strokeWidth=".65" />
                </g>
              </g>
            ))}
          </g>

          {/* Robe, overlapping lapels and folded legs */}
          <path d="M224 219 Q214 232 198 236 L187 270 H335 L324 236 Q308 232 298 219 Z" />
          <path d="M204 236 Q227 244 243 220 M318 236 Q295 244 279 220 M205 242 Q228 251 244 226 M317 242 Q294 251 278 226" fill="none" strokeOpacity="0.52" />
          <path d="M251 269 C205 248 137 227 133 265 C130 291 173 310 198 304 L310 286 Q323 273 298 271 L267 276 Z" />
          <path d="M265 276 C316 253 377 230 388 258 C403 296 342 315 305 306 L261 296 L208 308 C183 313 192 288 213 289 Q227 289 234 281 Z" />
          <path d="M163 258 Q186 250 214 257 M162 281 Q181 294 211 287 M360 258 Q334 250 310 257 M350 282 Q329 295 274 274" fill="none" strokeOpacity="0.45" />
          <path d="M225 200 Q222 198 222 192 Q216 158 202 129 L242 116 L250 102 H272 L280 116 L320 129 Q306 158 300 192 Q300 198 297 200 V206 H225 Z" />
          <path d="M249 91 L247 112 L261 143 L275 112 L273 91 Z" fill="#070e19" />
          <path d="M242 117 L247 111 Q253 130 264 145 L257 155 Q248 142 242 117 Z" />
          <path d="M275 111 L282 117 Q272 155 239 192 L235 174 Q262 145 275 111 Z" />
          <path d="M282 117 Q297 148 280 203 M239 192 L243 203" fill="none" strokeOpacity="0.6" />
          <path d="M261 112 V188" className="m2-qi-meridian-line" stroke={`url(#${id}-meridian)`} strokeWidth="1.7" />

          {/* A pin through the topknot, a dark face and two long sidelocks */}
          <path d="M230 44 L233 42.5 Q235 39 238.5 42.5 H251 V45.5 H238.5 Q235 49 233 45.5 Z M271 43 L292 44 L271 45.5 Z" fill="#08131e" />
          <circle cx="235.5" cy="44" r="1.25" strokeWidth=".65" />
          <path d="M251 42 C242 24 280 24 271 42 V49 H251 Z" fill={`url(#${id}-hair)`} />
          <path d="M254 30 Q251 36 256 40 M258 29 Q255 34 258 39 M264 29 Q267 34 264 39 M268 30 Q271 36 266 40"
            fill="none" strokeWidth=".65" strokeOpacity=".55" />
          <path d="M251 42 Q261 35 271 42 V50 H251 Z" fill="#08131e" />
          <path d="M251 47 Q258 40 270 42 M252 42 Q264 40 271 47" fill="none" strokeWidth=".7" />
          <path d="M237 72 C239 38 283 38 285 72 L282 116 Q273 108 273 94 H249 Q249 108 240 116 Z" fill={`url(#${id}-hair)`} />
          <path d="M261 67 C246 58 245 65 243 78 Q242 85 244 91 Q247 104 258 110 Q261 112 264 110 Q275 104 278 91 Q280 85 279 78 C277 65 276 58 261 67 Z" fill="#050b14" />
          {['left', 'right'].map((side) => (
            <g key={side} transform={side === 'right' ? 'translate(522 0) scale(-1 1)' : undefined}>
              <g fill="none" strokeWidth=".65" strokeOpacity=".5">
                <path d="M258 47 Q252 55 259 66 M254 48 Q248 57 256 64 M246 52 Q243 59 248 63 M241 58 Q240 64 244.5 67 M239 62 Q238 68 244 71 M238 67 Q238 72 243 74" />
              </g>
              <path d="M237 72 C247 103 212 141 239 190 C222 143 248 121 243 78" fill="#07111f" strokeOpacity=".78" />
              <path d="M238 76 C246 111 218 142 237 184" fill="none" strokeWidth=".65" strokeOpacity=".55" />
              {/* The forearm passes between the back of the cuff and the draped sleeve. */}
              <path d="M157 216 Q165 240 209 256 L190 215 Z" fill="#040913" />
              <g fill="#0a1320" strokeWidth="1.05">
                <path
                  fillRule="evenodd"
                  d="M178 201 Q161 220 151 226 C146 229 140 226 133 228
                     L122 232 Q118 233 120 236
                     L118.5 240.5 Q118 241.5 118.5 243 L120 248 Q120.5 249 122 249 L126 249
                     L118 254 C115 256 117 259 120 258 L125 255
                     C121 258 124 261 127 259 L133 255
                     C131 258 134 259 137 257 L146 250
                     C153 247 155 243 160 239 L185 221 Z
                     M132 235 Q128 237 123.5 237 L123 241.5 L124 245
                     Q124.5 245.5 125.5 245 L131 242 Z"
                />
                <path
                  d="M120 236 Q121 237 123.5 237
                     M132 235 Q136 233 140 235 M126 249 Q131 246 135 242
                     M125 255 Q132 251 138 246 M133 255 L142 248
                     M149 231 Q147 236 142 239"
                  fill="none"
                />
              </g>
              <path d="M207 139 L185 185 Q179 186 179 195 L157 216 C179 214 178 244 209 256 Q213 241 211 222 L218 188 Q223 166 207 139 Z" />
              <path d="M185 192 Q196 189 201 205 M205 169 Q207 197 214 207 M161 212 C182 210 183 240 209 251" fill="none" strokeOpacity="0.58" />
              {isTraining && !creatingWorlds && (
                <g stroke="none">
                  <circle cx="135" cy="214" r={17 + power * 15} fill={`url(#${id}-core)`} />
                  {clampedTier >= 4 && (
                    <circle className="m2-qi-palm-ring" cx="135" cy="214" r={7 + power * 5}
                      fill="none" stroke={themeMeta.secondary} strokeDasharray="8 4" />
                  )}
                  <circle cx="135" cy="214" r={3.5 + power * 2} fill="#fff" />
                </g>
              )}
            </g>
          ))}

          {/* Sash and hanging silk ties */}
          <path d="M245 214 Q242 256 229 272 L241 267 L250 269 L261 216 L272 269 L281 267 L293 272 Q280 256 277 214 Z" />
          <path d="M253 214 L247 292 L261 304 L275 292 L269 214 Z" />
          <path d="M258 222 L257 264 M264 222 L267 275 M248 223 L241 267 M274 223 L281 267" fill="none" strokeOpacity="0.48" />
          <path d="M225 200 Q261 207 297 200 Q296 210 298 219 Q261 227 224 219 Q226 210 225 200 Z" />
          <path d="M225 206 Q261 213 297 206 M225 213 Q261 221 297 213" fill="none" strokeOpacity="0.55" />
          {isTraining ? (
            <g stroke="none">
              <circle
                className="m2-qi-dantian-glow"
                cx="261"
                cy="188"
                r={30 + power * 26}
                fill={`url(#${id}-core)`}
              />
              <circle cx="261" cy="188" r={5.5 + clampedTier * 0.25} fill="#fff" />
            </g>
          ) : (
            <circle cx="261" cy="188" r="5.5" fill="#090f1a" strokeOpacity="0.45" />
          )}
        </g>
        {mind && <MindFocus tier={tier} id={id} />}
        </g>
      </svg>
      {creatingWorlds && <OrbitingWorlds />}
    </div>
  );
});

export const QiMeditationChamber: React.FC = () => {
  const { state, onStartPathTraining } = useGame();

  const skillLevel = getSkillLevel(state, 'qiCultivation');
  const pathStage = state.paths.cultivation.stageIndex;
  const equippedManual = getEquippedQiManual(state) ?? ITEMS[STARTER_QI_MANUAL_ID];
  const manualMeta = equippedManual?.qiManual;
  const actionId = manualMeta?.actionId ?? 'med_azure_cloud';
  const { action, mods, qiGain, xpGain } = getQiTrainingPreview(state, actionId);

  const isTraining =
    state.activeAction.type === 'qiCultivation' && state.activeAction.actionId === actionId;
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
      <ManualPicker skill="qiCultivation" manual={equippedManual} subtitle={action?.subtitle} />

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

    </div>
  );
};

import { useState } from 'react';
import { getMajorRealmGroups, isWorldRealmUnlocked, WORLD_REALM_ORDER, WORLD_REALMS } from '../data/realms';
import { soulLevelForStage } from '../data/soulForging';
import type { DaoPathId, WorldRealmId } from '../types/game';

const TITLES: Record<DaoPathId, string> = {
  cultivation: 'Cultivation Realms',
  body: 'Body Refining Realms',
  soul: 'Soul Forging Realms',
};

interface RealmRoadmapProps {
  path: DaoPathId;
  stageIndex: number;
  progressPct: number;
  initialPlane: WorldRealmId;
}

export function RealmRoadmap({ path, stageIndex, progressPct, initialPlane }: RealmRoadmapProps) {
  const [plane, setPlane] = useState(initialPlane);
  const planes = WORLD_REALM_ORDER.filter(id => path === 'soul' || isWorldRealmUnlocked(initialPlane, id));
  const groups = getMajorRealmGroups(path, plane);

  return (
    <>
      <div className="meta-row m2-realm-heading">
        <span>{TITLES[path]}</span>
        {planes.length > 1 && (
          <div className="tabs">
            {planes.map(id => (
              <button key={id} type="button" className={`tab-btn ${plane === id ? 'active' : ''}`}
                aria-pressed={plane === id} onClick={() => setPlane(id)}>
                {WORLD_REALMS[id].name.split(' ')[0]}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="m2-path-realms">
        {groups.map(group => {
          const { stages, startIndex, endIndex, realmName } = group;
          const completed = stageIndex > endIndex;
          const current = stages[stageIndex - startIndex];
          const single = stages.length === 1;
          const layered = stages.length === 13;
          const showLayerCount = layered && path === 'cultivation';
          const layers = Math.max(0, Math.min(stages.length, stageIndex - startIndex + 1));
          const pct = layered ? layers * 100 / stages.length : completed ? 100 : progressPct;

          return (
            <div key={realmName} className={`m2-realm-card${completed ? ' completed' : current ? ' current' : ''}`}
              aria-current={current ? 'step' : undefined}>
              <strong className={showLayerCount ? 'meta-row' : undefined}
                data-tooltip={realmName} data-tooltip-sub={path === 'soul' ? stages[0].flavor : undefined}>
                {completed ? '✓ ' : current ? '★ ' : ''}{realmName}
                {showLayerCount && <span className="mono">{layers}/{stages.length}</span>}
              </strong>
              {single || layered ? (
                <div className="progress-track sm" role="progressbar" aria-label={realmName}
                  aria-valuenow={layered ? layers : Math.floor(pct)} aria-valuemax={layered ? stages.length : 100}>
                  <div className={`progress-fill ${completed ? 'jade' : 'gold'}`} style={{ width: `${pct}%` }} />
                </div>
              ) : (
                <div className="m2-realm-stages mono">
                  {stages.map(stage => (
                    <span key={stage.index}
                      className={stageIndex === stage.index ? 'current' : stageIndex > stage.index ? 'completed' : ''}
                      data-tooltip={path === 'soul' ? `${stage.fullTitle} • Lv ${soulLevelForStage(stage.index)}` : stage.fullTitle}>
                      {stage.stageLabel.split(' (')[0]}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

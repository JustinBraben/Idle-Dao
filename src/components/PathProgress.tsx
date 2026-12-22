import type { ReactNode } from 'react';
import { ArrowRight, Crown } from 'lucide-react';
import { DAO_PATHS, getPathStages, REALM_TIER_COLORS, WORLD_REALMS } from '../data/realms';
import type { RealmStageDef, WorldRealmId } from '../types/game';

interface PathStageHeaderProps {
  path: 'body' | 'soul';
  worldRealm: WorldRealmId;
  stage: RealmStageDef;
  children: ReactNode;
}

export function PathStageHeader({ path, worldRealm, stage, children }: PathStageHeaderProps) {
  const world = WORLD_REALMS[worldRealm];
  const { color } = DAO_PATHS[path];
  const next = getPathStages(path)[stage.index + 1];
  return (
    <div className="m2-path-stage">
      <div>
        <div className="m2-path-badges">
          <span className="badge" style={{ color: world.color, borderColor: `${world.color}55`, background: `${world.color}16` }}>
            <Crown size={11} /> {world.name}
          </span>
          <span className="badge" style={{ color, borderColor: `${color}55` }}>
            {path === 'body' ? 'Body Refining' : 'Soul Forging'} Path
          </span>
        </div>
        <h2 className="serif" style={{ color }}>{stage.fullTitle}</h2>
        <p className="panel-subtitle">{stage.flavor}</p>
      </div>
      <div className="m2-path-next">
        {next && (
          <span className="badge" style={{ color: REALM_TIER_COLORS[next.tier] }}>
            Next <ArrowRight size={11} /> {next.fullTitle}
          </span>
        )}
        <div className="m2-path-bonuses">{children}</div>
      </div>
    </div>
  );
}

interface PathProgressBarProps {
  label: string;
  value: string;
  pct: number;
  color: string;
}

export function PathProgressBar({ label, value, pct, color }: PathProgressBarProps) {
  return (
    <div>
      <div className="meta-row m2-path-meter-label">
        <span>{label}</span>
        <span className="mono" style={{ color }}>{value}</span>
      </div>
      <div className="progress-track lg" role="progressbar" aria-label={label} aria-valuenow={Math.floor(pct)}
        aria-valuetext={value}>
        <div className="progress-fill" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}88, ${color})` }} />
      </div>
    </div>
  );
}

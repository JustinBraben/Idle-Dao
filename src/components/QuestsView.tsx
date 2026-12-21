import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Crown,
  Eye,
  Flag,
  Gem,
  Gift,
  ScrollText,
  Sparkles,
  Star,
} from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import { getQuest, QUESTS } from '../data/quests';
import {
  DAO_PATHS,
  getPathStage,
  isWorldRealmUnlocked,
  WORLD_REALM_ORDER,
  WORLD_REALMS,
} from '../data/realms';
import { getActiveQuest, getQuestStepState } from '../engine/quests';
import { formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { QuestDef } from '../types/game';
import { ItemGlyph, QuestPortrait } from './Icons';

export const QuestsView: React.FC = () => {
  const { state, onGiveQuestItem, onClaimQuest } = useGame();

  const activeQuest = getActiveQuest(state);
  const [selectedQuestId, setSelectedQuestId] = useState<string>(
    activeQuest?.id ?? QUESTS[0].id
  );
  const [showCompleted, setShowCompleted] = useState(false);
  const [synopsisOpen, setSynopsisOpen] = useState(true);
  const [reqsOpen, setReqsOpen] = useState(false);
  const [collapsedActs, setCollapsedActs] = useState<Record<string, boolean>>({});
  const [selectedDialoguePage, setSelectedDialoguePage] = useState<number>(0);

  const selectedQuest: QuestDef =
    getQuest(selectedQuestId) ?? activeQuest ?? QUESTS[0];
  const stepState = getQuestStepState(state, selectedQuest);

  // Max unlocked dialogue page: activeStepIndex (if completed or readyToClaim, includes finale tab = steps.length)
  const maxUnlockedDialoguePage = stepState.completed
    ? selectedQuest.steps.length
    : stepState.unlocked
      ? Math.min(stepState.activeStepIndex, selectedQuest.steps.length)
      : -1;

  // Auto-sync dialogue page when switching quest or advancing a step
  useEffect(() => {
    if (!stepState.unlocked) {
      setSelectedDialoguePage(0);
    } else if (stepState.completed || stepState.readyToClaim) {
      setSelectedDialoguePage(selectedQuest.steps.length);
    } else {
      setSelectedDialoguePage(stepState.activeStepIndex);
    }
  }, [selectedQuest.id, stepState.activeStepIndex, stepState.unlocked, stepState.completed, stepState.readyToClaim, selectedQuest.steps.length]);

  const toggleAct = (worldId: string) => {
    setCollapsedActs((prev) => ({ ...prev, [worldId]: !prev[worldId] }));
  };

  const handleClaim = () => {
    const res = onClaimQuest(selectedQuest.id);
    if (res.ok) {
      // Automatically focus next quest if available
      const next = QUESTS.find((q) => q.order === selectedQuest.order + 1);
      if (next) setSelectedQuestId(next.id);
    }
  };

  // Current dialogue payload for right column
  const isFinalePage = selectedDialoguePage === selectedQuest.steps.length;
  const activeDialogueStep = !isFinalePage
    ? selectedQuest.steps[selectedDialoguePage] ?? selectedQuest.steps[0]
    : null;

  const narrationText = isFinalePage
    ? selectedQuest.finaleNarration
    : activeDialogueStep?.narration ?? '';
  const dialogueLines = isFinalePage
    ? selectedQuest.finaleDialogue
    : activeDialogueStep?.dialogue ?? [];

  return (
    <div className="m2-quest-grid">
      {/* ==================================================
          COLUMN 1: QUEST CHRONICLE LIST (Mortal / Immortal / Divine)
      ================================================== */}
      <section className="m2-col">
        <div className="m2-ribbon">Quest</div>

        <div className="m2-col-body" style={{ padding: '10px 8px' }}>
          {WORLD_REALM_ORDER.filter((worldId) =>
            isWorldRealmUnlocked(state.worldRealm, worldId)
          ).map((worldId) => {
            const world = WORLD_REALMS[worldId];
            const worldQuests = QUESTS.filter((q) => q.worldRealm === worldId);
            const completedCount = worldQuests.filter((q) =>
              state.completedQuestIds.includes(q.id)
            ).length;
            const isCollapsed = Boolean(collapsedActs[worldId]);

            const visibleQuests = worldQuests.filter((q) => {
              const done = state.completedQuestIds.includes(q.id);
              return showCompleted ? true : !done;
            });

            return (
              <div key={worldId} className="m2-act-group">
                <button
                  type="button"
                  className="m2-act-header"
                  onClick={() => toggleAct(worldId)}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span
                      className="m2-act-emblem"
                      style={{
                        borderColor: `${world.color}88`,
                        color: world.color,
                      }}
                    >
                      {worldId === 'divine' ? (
                        <Crown size={11} />
                      ) : (
                        <Star size={11} />
                      )}
                    </span>
                    <span style={{ fontWeight: 700, color: world.color }}>
                      {world.name}
                    </span>
                  </span>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    {completedCount}/{worldQuests.length}
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="m2-act-list">
                    {visibleQuests.length === 0 ? (
                      <div className="m2-quest-empty">All {world.name} quests completed!</div>
                    ) : (
                      visibleQuests.map((q) => {
                        const qs = getQuestStepState(state, q);
                        const isSelected = q.id === selectedQuest.id;
                        const prereq = q.prerequisiteQuestId
                          ? getQuest(q.prerequisiteQuestId)
                          : null;

                        if (!qs.unlocked) {
                          return (
                            <button
                              key={q.id}
                              type="button"
                              className={`m2-quest-locked-row ${isSelected ? 'selected' : ''}`}
                              onClick={() => setSelectedQuestId(q.id)}
                            >
                              <span style={{ color: 'var(--text-secondary)', fontSize: 11.5 }}>
                                Complete
                              </span>
                              <ScrollText size={12} color="#e07a5f" style={{ flexShrink: 0 }} />
                              <span className="m2-quest-locked-label">
                                {prereq
                                  ? `${prereq.actLabel} - ${prereq.title}`
                                  : `Ascend to ${world.name}`}
                              </span>
                            </button>
                          );
                        }

                        return (
                          <button
                            key={q.id}
                            type="button"
                            className={`m2-quest-card-row ${isSelected ? 'selected' : ''} ${qs.completed ? 'completed' : ''} ${qs.readyToClaim ? 'claimable' : ''}`}
                            onClick={() => setSelectedQuestId(q.id)}
                          >
                            <div className="m2-quest-emblem">
                              {qs.completed ? (
                                <Check size={14} color="var(--emerald)" />
                              ) : q.isAscensionQuest ? (
                                <Crown size={14} color="var(--gold)" />
                              ) : (
                                <Star size={14} color="var(--gold)" />
                              )}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className="m2-quest-card-title">{q.title}</div>
                              <div className="m2-quest-card-status">
                                {qs.completed
                                  ? 'Completed'
                                  : qs.readyToClaim
                                    ? 'Ready to Claim!'
                                    : 'In Progress'}
                              </div>
                            </div>
                            <div className="mono m2-quest-step-count">
                              {Math.min(qs.activeStepIndex, q.steps.length)}/{q.steps.length}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <label className="m2-col-footer-toggle">
          <span>Show completed Quests</span>
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
          />
        </label>
      </section>

      {/* ==================================================
          COLUMN 2: QUEST DETAILS (Synopsis, Steps, Give, Rewards)
      ================================================== */}
      <section className="m2-col">
        <div className="m2-ribbon">Quest Details</div>

        <div className="m2-col-body" style={{ padding: '14px 16px' }}>
          {/* Quest Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div
              className="m2-quest-emblem lg"
              style={{
                borderColor: `${WORLD_REALMS[selectedQuest.worldRealm].color}99`,
                color: WORLD_REALMS[selectedQuest.worldRealm].color,
              }}
            >
              {selectedQuest.isAscensionQuest ? <Crown size={20} /> : <Star size={20} />}
            </div>
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: WORLD_REALMS[selectedQuest.worldRealm].color,
                }}
              >
                {selectedQuest.actLabel} Chronicle
                {selectedQuest.isAscensionQuest ? ' • Plane Ascension Quest' : ''}
              </div>
              <h2 className="serif" style={{ margin: '2px 0 0', fontSize: 19, color: 'var(--text-primary)' }}>
                {selectedQuest.title}
              </h2>
            </div>
          </div>

          {/* Collapsible Synopsis */}
          <div className="m2-accordion">
            <button
              type="button"
              className="m2-accordion-head"
              onClick={() => setSynopsisOpen((v) => !v)}
            >
              <span>Synopsis</span>
              {synopsisOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            </button>
            {synopsisOpen && (
              <div className="m2-accordion-body">{selectedQuest.synopsis}</div>
            )}
          </div>

          {/* Collapsible Requirements / Recommendations */}
          <div className="m2-accordion" style={{ marginTop: 8 }}>
            <button
              type="button"
              className="m2-accordion-head"
              onClick={() => setReqsOpen((v) => !v)}
            >
              <span>Requirements / Recommendations</span>
              {reqsOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            </button>
            {reqsOpen && (
              <div className="m2-accordion-body">
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {selectedQuest.requirementsSummary.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Tasks Header */}
          <div className="meta-row" style={{ margin: '14px 0 8px' }}>
            <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>Tasks</strong>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: stepState.completed
                  ? 'var(--emerald)'
                  : stepState.readyToClaim
                    ? 'var(--gold)'
                    : !stepState.unlocked
                      ? 'var(--crimson-soft)'
                      : '#e2b857',
              }}
            >
              {stepState.completed
                ? 'Quest completed'
                : stepState.readyToClaim
                  ? 'Ready to claim rewards!'
                  : !stepState.unlocked
                    ? 'Quest locked'
                    : 'Quest in progress...'}
            </span>
          </div>

          {/* Multi-Step Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {selectedQuest.steps.map((step, idx) => {
              const st = stepState.steps[idx];
              const isDone = st.status === 'completed';
              const isActive = st.status === 'active';
              const isLocked = st.status === 'locked';
              const obj = step.objective;

              return (
                <div
                  key={step.id}
                  className={`m2-step-card ${st.status}`}
                >
                  <div className="m2-step-head">
                    <span>
                      Step {idx + 1} / {selectedQuest.steps.length}
                    </span>
                    <button
                      type="button"
                      className="btn btn-xs btn-ghost"
                      disabled={isLocked}
                      data-tooltip={isLocked ? 'Step Locked' : 'View Step Dialogue'}
                      data-tooltip-sub={isLocked ? 'Unlock this step to view its dialogue' : undefined}
                      data-tooltip-tone={isLocked ? 'crimson' : undefined}
                      aria-label="View dialogue for this step"
                      onClick={() => setSelectedDialoguePage(idx)}
                      style={{
                        padding: '2px 5px',
                        color:
                          selectedDialoguePage === idx && !isLocked
                            ? 'var(--gold)'
                            : undefined,
                      }}
                    >
                      <Eye size={14} />
                    </button>
                  </div>

                  {isLocked ? (
                    <div className="m2-step-locked-text">
                      Progress further in the Quest to unlock this step.
                    </div>
                  ) : (
                    <div className="m2-step-body">
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 8 }}>
                        {step.promptText}
                      </div>

                      {/* Interactive Give Button OR Objective Progress Line */}
                      {obj.type === 'give_item' ? (
                        (() => {
                          const item = ITEMS[obj.itemId];
                          const rar = RARITY_META[item.rarity];
                          const owned = state.inventory[obj.itemId] ?? 0;
                          return (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className={`btn btn-xs ${isDone ? '' : st.progress.canGiveNow ? 'btn-jade' : ''}`}
                                disabled={isDone || !st.progress.canGiveNow}
                                onClick={() => onGiveQuestItem(selectedQuest.id)}
                              >
                                <Gift size={12} /> {isDone ? 'Given' : 'Give'}
                              </button>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                                <ItemGlyph icon={item.icon} size={14} color={rar.color} />
                                <span style={{ color: rar.color, fontWeight: 600 }}>{item.name}</span>
                                <span
                                  className="mono"
                                  style={{
                                    color: isDone || owned >= obj.count ? 'var(--emerald)' : 'var(--crimson-soft)',
                                    fontWeight: 600,
                                  }}
                                >
                                  {isDone ? obj.count : formatNumber(owned)} / {obj.count}
                                </span>
                              </span>
                            </div>
                          );
                        })()
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6, fontSize: 12.5 }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <span style={{ color: isDone ? 'var(--emerald)' : 'var(--gold)' }}>
                              {isDone ? '✓' : '◆'}
                            </span>
                            <span style={{ color: isDone ? '#a7f3d0' : 'var(--text-primary)' }}>
                              {obj.label}
                            </span>
                          </span>
                          <span
                            className="mono"
                            style={{
                              fontSize: 11.5,
                              color: isDone ? 'var(--emerald)' : isActive ? 'var(--gold)' : 'var(--text-muted)',
                            }}
                          >
                            {obj.type === 'reach_path_stage'
                              ? isDone
                                ? 'Reached'
                                : `${getPathStage(obj.path, state.paths[obj.path].stageIndex).fullTitle} → ${getPathStage(obj.path, obj.stageIndex).fullTitle}`
                              : obj.type === 'fill_path_essence'
                                ? `${formatNumber(st.progress.current)} / ${formatNumber(st.progress.target)} ${DAO_PATHS[obj.path].essenceName}`
                                : `${formatNumber(st.progress.current)} / ${formatNumber(st.progress.target)}`}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Pinned Bottom Rewards Footer */}
        <div className="m2-rewards-footer">
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 7 }}>
            Rewards
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 10 }}>
            {selectedQuest.reward.ascendsToWorldRealm && (
              <span className="badge gold">
                <Crown size={11} /> Ascend to {WORLD_REALMS[selectedQuest.reward.ascendsToWorldRealm].name}
              </span>
            )}
            {selectedQuest.reward.unlockLoadoutIndex !== undefined && (
              <span className="badge jade">
                Unlock Character Loadout #{selectedQuest.reward.unlockLoadoutIndex + 1}
              </span>
            )}
            {selectedQuest.reward.items?.map((ri) => {
              const item = ITEMS[ri.itemId];
              if (!item) return null;
              const rar = RARITY_META[item.rarity];
              return (
                <span
                  key={ri.itemId}
                  className="badge"
                  style={{ color: rar.color, borderColor: rar.border, background: rar.bg }}
                >
                  <ItemGlyph icon={item.icon} size={11} color={rar.color} />
                  +{ri.qty} {item.name}
                </span>
              );
            })}
            {selectedQuest.reward.spiritStones && (
              <span className="badge gold">
                <Gem size={11} /> +{formatNumber(selectedQuest.reward.spiritStones)} Spirit Stones
              </span>
            )}
          </div>

          <button
            type="button"
            className={`btn ${stepState.readyToClaim ? 'btn-gold' : ''}`}
            disabled={!stepState.readyToClaim}
            onClick={handleClaim}
            style={{ width: '100%' }}
          >
            <Sparkles size={14} />
            {stepState.completed
              ? 'Rewards Already Claimed'
              : stepState.readyToClaim
                ? selectedQuest.reward.ascendsToWorldRealm
                  ? `Ascend to ${WORLD_REALMS[selectedQuest.reward.ascendsToWorldRealm].name} & Claim Rewards`
                  : 'Claim Quest Rewards'
                : 'Complete the Quest to claim Rewards'}
          </button>
        </div>
      </section>

      {/* ==================================================
          COLUMN 3: QUEST DIALOGUE (Step Pagination + Portraits)
      ================================================== */}
      <section className="m2-col">
        <div className="m2-ribbon">Quest Dialogue</div>

        {/* Step Pagination Pills: [1] [2] [3] [Flag] */}
        <div className="m2-dialogue-tabs">
          {selectedQuest.steps.map((s, idx) => {
            const unlocked = idx <= maxUnlockedDialoguePage;
            return (
              <button
                key={s.id}
                type="button"
                disabled={!unlocked}
                className={`m2-page-pill ${selectedDialoguePage === idx ? 'active' : ''}`}
                onClick={() => setSelectedDialoguePage(idx)}
              >
                {idx + 1}
              </button>
            );
          })}
          <button
            type="button"
            disabled={maxUnlockedDialoguePage < selectedQuest.steps.length}
            className={`m2-page-pill ${isFinalePage ? 'active' : ''}`}
            onClick={() => setSelectedDialoguePage(selectedQuest.steps.length)}
            data-tooltip="Quest Conclusion"
            aria-label="Quest Conclusion"
          >
            <Flag size={13} />
          </button>
        </div>

        <div className="m2-col-body" style={{ padding: '14px 14px 20px' }}>
          {!stepState.unlocked ? (
            <div style={{ textAlign: 'center', padding: '44px 16px', color: 'var(--text-muted)', fontSize: 13 }}>
              Unlock this quest by completing the preceding chronicle chapter to reveal its dialogue.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Centered Scene Narration */}
              <p className="m2-narration">{narrationText}</p>

              {/* Portrait Dialogue Chat Bubbles */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                {dialogueLines.map((line, i) => {
                  const isPlayer = line.speaker === 'player';
                  const displayName = isPlayer
                    ? state.daoistName
                    : line.speakerName ?? 'Sect Elder';

                  return (
                    <div
                      key={i}
                      className={`m2-dialogue-row ${isPlayer ? 'right' : 'left'}`}
                    >
                      {!isPlayer && <QuestPortrait speaker={line.speaker} size={42} />}
                      <div className={`m2-bubble ${isPlayer ? 'player' : 'npc'}`}>
                        <div className="m2-bubble-speaker">{displayName}</div>
                        <div className="m2-bubble-text">{line.text}</div>
                      </div>
                      {isPlayer && <QuestPortrait speaker="player" size={42} />}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

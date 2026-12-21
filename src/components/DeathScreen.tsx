import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import { useGame } from '../state/GameContext';
import { EquipmentSlot } from '../types/game';
import { ItemGlyph } from './Icons';

const SLOT_NAMES: Record<EquipmentSlot, string> = {
  mainHand: 'Main Hand',
  offHand: 'Off-Hand',
  head: 'Head',
  chest: 'Chest',
  legs: 'Legs',
  boots: 'Boots',
  talismanPouch: 'Talisman Pouch',
  arrayPlate: 'Array Tool',
  consumable: 'Consumable',
  companion: 'Companion',
  utility1: 'Utility',
  utility2: 'Utility',
  utility3: 'Utility',
};

const LUCKY_LINES = [
  'Fortune favored you. None of your equipment was lost.',
  'The heavens spared your treasures. Nothing was lost.',
  'Your gear survived the fall intact. You were lucky this time.',
];

export const DeathScreen: React.FC = () => {
  const { state, onRespawn } = useGame();
  const report = state.deathReport;
  const [canRespawn, setCanRespawn] = useState(false);

  useEffect(() => {
    if (!report) {
      setCanRespawn(false);
      return;
    }
    setCanRespawn(false);
    const t = window.setTimeout(() => setCanRespawn(true), 2200);
    return () => window.clearTimeout(t);
  }, [report?.diedAt]);

  useEffect(() => {
    if (!report || !canRespawn) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onRespawn();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [report, canRespawn, onRespawn]);

  if (!report) return null;

  const lostItem = report.lostItemId ? ITEMS[report.lostItemId] : null;
  const rar = lostItem ? RARITY_META[lostItem.rarity] : null;
  const luckyLine = LUCKY_LINES[Math.abs(Math.floor(report.diedAt / 1000)) % LUCKY_LINES.length];

  return (
    <div className="m2-death-overlay" role="dialog" aria-modal="true" aria-label="You Died">
      <div className="m2-death-band">
        <h1 className="m2-death-title">You Died</h1>
      </div>

      <div className="m2-death-details">
        <div className="m2-death-cause">
          Slain by <strong>{report.monsterName}</strong> in {report.zoneName}
        </div>

        {lostItem && rar ? (
          <div className="m2-death-loss lost">
            <div
              className="m2-death-loss-icon"
              style={{ borderColor: rar.border, background: rar.bg }}
            >
              <ItemGlyph icon={lostItem.icon} size={22} color={rar.color} />
            </div>
            <div className="m2-death-loss-text">
              <div className="m2-death-loss-head">Equipment Lost</div>
              <div>
                Your <strong style={{ color: rar.color }}>{lostItem.name}</strong>
                {report.lostSlot ? ` (${SLOT_NAMES[report.lostSlot]})` : ''} shattered in the fall
                and is gone forever.
              </div>
            </div>
          </div>
        ) : (
          <div className="m2-death-loss safe">
            <div className="m2-death-loss-text">
              <div className="m2-death-loss-head">No Equipment Lost</div>
              <div>{luckyLine}</div>
            </div>
          </div>
        )}

        <button
          type="button"
          className={`m2-death-respawn ${canRespawn ? 'ready' : ''}`}
          onClick={onRespawn}
          disabled={!canRespawn}
        >
          <RotateCcw size={15} /> Respawn
        </button>
      </div>
    </div>
  );
};

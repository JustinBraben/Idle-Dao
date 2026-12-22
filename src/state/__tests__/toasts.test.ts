import { describe, expect, it } from 'vitest';
import { createInitialState, startGathering } from '../../engine/state';
import { tickGameState } from '../../engine/tick';
import { buildToasts, mergeToasts, TOAST_DURATION_MS } from '../toasts';

describe('item notifications', () => {
  it('keeps a refreshed pickup below newer cards, even when a gain arrives in the same tick', () => {
    const grass = buildToasts([], 0, { herb_spirit_grass: 1 }, {});
    const seeds = buildToasts([], 1000, { seed_spirit_grass: 1 }, {});
    const cards = mergeToasts(grass, seeds);
    const refreshed = mergeToasts(cards, buildToasts([], 2000, { herb_spirit_grass: 2 }, {}));
    expect(refreshed.map((card) => card.id)).toEqual([seeds[0].id, grass[0].id]);

    const gains = buildToasts([], 3000, { herb_spirit_grass: 1, mat_soul_shard: 1 }, {});
    const updated = mergeToasts(refreshed, gains);
    expect(updated.map((card) => card.id)).toEqual(['item-mat_soul_shard', seeds[0].id, grass[0].id]);
    expect(updated[2].gain?.quantity).toBe(4);
    expect(updated[2].createdAt).toBe(3000);
  });

  it('drops the least recently updated card when a full stack receives a new notification', () => {
    const grass = buildToasts([], 0, { herb_spirit_grass: 1 }, {});
    const notices = [1, 2, 3, 4, 5].map((n) => ({
      id: `notice-${n}`, kind: 'info' as const, title: `Notice ${n}`, createdAt: n * 500,
    }));
    const full = notices.slice(0, 4).reduce((cards, notice) => mergeToasts(cards, [notice]), grass);
    const refreshed = mergeToasts(full, buildToasts([], 2200, { herb_spirit_grass: 1 }, {}));
    expect(mergeToasts(refreshed, [notices[4]]).map((card) => card.id)).toEqual([
      'notice-5', 'notice-4', 'notice-3', 'notice-2', grass[0].id,
    ]);
  });

  it('stacks repeated harvests on the same card and refreshes only that item', () => {
    const start = startGathering(createInitialState(), 'herbalism', 'herb_act_spirit_grass');
    const first = tickGameState(start, 2500, () => 0);
    const cards = buildToasts(first.events, 0, first.state.inventory, start.inventory);
    const second = tickGameState(first.state, 2500, () => 0.99);
    const gains = buildToasts(second.events, 2500, second.state.inventory, first.state.inventory);
    const updated = mergeToasts(cards, gains);

    expect(updated).toHaveLength(2);
    const grass = updated.find((t) => t.gain?.item.id === 'herb_spirit_grass');
    expect(grass?.id).toBe(cards.find((t) => t.gain?.item.id === 'herb_spirit_grass')?.id);
    expect(grass?.gain?.quantity).toBe(2);
    expect(grass?.createdAt).toBe(2500);
    expect(updated.find((t) => t.gain?.item.id === 'seed_spirit_grass')?.createdAt).toBe(0);
  });

  it('counts only positive changes, starting over when a card expires', () => {
    const before = { herb_spirit_grass: 5005, seed_spirit_grass: 3 };
    const after = { herb_spirit_grass: 5010, seed_spirit_grass: 1 };
    const first = buildToasts([], 0, after, before);
    expect(first).toHaveLength(1);
    expect(first[0].gain?.quantity).toBe(5);
    const next = buildToasts([], TOAST_DURATION_MS, { ...after, herb_spirit_grass: 5011 }, after);
    const updated = mergeToasts(first, next);
    expect(updated).toHaveLength(1);
    expect(updated[0].gain?.quantity).toBe(1);
  });

  it('combines a rare drop with its inventory gain without hiding unrelated messages', () => {
    const drop = { id: 'drop', kind: 'rare_drop', title: 'Treasure', itemId: 'mat_soul_shard' } as const;
    const warning = { id: 'full', kind: 'warning', title: 'Spatial Ring Full' } as const;
    const incoming = buildToasts([drop, warning, warning], 0, { mat_soul_shard: 3 }, {});
    const cards = mergeToasts([], incoming);
    expect(cards).toHaveLength(2);
    expect(cards.find((t) => t.kind === 'rare_drop')?.gain?.quantity).toBe(3);
    expect(cards.find((t) => t.kind === 'warning')?.title).toBe(warning.title);
  });
});

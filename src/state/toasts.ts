import { ITEMS } from '../data/items';
import type { GameEvent, GameState, ItemDef } from '../types/game';

export const TOAST_DURATION_MS = 4500;
const MAX_TOASTS = 5;

export interface ToastItem extends GameEvent {
  createdAt: number;
  gain?: { item: ItemDef; quantity: number };
}

export function buildToasts(
  events: GameEvent[],
  now: number,
  inventory: GameState['inventory'],
  previousInventory?: GameState['inventory']
): ToastItem[] {
  const incoming: ToastItem[] = [];
  for (const event of events) {
    // A rare drop supplies context for its item card, not a second notification.
    if (!event.itemId) incoming.push({ ...event, createdAt: now });
  }
  if (!previousInventory || previousInventory === inventory) return incoming;

  for (const itemId in inventory) {
    const quantity = inventory[itemId] - (previousInventory[itemId] ?? 0);
    const item = ITEMS[itemId];
    if (quantity <= 0 || !item) continue;
    const drop = events.find((event) => event.itemId === itemId);
    incoming.push({
      id: `item-${itemId}`,
      kind: drop?.kind ?? 'info',
      title: drop?.title ?? item.name,
      detail: drop?.detail,
      gain: { item, quantity },
      createdAt: now,
    });
  }
  return incoming;
}

export function mergeToasts(previous: ToastItem[], incoming: ToastItem[]): ToastItem[] {
  const added: ToastItem[] = [];
  const remaining = [...previous];
  let refreshed = false;
  for (const toast of incoming) {
    if (!toast.gain) {
      const duplicate = (existing: ToastItem) =>
        !existing.gain &&
        toast.createdAt - existing.createdAt < 2000 &&
        toast.kind === existing.kind &&
        toast.title === existing.title &&
        toast.detail === existing.detail;
      if (!added.some(duplicate) && !previous.some(duplicate)) added.push(toast);
      continue;
    }

    const index = remaining.findIndex((existing) => existing.id === toast.id);
    const existing = remaining[index];
    if (existing?.gain && toast.createdAt - existing.createdAt < TOAST_DURATION_MS) {
      const quantity = existing.gain.quantity + toast.gain.quantity;
      remaining[index] = { ...toast, gain: { ...toast.gain, quantity } };
      refreshed = true;
    } else {
      if (existing) remaining.splice(index, 1);
      added.push(toast);
    }
  }
  if (!added.length) return refreshed ? remaining : previous;
  if (added.length >= MAX_TOASTS) return added.slice(0, MAX_TOASTS);

  // Refreshing a card changes its expiry, not its position in the stack.
  while (added.length + remaining.length > MAX_TOASTS) {
    const times = remaining.map((toast) => toast.createdAt);
    remaining.splice(times.lastIndexOf(Math.min(...times)), 1);
  }
  return [...added, ...remaining];
}

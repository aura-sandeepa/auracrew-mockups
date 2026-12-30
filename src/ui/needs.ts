import { useSyncExternalStore } from 'react';

/**
 * What waits for you in the three gateways. Kept outside the screens, so an answer holds when you
 * move between them, the sidebar can show where to look, and the last answer can be taken back.
 */
const OPEN = ['llm:glm', 'llm:budget', 'tool:banking', 'tool:bureau', 'tool:drift', 'tool:wish', 'agent:rounds'];
export type Gateway = 'llm' | 'tool' | 'agent';
interface Needs { done: Record<string, string>; last?: { id: string; text: string; undo: boolean } }

let state: Needs = { done: {} };
const listeners = new Set<() => void>();
const emit = (s: Needs) => { state = s; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Answer one thing. `text` is said back in its place; leave it out when the screen already shows the result. */
export const settle = (id: string, how: string, text?: string, undo = true) => emit({ done: { ...state.done, [id]: how }, last: text ? { id, text, undo } : undefined });
export const undoLast = () => {
  if (!state.last) return;
  const { [state.last.id]: _, ...done } = state.done;
  emit({ done });
};
/** Leaving the page ends the chance to take it back. */
export const forgetLast = () => { if (state.last) emit({ done: state.done }); };

export function useNeeds() {
  const s = useSyncExternalStore(subscribe, () => state);
  return {
    /** How it was answered, or undefined while it waits. */
    how: (id: string) => s.done[id] as string | undefined,
    waits: (id: string) => !(id in s.done),
    count: (g: Gateway) => OPEN.filter((id) => id.startsWith(`${g}:`) && !(id in s.done)).length,
    last: (g: Gateway) => (s.last?.id.startsWith(`${g}:`) ? s.last : undefined),
  };
}

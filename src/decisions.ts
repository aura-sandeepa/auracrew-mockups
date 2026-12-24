import { useSyncExternalStore } from 'react';
import { INBOX } from './data';

/** What the viewer has approved or declined. Shared by the inbox, the home page and the sidebar count; cleared on reload. */
export type Decision = 'approved' | 'declined';
let made: Record<string, Decision> = {};
const listeners = new Set<() => void>();

export function decide(id: string, decision?: Decision) {
  const { [id]: _, ...rest } = made;
  made = decision ? { ...rest, [id]: decision } : rest;
  listeners.forEach((l) => l());
}

export function useDecisions() {
  const done = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => made);
  return { done, open: INBOX.filter((i) => !done[i.id]) };
}

export type HistoryState<T> = { current: T; past: T[]; future: T[] };

export function commitHistory<T>(current: T, next: T, past: T[], future: T[]): HistoryState<T> {
  return { current: next, past: [...past.slice(-49), current], future: [] };
}

export function undoHistory<T>(current: T, past: T[], future: T[]): HistoryState<T> {
  if (!past.length) return { current, past, future };
  return { current: past[past.length - 1], past: past.slice(0, -1), future: [current, ...future] };
}

export function redoHistory<T>(current: T, past: T[], future: T[]): HistoryState<T> {
  if (!future.length) return { current, past, future };
  return { current: future[0], past: [...past, current], future: future.slice(1) };
}

export function appendSavedVersion<T extends object>(current: T, previous: T[] = []): T & { versions: T[] } {
  const { versions: _versions, ...snapshot } = current as T & { versions?: T[] };
  return { ...current, versions: [snapshot as T, ...previous].slice(0, 8) };
}

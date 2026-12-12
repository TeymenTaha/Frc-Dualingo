/** Keeps the active track valid when the selection changes: falls back to the first selected track. */
export function reconcileActiveTrack(selected: readonly string[], active: string): string {
  return selected.includes(active) ? active : (selected[0] ?? '');
}

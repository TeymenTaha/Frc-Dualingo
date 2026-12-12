/** CSS color for a track, falling back to the primary color for unknown tracks. */
export function trackAccent(slug: string): string {
  return `var(--color-track-${slug}, var(--color-primary))`;
}

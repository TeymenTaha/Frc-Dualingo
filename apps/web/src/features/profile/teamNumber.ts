/** Converts the team number input to the API value: empty → no team, anything else → number (validated by the schema). */
export function parseTeamNumberInput(text: string): number | null {
  const trimmed = text.trim();
  return trimmed === '' ? null : Number(trimmed);
}

// What each mode remembers about its finished rounds, for the results screen:
// how many you've played, your best score, and how many days in a row you
// have finished one. Sign Five keeps its own, richer stats (lib/guess.ts).
// Stored in Settings, so it goes along with an export and an import.
import { dayKey } from './guess';
import type { RoundMode, RoundStats } from './types';

export type { RoundMode, RoundStats };

export const EMPTY_ROUND: RoundStats = { played: 0, best: 0, streak: 0, bestStreak: 0 };

/** The day before a YYYY-MM-DD key, as a key. */
function dayBefore(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}

/**
 * Adds a finished round. A second round on the same day doesn't add to the
 * streak; a round the day after the last one does; a gap starts it again at 1.
 * `newBest` is set when this round beat an earlier best (not on the first round).
 */
export function recordRound(
  prev: RoundStats | undefined,
  score: number,
  day: string = dayKey(),
): { stats: RoundStats; newBest: boolean } {
  const p = prev ?? EMPTY_ROUND;
  const streak = p.lastDay === day ? p.streak : p.lastDay === dayBefore(day) ? p.streak + 1 : 1;
  const stats: RoundStats = {
    played: p.played + 1,
    best: Math.max(p.best, score),
    streak,
    bestStreak: Math.max(p.bestStreak, streak),
    lastDay: day,
  };
  return { stats, newBest: p.played > 0 && score > p.best };
}

/** The streak as it stands today: it lapses once a whole day goes by with no round. */
export function currentStreak(s: RoundStats | undefined, day: string = dayKey()): number {
  if (!s?.lastDay) return 0;
  return s.lastDay === day || s.lastDay === dayBefore(day) ? s.streak : 0;
}

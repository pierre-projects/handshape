import { describe, expect, it } from 'vitest';
import { currentStreak, recordRound } from '../app/src/lib/rounds';

describe('recordRound', () => {
  it('starts a streak of one on the first round, with no "new best"', () => {
    const { stats, newBest } = recordRound(undefined, 7, '2026-12-28');
    expect(stats).toEqual({ played: 1, best: 7, streak: 1, bestStreak: 1, lastDay: '2026-12-28' });
    expect(newBest).toBe(false);
  });

  it('keeps the streak for a second round the same day', () => {
    const first = recordRound(undefined, 5, '2026-12-28').stats;
    const { stats } = recordRound(first, 3, '2026-12-28');
    expect(stats.streak).toBe(1);
    expect(stats.played).toBe(2);
    expect(stats.best).toBe(5);
  });

  it('adds to the streak the next day, across a month and a year', () => {
    let s = recordRound(undefined, 5, '2026-11-30').stats;
    s = recordRound(s, 5, '2026-12-01').stats;
    s = recordRound(s, 5, '2026-12-31').stats;
    expect(s.streak).toBe(1);
    s = recordRound(s, 5, '2027-01-01').stats;
    expect(s.streak).toBe(2);
    expect(s.bestStreak).toBe(2);
  });

  it('starts again at one after a missed day, keeping the best streak', () => {
    let s = recordRound(undefined, 5, '2026-12-01').stats;
    s = recordRound(s, 5, '2026-12-02').stats;
    s = recordRound(s, 5, '2026-12-04').stats;
    expect(s.streak).toBe(1);
    expect(s.bestStreak).toBe(2);
  });

  it('marks a new best only when an earlier best is beaten', () => {
    const s = recordRound(undefined, 6, '2026-12-28').stats;
    expect(recordRound(s, 6, '2026-12-28').newBest).toBe(false);
    expect(recordRound(s, 9, '2026-12-28').newBest).toBe(true);
  });
});

describe('currentStreak', () => {
  const s = recordRound(undefined, 5, '2026-12-27').stats;
  it('still counts a streak from yesterday, so today can continue it', () => {
    expect(currentStreak(s, '2026-12-28')).toBe(1);
  });
  it('has lapsed once a whole day goes by', () => {
    expect(currentStreak(s, '2026-12-29')).toBe(0);
  });
  it('is zero before any round', () => {
    expect(currentStreak(undefined, '2026-12-28')).toBe(0);
  });
});

import { describe, it, expect } from 'vitest';

import { GameOutcome, GameRecord } from '../models/gameRecord.model';
import {
  countOutcomes, dailyActivity, formatAverage, formatDuration, formatPercent, latestGames, recentWins, statisticsByLevel, summarize,
} from './statistics.utils';

let nextId = 0;
const game = (outcome: GameOutcome, overrides: Partial<GameRecord> = {}): GameRecord => ({
  id: String(nextId++),
  finishedAt: new Date(2026, 5, 15, 12).getTime(),
  level: 'easy',
  themeId: 'summer',
  outcome,
  moves: 10,
  durationMs: outcome === 'lost' ? 60_000 : 30_000,
  pairsFound: outcome === 'won' ? 8 : 4,
  totalPairs: 8,
  ...overrides,
});

describe('statistics utils', () => {
  describe('summarize', () => {
    it('should return empty figures when no game has been played', () => {
      expect(summarize([])).toEqual({
        played: 0, won: 0, lost: 0, 'gave-up': 0, winRate: null,
        fastestWin: null, fewestMovesWin: null, averageWinTimeMs: null, averageWinMoves: null,
        currentStreak: 0, bestStreak: 0,
      });
    });

    it('should count the games per outcome and compute the win rate', () => {
      const summary = summarize([game('won'), game('lost'), game('won'), game('gave-up')]);

      expect(summary).toMatchObject({ played: 4, won: 2, lost: 1, 'gave-up': 1, winRate: 0.5 });
    });

    it('should find the records and averages among won games only', () => {
      const fast = game('won', { durationMs: 20_000, moves: 14 });
      const efficient = game('won', { durationMs: 40_000, moves: 9 });
      const games = [fast, efficient, game('lost', { moves: 2, durationMs: 60_000 }), game('gave-up', { moves: 0, durationMs: 5_000 })];

      const summary = summarize(games);

      expect(summary.fastestWin).toBe(fast);
      expect(summary.fewestMovesWin).toBe(efficient);
      expect(summary.averageWinTimeMs).toBe(30_000);
      expect(summary.averageWinMoves).toBe(11.5);
    });

    it('should prefer the fastest game among wins with the same number of moves', () => {
      const slow = game('won', { moves: 9, durationMs: 40_000 });
      const fast = game('won', { moves: 9, durationMs: 25_000 });

      expect(summarize([slow, fast]).fewestMovesWin).toBe(fast);
    });

    it('should compute the current and the best win streaks', () => {
      const outcomes: GameOutcome[] = ['won', 'won', 'won', 'lost', 'won', 'gave-up', 'won', 'won'];

      expect(summarize(outcomes.map((o) => game(o)))).toMatchObject({ currentStreak: 2, bestStreak: 3 });
      expect(summarize([game('won'), game('lost')])).toMatchObject({ currentStreak: 0, bestStreak: 1 });
    });
  });

  it('should count outcomes', () => {
    expect(countOutcomes([game('won'), game('won'), game('gave-up')])).toEqual({ won: 2, lost: 0, 'gave-up': 1 });
  });

  it('should give one line per level, in the given order, levels without games included', () => {
    const games = [
      game('won', { level: 'medium', durationMs: 40_000, moves: 20 }),
      game('won', { level: 'medium', durationMs: 50_000, moves: 24 }),
      game('lost', { level: 'medium' }),
      game('won', { level: 'easy', durationMs: 15_000, moves: 9 }),
    ];

    expect(statisticsByLevel(games, ['easy', 'medium', 'difficult'])).toEqual([
      { level: 'easy', played: 1, won: 1, winRate: 1, bestTimeMs: 15_000, averageWinTimeMs: 15_000, averageWinMoves: 9 },
      { level: 'medium', played: 3, won: 2, winRate: 2 / 3, bestTimeMs: 40_000, averageWinTimeMs: 45_000, averageWinMoves: 22 },
      { level: 'difficult', played: 0, won: 0, winRate: null, bestTimeMs: null, averageWinTimeMs: null, averageWinMoves: null },
    ]);
  });

  describe('dailyActivity', () => {
    const now = new Date(2026, 5, 15, 9, 30); // 15 June, 9:30

    it('should give one bucket per day, oldest first, ending today', () => {
      const days = dailyActivity([], 7, now);

      expect(days).toHaveLength(7);
      expect(days[0].date).toEqual(new Date(2026, 5, 9));
      expect(days[6].date).toEqual(new Date(2026, 5, 15));
      expect(days.every((d) => d.total === 0)).toBe(true);
    });

    it('should count the games of each day per outcome, using local days', () => {
      const days = dailyActivity([
        game('won', { finishedAt: new Date(2026, 5, 15, 0, 0).getTime() }),
        game('lost', { finishedAt: new Date(2026, 5, 15, 9, 0).getTime() }),
        game('won', { finishedAt: new Date(2026, 5, 14, 23, 59).getTime() }),
        game('gave-up', { finishedAt: new Date(2026, 5, 9, 8, 0).getTime() }),
      ], 7, now);

      expect(days[6]).toMatchObject({ total: 2, won: 1, lost: 1, 'gave-up': 0 });
      expect(days[5]).toMatchObject({ total: 1, won: 1 });
      expect(days[0]).toMatchObject({ total: 1, 'gave-up': 1 });
    });

    it('should leave out the games before the period (and after today)', () => {
      const days = dailyActivity([
        game('won', { finishedAt: new Date(2026, 5, 8, 23, 59).getTime() }),
        game('won', { finishedAt: new Date(2026, 5, 16, 0, 1).getTime() }),
      ], 7, now);

      expect(days.reduce((sum, d) => sum + d.total, 0)).toBe(0);
    });

    it('should handle days across a daylight saving time change', () => {
      // Europe and North America change time in March: every day still gets its own bucket.
      const days = dailyActivity([game('won', { finishedAt: new Date(2026, 2, 30, 12).getTime() })], 10, new Date(2026, 3, 2, 12));

      expect(new Set(days.map((d) => d.date.getDate())).size).toBe(10);
      expect(days.find((d) => d.date.getDate() === 30)?.won).toBe(1);
    });
  });

  it('should give the last won games, oldest first', () => {
    const games = [game('won', { moves: 1 }), game('lost'), game('won', { moves: 2 }), game('won', { moves: 3 }), game('gave-up')];

    expect(recentWins(games, 2).map((g) => g.moves)).toEqual([2, 3]);
    expect(recentWins(games, 10)).toHaveLength(3);
  });

  it('should give the latest games, newest first, without changing the given list', () => {
    const games = [game('won', { moves: 1 }), game('lost', { moves: 2 }), game('won', { moves: 3 })];

    expect(latestGames(games, 2).map((g) => g.moves)).toEqual([3, 2]);
    expect(latestGames(games).map((g) => g.moves)).toEqual([3, 2, 1]);
    expect(games.map((g) => g.moves)).toEqual([1, 2, 3]);
  });

  it('should format the figures', () => {
    expect(formatDuration(23_456)).toBe('23.5 s');
    expect(formatDuration(60_000)).toBe('60.0 s');
    expect(formatDuration(null)).toBe('–');
    expect(formatPercent(2 / 3)).toBe('67%');
    expect(formatPercent(0)).toBe('0%');
    expect(formatPercent(null)).toBe('–');
    expect(formatAverage(12.345)).toBe('12.3');
    expect(formatAverage(12)).toBe('12');
    expect(formatAverage(null)).toBe('–');
  });
});

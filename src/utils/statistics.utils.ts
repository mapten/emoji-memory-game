// Models
import { GameRecord } from '../models/gameRecord.model';
// Utils
import { addDays, startOfDay } from './date.utils';

export interface OutcomeCounts {
  won: number;
  lost: number;
  'gave-up': number;
}

export interface StatisticsSummary extends OutcomeCounts {
  played: number;
  /** Share of won games, from 0 to 1 (`null` when no game has been played). */
  winRate: number | null;
  /** Won game with the shortest time. */
  fastestWin: GameRecord | null;
  /** Won game with the fewest moves (the fastest one among equals). */
  fewestMovesWin: GameRecord | null;
  /** Averages over won games only (a lost game always lasts the whole countdown). */
  averageWinTimeMs: number | null;
  averageWinMoves: number | null;
  /** Won games in a row, up to the last game. */
  currentStreak: number;
  /** Longest run of won games in a row. */
  bestStreak: number;
}

export interface LevelStatistics {
  level: string;
  played: number;
  won: number;
  winRate: number | null;
  bestTimeMs: number | null;
  averageWinTimeMs: number | null;
  averageWinMoves: number | null;
}

export interface DailyActivity extends OutcomeCounts {
  /** Local midnight of the day. */
  date: Date;
  total: number;
}

const average = (values: number[]): number | null =>
  values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length;

const minBy = <T>(items: T[], ...keys: ((item: T) => number)[]): T | null => items.reduce<T | null>((best, item) => {
  if (best === null) return item;
  for (const key of keys) {
    if (key(item) !== key(best)) return key(item) < key(best) ? item : best;
  }
  return best;
}, null);

export const countOutcomes = (games: readonly GameRecord[]): OutcomeCounts => {
  const counts: OutcomeCounts = { won: 0, lost: 0, 'gave-up': 0 };
  games.forEach((game) => {
    counts[game.outcome] += 1;
  });
  return counts;
};

/** Key figures of a list of games (expected oldest first, as given by the game history). */
export const summarize = (games: readonly GameRecord[]): StatisticsSummary => {
  const wins = games.filter((game) => game.outcome === 'won');

  let currentStreak = 0;
  let bestStreak = 0;
  games.forEach((game) => {
    currentStreak = game.outcome === 'won' ? currentStreak + 1 : 0;
    bestStreak = Math.max(bestStreak, currentStreak);
  });

  return {
    ...countOutcomes(games),
    played: games.length,
    winRate: games.length === 0 ? null : wins.length / games.length,
    fastestWin: minBy(wins, (game) => game.durationMs),
    fewestMovesWin: minBy(wins, (game) => game.moves, (game) => game.durationMs),
    averageWinTimeMs: average(wins.map((game) => game.durationMs)),
    averageWinMoves: average(wins.map((game) => game.moves)),
    currentStreak,
    bestStreak,
  };
};

/** One line per level, in the given order (levels without any game included). */
export const statisticsByLevel = (games: readonly GameRecord[], levelNames: readonly string[]): LevelStatistics[] =>
  levelNames.map((level) => {
    const summary = summarize(games.filter((game) => game.level === level));
    return {
      level,
      played: summary.played,
      won: summary.won,
      winRate: summary.winRate,
      bestTimeMs: summary.fastestWin?.durationMs ?? null,
      averageWinTimeMs: summary.averageWinTimeMs,
      averageWinMoves: summary.averageWinMoves,
    };
  });

/** Games per day and per outcome over the last `days` days, today included (oldest day first, local time). */
export const dailyActivity = (games: readonly GameRecord[], days: number, now: Date = new Date()): DailyActivity[] => {
  const today = startOfDay(now);
  const buckets: DailyActivity[] = Array.from({ length: days }, (_, i) => ({
    date: addDays(today, i - days + 1),
    total: 0,
    won: 0,
    lost: 0,
    'gave-up': 0,
  }));
  const firstDay = buckets[0]?.date.getTime() ?? 0;

  games.forEach((game) => {
    const day = startOfDay(new Date(game.finishedAt));
    if (day.getTime() < firstDay) return;
    const bucket = buckets.find((b) => b.date.getTime() === day.getTime());
    if (!bucket) return; // in the future
    bucket[game.outcome] += 1;
    bucket.total += 1;
  });

  return buckets;
};

/** The last `limit` won games, oldest first. */
export const recentWins = (games: readonly GameRecord[], limit: number): GameRecord[] =>
  games.filter((game) => game.outcome === 'won').slice(-limit);

/** The last `limit` games, newest first. */
export const latestGames = (games: readonly GameRecord[], limit?: number): GameRecord[] => {
  const newestFirst = [...games].reverse();
  return limit === undefined ? newestFirst : newestFirst.slice(0, limit);
};

/** e.g. 23456 -> "23.5 s", `null` -> "–". */
export const formatDuration = (ms: number | null): string =>
  ms === null ? '–' : `${(ms / 1000).toFixed(1)} s`;

/** e.g. 0.666 -> "67%", `null` -> "–". */
export const formatPercent = (rate: number | null): string =>
  rate === null ? '–' : `${Math.round(rate * 100)}%`;

/** e.g. 12.345 -> "12.3" (at most one decimal), `null` -> "–". */
export const formatAverage = (value: number | null): string =>
  value === null ? '–' : String(Math.round(value * 10) / 10);

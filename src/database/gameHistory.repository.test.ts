import { describe, it, expect, vi } from 'vitest';

import { NewGameRecord } from '../models/gameRecord.model';
import { createDatabase } from './database';
import { createGameHistory } from './gameHistory.repository';

const game = (overrides: Partial<NewGameRecord> = {}): NewGameRecord => ({
  finishedAt: 1_000,
  level: 'easy',
  themeId: 'summer',
  outcome: 'won',
  moves: 12,
  durationMs: 30_000,
  pairsFound: 8,
  totalPairs: 8,
  ...overrides,
});

describe('game history (in-memory database)', () => {
  it('should start empty', () => {
    expect(createGameHistory().list()).toEqual([]);
  });

  it('should store a finished game and give it an id', () => {
    const history = createGameHistory();

    const stored = history.record(game());

    expect(stored).toEqual({ id: expect.any(String), ...game() });
    expect(history.list()).toEqual([stored]);
  });

  it('should list the games oldest first, keeping the insertion order of simultaneous games', () => {
    const history = createGameHistory();
    history.record(game({ finishedAt: 3_000, moves: 3 }));
    history.record(game({ finishedAt: 1_000, moves: 1 }));
    history.record(game({ finishedAt: 3_000, moves: 4 }));
    history.record(game({ finishedAt: 2_000, moves: 2 }));

    expect(history.list().map((g) => g.moves)).toEqual([1, 2, 3, 4]);
  });

  it.each([
    ['an unknown outcome', { outcome: 'draw' }],
    ['an unknown theme', { themeId: 'carnival' }],
    ['a value of the wrong type', { moves: '12' }],
    ['a missing value', { durationMs: undefined }],
  ])('should reject a game with %s', (_, overrides) => {
    const history = createGameHistory();

    expect(history.record(game(overrides as Partial<NewGameRecord>))).toBeNull();
    expect(history.list()).toEqual([]);
  });

  it('should accept the games played with a theme of the player', () => {
    const history = createGameHistory();

    expect(history.record(game({ themeId: 'custom-mwmh13b6-0' }))?.themeId).toBe('custom-mwmh13b6-0');
  });

  it('should return the same list until the table changes (React external store snapshot)', () => {
    const history = createGameHistory();
    history.record(game());
    const first = history.list();

    expect(history.list()).toBe(first);

    history.record(game());
    expect(history.list()).not.toBe(first);
    expect(history.list()).toHaveLength(2);
  });

  it('should delete every game on clear, without reusing the old ids', () => {
    const history = createGameHistory();
    const before = history.record(game());

    history.clear();
    expect(history.list()).toEqual([]);

    const after = history.record(game());
    expect(after?.id).not.toBe(before?.id);
  });

  it('should notify subscribers with an up-to-date list, until they unsubscribe', () => {
    const history = createGameHistory();
    const seen: number[] = [];
    const listener = vi.fn(() => seen.push(history.list().length));
    const unsubscribe = history.subscribe(listener);

    history.record(game());
    history.record(game());
    history.clear();
    unsubscribe();
    history.record(game());

    expect(seen).toEqual([1, 2, 0]);
  });

  it('should keep separate databases apart', () => {
    const a = createGameHistory(createDatabase());
    const b = createGameHistory(createDatabase());

    a.record(game());

    expect(a.list()).toHaveLength(1);
    expect(b.list()).toHaveLength(0);
  });
});

// Database
import { Database, createDatabase, database } from './database';
// Models
import { GameRecord, NewGameRecord } from '../models/gameRecord.model';
// Utils
import { isThemeId } from '../utils/customization.utils';

const TABLE = 'games';

/** Reads and writes the finished games (`games` table). */
export interface GameHistory {
  /** Adds a finished game. Returns the stored record, or `null` when the database rejects it (invalid data). */
  record: (game: NewGameRecord) => GameRecord | null;
  /**
   * Every finished game, oldest first. The same array is returned until the table changes,
   * so it can be used as a React external store snapshot.
   */
  list: () => readonly GameRecord[];
  /** Deletes every finished game. */
  clear: () => void;
  /** Calls `listener` after each change of the table. Returns the unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
}

export const createGameHistory = (db: Database = createDatabase()): GameHistory => {
  // Ids are generated here rather than by TinyBase, which starts again from 0 once a table is emptied:
  // an id stays unique after "Clear statistics" (and across visits, should the database be persisted one day).
  let sequence = 0;
  const newId = () => `${Date.now().toString(36)}-${(sequence++).toString(36)}`;

  let snapshot: readonly GameRecord[] | null = null;
  const invalidate = () => {
    snapshot = null;
  };
  db.addTableListener(TABLE, invalidate);

  const readRows = (): GameRecord[] => Object.entries(db.getTable(TABLE))
    .map(([id, row]) => ({ id, ...row }) as GameRecord)
    // Stable sort: games that ended in the same millisecond keep their insertion order.
    .sort((a, b) => a.finishedAt - b.finishedAt);

  return {
    record: (game) => {
      // Any theme id is a string for the database: only real ones are accepted (built-in, or created by the player).
      if (!isThemeId(game.themeId)) return null;
      const id = newId();
      db.setRow(TABLE, id, { ...game });
      // The schema rejects invalid rows: nothing is stored then.
      return db.hasRow(TABLE, id) ? { id, ...game } : null;
    },
    list: () => {
      snapshot ??= readRows();
      return snapshot;
    },
    clear: () => {
      db.delTable(TABLE);
    },
    subscribe: (listener) => {
      // Invalidates the snapshot first, whatever the order TinyBase calls its listeners in.
      const listenerId = db.addTableListener(TABLE, () => {
        invalidate();
        listener();
      });
      return () => {
        db.delListener(listenerId);
      };
    },
  };
};

/** The finished games of the application, stored in the application database. */
export const gameHistory: GameHistory = createGameHistory(database);

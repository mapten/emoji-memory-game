import { useSyncExternalStore } from 'react';

// Database
import { GameHistory, gameHistory } from '../database/gameHistory.repository';
// Models
import { GameRecord } from '../models/gameRecord.model';

/** Finished games (oldest first). The component re-renders whenever a game is recorded or the history is cleared. */
export const useGameHistory = (history: GameHistory = gameHistory): readonly GameRecord[] =>
  useSyncExternalStore(history.subscribe, history.list);

import { describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { gameHistory } from '../../../database/gameHistory.repository';
import { customizations } from '../../../database/customizations.repository';
import { NewGameRecord } from '../../../models/gameRecord.model';
import { Statistics } from './Statistics';

const today = new Date();
const game = (overrides: Partial<NewGameRecord> = {}): NewGameRecord => ({
  finishedAt: today.getTime(),
  level: 'easy',
  themeId: 'summer',
  outcome: 'won',
  moves: 12,
  durationMs: 30_000,
  pairsFound: 8,
  totalPairs: 8,
  ...overrides,
});

const renderUI = () => render(
  <MemoryRouter initialEntries={['/configuration/statistics']}>
    <Routes>
      <Route path="/configuration/statistics" element={<Statistics />} />
      <Route path="/select-difficulty" element={<div>Level selection</div>} />
    </Routes>
  </MemoryRouter>,
);

const statCard = (label: string) => screen.getAllByTestId('stat-card').find((card) => card.textContent?.includes(label))!;

describe('Statistics', () => {
  beforeEach(() => {
    gameHistory.clear();
    customizations.resetAll();
  });

  it('should invite to play when no game has been recorded', () => {
    renderUI();

    expect(screen.getByTestId('statistics-empty')).toHaveTextContent('No games played yet.');

    fireEvent.click(screen.getByText('Start game 🚀'));
    expect(screen.getByText('Level selection')).toBeInTheDocument();
  });

  it('should tell that the statistics are only kept in memory', () => {
    renderUI();

    expect(screen.getByText(/kept in memory while the game is open/)).toBeInTheDocument();
  });

  describe('with games', () => {
    beforeEach(() => {
      gameHistory.record(game({ outcome: 'won', level: 'easy', durationMs: 25_000, moves: 10 }));
      gameHistory.record(game({ outcome: 'lost', level: 'easy', durationMs: 60_000, moves: 14, pairsFound: 5 }));
      gameHistory.record(game({ outcome: 'won', level: 'medium', durationMs: 48_000, moves: 20, pairsFound: 12, totalPairs: 12 }));
      gameHistory.record(game({ outcome: 'won', level: 'easy', durationMs: 32_500, moves: 8 }));
    });

    it('should show the key figures', () => {
      renderUI();

      expect(statCard('Games played')).toHaveTextContent('4');
      expect(statCard('Games played')).toHaveTextContent('3 won · 1 time up · 0 gave up');
      expect(statCard('Win rate')).toHaveTextContent('75%');
      expect(statCard('Best time')).toHaveTextContent('25.0 s');
      expect(statCard('Fewest moves')).toHaveTextContent('8');
      expect(statCard('Win streak')).toHaveTextContent('2Best: 2');
    });

    it('should draw the charts', () => {
      renderUI();

      expect(screen.getByRole('img', { name: /^Results\. won: 75%/ })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: /^Activity\..*Today: 4 \(3 Won, 1 Time up, 0 Gave up\)$/ })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Progress. 3 values, from 25.0 s to 32.5 s, average 35.2 s' })).toBeInTheDocument();
    });

    it('should show the results per level', () => {
      renderUI();

      const rows = screen.getAllByTestId('level-statistics-row');
      expect(rows.map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
        ['easy', '3', '2', '67%', '25.0 s', '28.8 s', '9'],
        ['medium', '1', '1', '100%', '48.0 s', '48.0 s', '20'],
        ['difficult', '0', '0', '–', '–', '–', '–'],
      ]);
    });

    it('should list the latest games, newest first', () => {
      renderUI();

      const rows = screen.getAllByTestId('latest-game-row');
      expect(rows).toHaveLength(4);
      expect(rows[0]).toHaveTextContent('easy');
      expect(rows[0]).toHaveTextContent('☀️ Summer');
      expect(within(rows[0]).getByText('Won')).toBeInTheDocument();
      expect(rows[0]).toHaveTextContent('8/8');
      expect(rows[0]).toHaveTextContent('32.5 s');
      expect(within(rows[2]).getByText('Time up')).toBeInTheDocument();
      expect(rows[2]).toHaveTextContent('5/8');
    });

    it('should show the current name of a theme of the player, and tell when it was deleted', () => {
      const created = customizations.createTheme({ name: 'Unicorn', icon: '🦄', from: 'summer' });
      if (!created.ok) throw new Error(created.error);
      gameHistory.record(game({ themeId: created.id }));
      renderUI();
      expect(screen.getAllByTestId('latest-game-row')[0]).toHaveTextContent('🦄 Unicorn');

      act(() => {
        customizations.deleteTheme(created.id);
      });

      expect(screen.getAllByTestId('latest-game-row')[0]).toHaveTextContent('🗑️ Deleted theme');
    });

    it('should filter everything by level', () => {
      renderUI();

      fireEvent.click(screen.getByRole('radio', { name: 'Medium' }));

      expect(statCard('Games played')).toHaveTextContent('1');
      expect(statCard('Win rate')).toHaveTextContent('100%');
      expect(screen.getAllByTestId('level-statistics-row')).toHaveLength(1);
      expect(screen.getAllByTestId('latest-game-row')).toHaveLength(1);

      fireEvent.click(screen.getByRole('radio', { name: 'Difficult' }));
      expect(screen.getByTestId('statistics-level-empty')).toHaveTextContent('No games played at the difficult level yet.');

      fireEvent.click(screen.getByRole('radio', { name: 'All levels' }));
      expect(statCard('Games played')).toHaveTextContent('4');
    });

    it('should update when a new game is recorded', () => {
      renderUI();

      act(() => {
        gameHistory.record(game({ outcome: 'gave-up', moves: 3, durationMs: 12_000, pairsFound: 1 }));
      });

      expect(statCard('Games played')).toHaveTextContent('5');
      expect(statCard('Win streak')).toHaveTextContent('0Best: 2');
      expect(within(screen.getAllByTestId('latest-game-row')[0]).getByText('Gave up')).toBeInTheDocument();
    });

    it('should show 10 games, then all of them on demand', () => {
      for (let i = 0; i < 8; i++) gameHistory.record(game());
      renderUI();

      expect(screen.getAllByTestId('latest-game-row')).toHaveLength(10);

      fireEvent.click(screen.getByText('Show all 12 games'));
      expect(screen.getAllByTestId('latest-game-row')).toHaveLength(12);

      fireEvent.click(screen.getByText('Show fewer games'));
      expect(screen.getAllByTestId('latest-game-row')).toHaveLength(10);
    });

    it('should clear the statistics after confirmation', () => {
      renderUI();

      fireEvent.click(screen.getByText('🗑️ Clear statistics'));
      expect(screen.getByText('Clear statistics?')).toBeInTheDocument();
      fireEvent.click(screen.getByText('Keep them'));
      expect(screen.queryByText('Clear statistics?')).not.toBeInTheDocument();
      expect(gameHistory.list()).toHaveLength(4);

      fireEvent.click(screen.getByText('🗑️ Clear statistics'));
      fireEvent.click(screen.getByText('🗑️ Clear'));

      expect(gameHistory.list()).toHaveLength(0);
      expect(screen.getByTestId('statistics-empty')).toBeInTheDocument();
    });
  });
});

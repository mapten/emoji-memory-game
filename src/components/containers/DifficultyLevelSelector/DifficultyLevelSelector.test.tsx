import { describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import { customizations } from '../../../database/customizations.repository';
import { useThemeStore } from '../../../store/theme.store';
import { DifficultyLevelSelector } from './DifficultyLevelSelector';

const Location = () => <div data-testid="location">{useLocation().pathname + useLocation().search}</div>;

const renderUI = () => render(
  <MemoryRouter initialEntries={['/select-difficulty']}>
    <Routes>
      <Route path="/" element={<div>Home page</div>} />
      <Route path="/select-difficulty" element={<DifficultyLevelSelector />} />
      <Route path="/game" element={<div>Game page</div>} />
    </Routes>
    <Location />
  </MemoryRouter>,
);

describe('DifficultyLevelSelector', () => {
  beforeEach(() => {
    customizations.resetAll();
    useThemeStore.setState({ selection: 'auto', animationsPaused: null, autoThemeId: 'spring' });
  });

  it('should preview the board sizes of the displayed theme', () => {
    customizations.setBoardSize('spring', 'medium', { columns: 8, rows: 6 });
    customizations.setBoardSize('winter', 'easy', { columns: 2, rows: 2 }); // another theme
    renderUI();

    const medium = screen.getByText('medium').closest('button') as HTMLElement;
    expect(medium.querySelectorAll('.aspect-square')).toHaveLength(48);
    const easy = screen.getByText('easy').closest('button') as HTMLElement;
    expect(easy.querySelectorAll('.aspect-square')).toHaveLength(16);
  });

  it('should start a game at the selected level', () => {
    renderUI();

    fireEvent.click(screen.getByText('medium'));

    expect(screen.getByTestId('location')).toHaveTextContent('/game?difficulty=medium');
  });

  it('should go back to the home page', () => {
    renderUI();

    fireEvent.click(screen.getByText('⬅️ Back to home'));

    expect(screen.getByText('Home page')).toBeInTheDocument();
  });
});

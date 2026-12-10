import { describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { useThemeStore } from '../../../store/theme.store';
import { customizations } from '../../../database/customizations.repository';
import { Home } from './Home';

const renderUI = () => render(<MemoryRouter><Home /></MemoryRouter>);

describe('Home', () => {
  beforeEach(() => {
    useThemeStore.setState({ selection: 'auto', animationsPaused: null, autoThemeId: 'summer' });
  });

  it('should not display the edition stamp during a regular season', () => {
    renderUI();

    expect(screen.queryByTestId('edition-stamp')).not.toBeInTheDocument();
  });

  it.each([
    ['christmas', '🎄', 'Christmas Edition'],
    ['halloween', '🎃', 'Halloween Edition'],
    ['easter', '🐣', 'Easter Edition'],
  ] as const)('should display the %s stamp with its emoji', (themeId, icon, text) => {
    renderUI();

    act(() => useThemeStore.getState().setSelection(themeId));

    expect(screen.getByTestId('edition-stamp')).toHaveTextContent(`${icon}${text}`);
  });

  it('should display the stamp of a theme of the player, with its name and icon', () => {
    const created = customizations.createTheme({ name: 'Unicorn', icon: '🦄', from: 'summer' });
    if (!created.ok) throw new Error(created.error);
    renderUI();

    act(() => useThemeStore.getState().setSelection(created.id));

    expect(screen.getByTestId('edition-stamp')).toHaveTextContent('🦄Unicorn Edition');
  });

  it('should open the configuration', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/configuration" element={<div>Configuration page</div>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText('⚙️ Configuration'));

    expect(screen.getByText('Configuration page')).toBeInTheDocument();
  });
});

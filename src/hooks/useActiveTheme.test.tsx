import { describe, it, expect, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';

import { themes } from '../configuration/themes.configuration';
import { customizations } from '../database/customizations.repository';
import { useThemeStore } from '../store/theme.store';
import { useActiveTheme } from './useActiveTheme';
import { useLevels } from './useLevels';
import { useThemeBackground } from './useThemeBackground';

describe('useActiveTheme', () => {
  beforeEach(() => {
    customizations.resetAll();
    useThemeStore.setState({ selection: 'auto', animationsPaused: null, autoThemeId: 'winter' });
  });

  it('should give today\'s theme by default, as configured', () => {
    const { result } = renderHook(() => useActiveTheme());

    expect(result.current).toMatchObject({ ...themes.winter, background: { kind: 'scene', scene: 'winter' }, isCustomized: false });
  });

  it('should give the same object until something changes', () => {
    const { result, rerender } = renderHook(() => useActiveTheme());
    const first = result.current;

    rerender();
    expect(result.current).toBe(first);

    act(() => {
      customizations.setColor('winter', 'primary', '#000000');
    });
    expect(result.current).not.toBe(first);
    expect(result.current.colors.primary).toBe('#000000');
  });

  it('should give the theme of the player that is selected', () => {
    const created = customizations.createTheme({ name: 'Unicorn', icon: '🦄', from: 'spring' });
    if (!created.ok) throw new Error(created.error);
    useThemeStore.setState({ selection: created.id });

    const { result } = renderHook(() => useActiveTheme());

    expect(result.current).toMatchObject({ id: created.id, name: 'Unicorn', kind: 'custom', colors: themes.spring.colors });
  });

  it('should fall back to today\'s theme when the selected theme does not exist any more', () => {
    const created = customizations.createTheme({ name: 'Unicorn', icon: '🦄', from: 'spring' });
    if (!created.ok) throw new Error(created.error);
    useThemeStore.setState({ selection: created.id });
    const { result } = renderHook(() => useActiveTheme());

    act(() => {
      customizations.deleteTheme(created.id);
    });

    expect(result.current.id).toBe('winter');
  });

  it('should give the levels and the background of the displayed theme', () => {
    customizations.setBoardSize('winter', 'easy', { columns: 2, rows: 3 });
    customizations.setBackground('winter', 'plain');

    const { result } = renderHook(() => ({ levels: useLevels(), background: useThemeBackground() }));

    expect(result.current.levels[0]).toEqual({ name: 'easy', verticalCards: 2, horizontalCards: 3 });
    expect(result.current.background).toEqual({ kind: 'plain' });

    act(() => useThemeStore.getState().setSelection('summer'));
    expect(result.current.levels[0]).toEqual({ name: 'easy', verticalCards: 4, horizontalCards: 4 });
    expect(result.current.background).toEqual({ kind: 'scene', scene: 'summer' });
  });
});

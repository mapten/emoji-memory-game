import { describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { useThemeStore } from '../../../store/theme.store';
import { usePerformanceStore } from '../../../store/performance.store';
import { customizations } from '../../../database/customizations.repository';
import { ThemedBackground } from './ThemedBackground';

/**
 * jsdom has no AnimationEvent, so React listens to the prefixed `webkitAnimationEnd` there
 * (browsers use `animationend`): fire both.
 */
const endAnimation = (element: Element) => {
  fireEvent.animationEnd(element);
  fireEvent(element, new Event('webkitAnimationEnd', { bubbles: true }));
};

describe('ThemedBackground', () => {
  beforeEach(() => {
    useThemeStore.setState({ selection: 'auto', animationsPaused: null, autoThemeId: 'winter' });
    usePerformanceStore.setState({ hardwareReasons: [], lowFrameRateDetectedAt: null, detectionDisabled: false });
    customizations.resetAll();
  });

  describe('background chosen in the configuration', () => {
    it('should show the scene chosen for the displayed theme', () => {
      render(<ThemedBackground />);

      act(() => {
        customizations.setBackground('winter', 'summer');
      });
      endAnimation(screen.getByTestId('background-summer'));

      expect(screen.queryByTestId('background-winter')).not.toBeInTheDocument();
      expect(screen.getByTestId('themed-background')).toHaveAttribute('data-theme', 'winter');
      expect(screen.getByTestId('themed-background')).toHaveAttribute('data-scene', 'summer');
    });

    it('should show the scene of each theme: another theme keeps its own', () => {
      customizations.setBackground('winter', 'summer');
      render(<ThemedBackground />);
      expect(screen.getByTestId('background-summer')).toBeInTheDocument();

      act(() => useThemeStore.getState().setSelection('halloween'));
      endAnimation(screen.getByTestId('background-halloween'));

      expect(screen.queryByTestId('background-summer')).not.toBeInTheDocument();
      expect(screen.getByTestId('themed-background')).toHaveAttribute('data-scene', 'halloween');
    });

    it('should cross-fade to the plain background, then back to the theme scene', () => {
      render(<ThemedBackground />);

      act(() => {
        customizations.setBackground('winter', 'plain');
      });
      expect(screen.getByTestId('background-plain')).toHaveClass('is-entering');
      endAnimation(screen.getByTestId('background-plain'));
      expect(screen.queryByTestId('background-winter')).not.toBeInTheDocument();
      expect(document.getElementById('plain-background')).toBeInTheDocument();

      act(() => {
        customizations.setBackground('winter', 'winter');
      });
      expect(screen.getByTestId('background-winter')).toHaveClass('is-entering');
    });
  });

  describe('background of a theme of the player', () => {
    const image = (mimeType: string, stillDataUrl?: string) => ({
      dataUrl: `data:${mimeType};base64,AAAA`, stillDataUrl, name: 'bg', mimeType, width: 80, height: 80, size: 100,
    });
    const displayTheme = () => {
      const created = customizations.createTheme({ name: 'Meadow', icon: '🌼', from: 'blank' });
      if (!created.ok) throw new Error(created.error);
      useThemeStore.setState({ selection: created.id });
      return created.id;
    };

    it('should show its colour, without any scene', () => {
      const id = displayTheme();
      customizations.setBackgroundColor(id, '#FFF3E0');
      render(<ThemedBackground />);

      expect(document.getElementById('custom-background')).toHaveStyle({ backgroundColor: '#FFF3E0' });
      expect(screen.queryByTestId('background-image')).not.toBeInTheDocument();
      expect(document.querySelector('svg')).not.toBeInTheDocument();
    });

    it('should change the colour without a new cross-fade', () => {
      const id = displayTheme();
      render(<ThemedBackground />);

      act(() => {
        customizations.setBackgroundColor(id, '#123456');
      });

      expect(screen.getAllByTestId(/^background-/)).toHaveLength(1);
      expect(document.getElementById('custom-background')).toHaveStyle({ backgroundColor: '#123456' });
    });

    it('should show its image as chosen, and cross-fade to a new image', () => {
      const id = displayTheme();
      customizations.setBackgroundImage(id, image('image/png'));
      customizations.setBackgroundFit(id, 'contain');
      render(<ThemedBackground />);

      const shown = screen.getByTestId('background-image');
      expect(shown).toHaveAttribute('data-fit', 'contain');
      expect(shown).toHaveClass('custom-background-image--contain');
      expect(shown.style.backgroundImage).toBe('url("data:image/png;base64,AAAA")');

      act(() => {
        customizations.setBackgroundImage(id, image('image/jpeg'));
      });
      expect(screen.getAllByTestId(/^background-custom/)).toHaveLength(2);
    });

    it('should show the still frame of a GIF when the animations are paused', () => {
      const id = displayTheme();
      customizations.setBackgroundImage(id, image('image/gif', 'data:image/png;base64,STILL'));
      render(<ThemedBackground />);
      expect(screen.getByTestId('background-image').style.backgroundImage).toBe('url("data:image/gif;base64,AAAA")');

      act(() => useThemeStore.getState().setAnimationsPaused(true));

      expect(screen.getByTestId('background-image').style.backgroundImage).toBe('url("data:image/png;base64,STILL")');
    });
  });

  it('should display the background of the active theme', () => {
    render(<ThemedBackground />);

    expect(screen.getByTestId('background-winter')).toBeInTheDocument();
    expect(document.getElementById('winter-background')).toBeInTheDocument();
  });

  it('should cross-fade to the new background when the theme changes', () => {
    render(<ThemedBackground />);

    act(() => useThemeStore.getState().setSelection('halloween'));

    // Both scenes are displayed during the fade, the new one on top.
    expect(screen.getByTestId('background-winter')).toBeInTheDocument();
    expect(screen.getByTestId('background-halloween')).toHaveClass('is-entering');

    endAnimation(screen.getByTestId('background-halloween'));

    expect(screen.queryByTestId('background-winter')).not.toBeInTheDocument();
    expect(screen.getByTestId('background-halloween')).toBeInTheDocument();
  });

  it('should ignore the end of the animations inside the scene', () => {
    render(<ThemedBackground />);
    act(() => useThemeStore.getState().setSelection('spring'));

    endAnimation(document.querySelector('#spring-background .sun-glow') as Element);

    expect(screen.getByTestId('background-winter')).toBeInTheDocument();
  });

  it('should pause the animations when the player asks for it', () => {
    render(<ThemedBackground />);
    expect(screen.getByTestId('background-winter')).not.toHaveClass('is-paused');

    act(() => useThemeStore.getState().setAnimationsPaused(true));

    expect(screen.getByTestId('background-winter')).toHaveClass('is-paused');
  });

  it('should keep a static background on a low-end device', () => {
    usePerformanceStore.setState({ hardwareReasons: ['low-memory'] });
    render(<ThemedBackground />);

    expect(screen.getByTestId('background-winter')).toHaveClass('is-paused');
    expect(document.getElementById('winter-background')).toBeInTheDocument();
    expect(screen.getByTestId('themed-background')).toHaveAttribute('data-static', 'true');
  });

  it('should switch backgrounds instantly, without cross-fade, on a low-end device', () => {
    usePerformanceStore.setState({ hardwareReasons: ['low-memory'] });
    render(<ThemedBackground />);

    act(() => useThemeStore.getState().setSelection('halloween'));

    expect(screen.queryByTestId('background-winter')).not.toBeInTheDocument();
    expect(screen.getByTestId('background-halloween')).not.toHaveClass('is-entering');
  });
});

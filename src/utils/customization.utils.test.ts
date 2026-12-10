import { describe, it, expect } from 'vitest';

import { levels } from '../configuration/game.configuration';
import { themeOrder, themes } from '../configuration/themes.configuration';
import { Customizations } from '../models/customization.model';
import {
  baseThemeOf, boardSizeError, contrastRatio, defaultBackgroundColor, emojiKey, mixHex, sameEmoji, customizeLevels, deckFor, emojisError, iconError, isCustomThemeId, isHexColor, isThemeId,
  maxBoardPairs, parseEmojis, resolveTheme, resolveThemes, themeNameError,
} from './customization.utils';

const none: Customizations = { customThemes: [], settings: {} };
const defaultSizes = { easy: { columns: 4, rows: 4 }, medium: { columns: 6, rows: 4 }, difficult: { columns: 6, rows: 5 } };

describe('customization utils', () => {
  it('should recognise hex colours and theme ids', () => {
    expect(isHexColor('#1e88E5')).toBe(true);
    expect(isHexColor('1e88e5')).toBe(false);
    expect(isCustomThemeId('custom-mwmh13b6-0')).toBe(true);
    expect(isCustomThemeId('custom-')).toBe(false);
    expect(isCustomThemeId('spring')).toBe(false);
    expect(isThemeId('spring')).toBe(true);
    expect(isThemeId('custom-abc')).toBe(true);
    expect(isThemeId('carnival')).toBe(false);
  });

  describe('resolveTheme', () => {
    it('should give a built-in theme as configured when nothing is changed', () => {
      expect(resolveTheme('winter', none)).toEqual({
        ...themes.winter, basedOn: 'winter', background: { kind: 'scene', scene: 'winter' }, boardSizes: defaultSizes, isCustomized: false,
      });
    });

    it('should apply the changes of a built-in theme', () => {
      const theme = resolveTheme('winter', { ...none, settings: { winter: {
        colors: { primary: '#000000' }, emojis: ['🐱', '🐶'], background: 'plain', boardSizes: { easy: { columns: 2, rows: 2 } },
      } } });

      expect(theme).toMatchObject({
        colors: { ...themes.winter.colors, primary: '#000000' }, emojis: ['🐱', '🐶'], background: { kind: 'plain' },
        boardSizes: { ...defaultSizes, easy: { columns: 2, rows: 2 } }, isCustomized: true, name: 'Winter', kind: 'season',
      });
      expect(themes.winter.colors.primary).not.toBe('#000000'); // the configuration is not modified
    });

    it('should build a theme of the player on its base', () => {
      const customizations: Customizations = {
        customThemes: [{ id: 'custom-a', basedOn: 'halloween', createdAt: 1 }],
        settings: { 'custom-a': { name: 'Unicorn', icon: '🦄', colors: { stamp: '#FF00FF' } } },
      };

      expect(resolveTheme('custom-a', customizations)).toMatchObject({
        id: 'custom-a', kind: 'custom', name: 'Unicorn', icon: '🦄', basedOn: 'halloween',
        background: { kind: 'custom', color: defaultBackgroundColor(themes.halloween.colors) },
        emojis: themes.halloween.emojis, colors: { ...themes.halloween.colors, stamp: '#FF00FF' }, isCustomized: true,
      });
      // Name and icon alone do not count as changes.
      expect(resolveTheme('custom-a', { ...customizations, settings: { 'custom-a': { name: 'Unicorn', icon: '🦄' } } })?.isCustomized).toBe(false);
    });

    it('should give nothing for an unknown theme', () => {
      expect(resolveTheme('custom-deleted', none)).toBeNull();
    });

    it('should list the built-in themes, then the player ones', () => {
      const customizations: Customizations = {
        customThemes: [{ id: 'custom-a', basedOn: 'spring', createdAt: 1 }, { id: 'custom-b', basedOn: 'easter', createdAt: 2 }],
        settings: { 'custom-a': { name: 'A', icon: '🅰️' }, 'custom-b': { name: 'B', icon: '🅱️' } },
      };

      expect(resolveThemes(customizations).map((t) => t.id)).toEqual([...themeOrder, 'custom-a', 'custom-b']);
    });
  });

  it('should mix colours, and make the default background colour of the themes of the player', () => {
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');
    expect(mixHex('#1E88E5', '#FFFFFF', 0)).toBe('#1E88E5');
    expect(mixHex('#1E88E5', '#FFFFFF', 1)).toBe('#FFFFFF');
    expect(defaultBackgroundColor({ ...themes.spring.colors, quinary: '#00F5D4' })).toBe('#8CFBEC');
  });

  it('should give the defaults of a theme: built-in, or from zero', () => {
    expect(baseThemeOf('easter')).toBe(themes.easter);
    expect(baseThemeOf('blank').colors.primary).toBe('#9B5DE5');
    expect(baseThemeOf('blank').emojis).toHaveLength(24);
  });

  it('should give the colour and image background of a theme of the player', () => {
    const customizations: Customizations = {
      customThemes: [{ id: 'custom-a', basedOn: 'blank', createdAt: 1 }],
      settings: { 'custom-a': { name: 'A', icon: '🅰️', backgroundColor: '#FFF3E0', backgroundImage: 'image-1', backgroundFit: 'tile' } },
    };

    expect(resolveTheme('custom-a', customizations)?.background).toEqual({ kind: 'custom', color: '#FFF3E0', image: { id: 'image-1', fit: 'tile' } });
    // A built-in theme keeps its scene, whatever else is stored.
    expect(resolveTheme('spring', { ...customizations, settings: { spring: { backgroundColor: '#FFF3E0' } } })?.background)
      .toEqual({ kind: 'scene', scene: 'spring' });
  });

  it('should apply board sizes to the levels (columns = vertical cards, rows = horizontal cards)', () => {
    const customized = customizeLevels(levels, { ...defaultSizes, medium: { columns: 8, rows: 3 } });

    expect(customized[0]).toBe(levels[0]);
    expect(customized[1]).toEqual({ name: 'medium', verticalCards: 8, horizontalCards: 3 });
  });

  it('should find the pairs of the biggest board', () => {
    expect(maxBoardPairs(defaultSizes)).toBe(15);
  });

  describe('boardSizeError', () => {
    it('should accept a valid size', () => {
      expect(boardSizeError({ columns: 8, rows: 6 }, 24)).toBeNull();
      expect(boardSizeError({ columns: 2, rows: 2 }, 2)).toBeNull();
    });

    it.each([
      [{ columns: 1, rows: 4 }, 'Columns and rows go from 2 to 12.'],
      [{ columns: 13, rows: 2 }, 'Columns and rows go from 2 to 12.'],
      [{ columns: 5, rows: 3 }, '5 × 3 makes 15 cards: the number of cards must be even (they go in pairs).'],
      [{ columns: 8, rows: 8 }, '32 pairs needed, but the theme only has 24 emojis. Add emojis first (Emojis tab).'],
    ])('should explain why %o cannot be used', (size, error) => {
      expect(boardSizeError(size, 24)).toBe(error);
    });
  });

  describe('emojisError', () => {
    const theme = { icon: '🌸', boardSizes: defaultSizes };
    const fifteen = [...'🐱🐶🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐦'.match(/\p{Extended_Pictographic}/gu)!];

    it('should accept enough distinct emojis without the icon', () => {
      expect(fifteen).toHaveLength(15);
      expect(emojisError(fifteen, theme)).toBeNull();
    });

    it('should refuse duplicates, the icon and too few emojis', () => {
      expect(emojisError([...fifteen, '🐱'], theme)).toBe('Each emoji can only be used once.');
      expect(emojisError([...fifteen, '🌸'], theme)).toBe('🌸 is the card back icon: it cannot be on the cards.');
      expect(emojisError(fifteen.slice(1), theme)).toBe('At least 15 emojis are needed: the biggest board has 15 pairs.');
    });
  });

  it('should treat emojis with and without variation selector as the same one', () => {
    expect(emojiKey('☔️')).toBe('☔');
    expect(sameEmoji('☔', '☔️')).toBe(true);
    expect(sameEmoji('☔', '⛄')).toBe(false);
    const theme = { icon: '⭐', boardSizes: { easy: { columns: 2, rows: 2 } } };
    expect(emojisError(['☔', '☔️'], theme)).toBe('Each emoji can only be used once.');
    expect(emojisError(['⭐️', '🐱'], theme)).toBe('⭐ is the card back icon: it cannot be on the cards.');
    expect(parseEmojis('☔ ☔️')).toEqual(['☔']);
    expect(deckFor({ emojis: ['☔'], icon: '⭐', basedOn: 'spring' }, 30).filter((emoji) => sameEmoji(emoji, '☔'))).toHaveLength(1);
  });

  it('should check theme names', () => {
    expect(themeNameError('Unicorn', ['Spring'])).toBeNull();
    expect(themeNameError('   ', [])).toBe('Give the theme a name.');
    expect(themeNameError(' spring ', ['Spring'])).toBe('There is already a theme called "spring".');
    expect(themeNameError('x'.repeat(25), [])).toBe('The name is too long (24 characters at most).');
  });

  it('should check icons: exactly one emoji', () => {
    expect(iconError('🦄')).toBeNull();
    expect(iconError(' 🇫🇷 ')).toBeNull();
    expect(iconError('👨‍👩‍👧')).toBeNull();
    expect(iconError('🦄🐙')).toBe('The icon must be one emoji.');
    expect(iconError('🦄 x')).toBe('The icon must be one emoji.');
    expect(iconError('')).toBe('The icon must be one emoji.');
  });

  describe('parseEmojis', () => {
    it('should keep the emojis of a text, once each, in order', () => {
      expect(parseEmojis('🐱 hello 🐶🦊, 🐱!')).toEqual(['🐱', '🐶', '🦊']);
    });

    it('should keep emojis made of several characters whole', () => {
      expect(parseEmojis('🇫🇷👍🏽👨‍👩‍👧❤️')).toEqual(['🇫🇷', '👍🏽', '👨‍👩‍👧', '❤️']);
    });

    it('should find nothing in plain text', () => {
      expect(parseEmojis('abc 123 #*')).toEqual([]);
    });
  });

  it('should compute contrast ratios', () => {
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21);
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21);
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1);
  });

  describe('deckFor', () => {
    it('should use the theme emojis when they are enough', () => {
      expect(deckFor(themes.easter, 15)).toBe(themes.easter.emojis);
    });

    it('should complete a too small selection with other emojis, never with the card back icon', () => {
      const theme = { emojis: ['🐱', '🐶'], icon: themes.easter.icon, basedOn: 'easter' as const };

      const deck = deckFor(theme, 15);

      expect(deck.slice(0, 2)).toEqual(['🐱', '🐶']);
      expect(deck.slice(2, 4)).toEqual(themes.easter.emojis.slice(0, 2)); // the emojis of its base theme first
      expect(deck.length).toBeGreaterThanOrEqual(15);
      expect(new Set(deck).size).toBe(deck.length);
      expect(deck).not.toContain(themes.easter.icon);
    });
  });
});

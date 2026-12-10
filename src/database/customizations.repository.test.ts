import { describe, it, expect, vi } from 'vitest';

import { blankTheme } from '../configuration/customization.configuration';
import { themes } from '../configuration/themes.configuration';
import { PreparedImage } from '../models/customization.model';
import { CustomThemeId } from '../models/theme.model';
import { defaultBackgroundColor, resolveTheme } from '../utils/customization.utils';
import { createDatabase } from './database';
import { CustomizationsRepository, createCustomizationsRepository } from './customizations.repository';
import { createGameHistory } from './gameHistory.repository';

const empty = { customThemes: [], settings: {} };
const resolved = (repository: CustomizationsRepository, id: Parameters<typeof resolveTheme>[0]) => resolveTheme(id, repository.get());
const create = (repository: CustomizationsRepository, input: Partial<{ name: string; icon: string; from: Parameters<typeof resolveTheme>[0] | 'blank' }> = {}) => {
  const result = repository.createTheme({ name: 'Unicorn', icon: '🦄', from: 'spring', ...input });
  if (!result.ok) throw new Error(result.error);
  return result.id;
};
const animals = ['🐱', '🐶', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🐺'];

describe('customizations (in-memory database)', () => {
  it('should start without any custom theme or change', () => {
    expect(createCustomizationsRepository().get()).toEqual(empty);
  });

  describe('creating a theme', () => {
    it('should create a theme from a built-in one, with its name and icon', () => {
      const repository = createCustomizationsRepository();

      const id = create(repository);

      expect(id).toMatch(/^custom-[a-z0-9-]+$/);
      expect(repository.get().customThemes).toEqual([{ id, basedOn: 'spring', createdAt: expect.any(Number) }]);
      expect(resolved(repository, id)).toMatchObject({
        id, kind: 'custom', name: 'Unicorn', icon: '🦄', basedOn: 'spring',
        colors: themes.spring.colors, emojis: themes.spring.emojis, isCustomized: false,
        // No animated scene for the themes of the player: a colour.
        background: { kind: 'custom', color: defaultBackgroundColor(themes.spring.colors) },
      });
    });

    it('should copy the changes of the theme it starts from, which keeps its own', () => {
      const repository = createCustomizationsRepository();
      repository.setColor('winter', 'primary', '#123456');
      repository.setBackground('winter', 'plain');
      repository.setBoardSize('winter', 'easy', { columns: 6, rows: 4 });

      const id = create(repository, { from: 'winter' });
      repository.setColor('winter', 'primary', '#654321'); // later changes of the source do not affect the copy

      expect(resolved(repository, id)).toMatchObject({
        basedOn: 'winter', background: { kind: 'custom' }, colors: { ...themes.winter.colors, primary: '#123456' },
        boardSizes: { easy: { columns: 6, rows: 4 }, medium: { columns: 6, rows: 4 }, difficult: { columns: 6, rows: 5 } },
      });
    });

    it('should create a theme from a theme of the player (same base)', () => {
      const repository = createCustomizationsRepository();
      const first = create(repository, { from: 'halloween' });
      repository.setEmojis(first, animals);

      const second = create(repository, { name: 'Copy', icon: '🐙', from: first });

      expect(resolved(repository, second)).toMatchObject({ basedOn: 'halloween', emojis: animals, name: 'Copy' });
      expect(repository.get().customThemes.map((t) => t.id)).toEqual([first, second]);
    });

    it('should take the icon off the cards when it is one of the emojis', () => {
      const repository = createCustomizationsRepository();

      const id = create(repository, { icon: themes.spring.emojis[0] });

      expect(resolved(repository, id)?.emojis).toEqual(themes.spring.emojis.slice(1));
    });

    it.each([
      ['an empty name', { name: '  ' }, 'Give the theme a name.'],
      ['the name of another theme', { name: 'spring' }, 'There is already a theme called "spring".'],
      ['an icon that is not one emoji', { icon: '🦄🐙' }, 'The icon must be one emoji.'],
      ['text as icon', { icon: 'U' }, 'The icon must be one emoji.'],
      ['an unknown theme to start from', { from: 'custom-nope' as CustomThemeId }, 'Unknown theme to start from.'],
    ])('should refuse %s', (_, input, error) => {
      const repository = createCustomizationsRepository();

      expect(repository.createTheme({ name: 'Unicorn', icon: '🦄', from: 'spring', ...input })).toEqual({ ok: false, error });
      expect(repository.get()).toEqual(empty);
    });

    it('should refuse an icon whose removal would leave too few emojis', () => {
      const repository = createCustomizationsRepository();
      const source = create(repository, { name: 'Small' });
      repository.setEmojis(source, themes.spring.emojis.slice(0, 15)); // exactly the 15 pairs of the difficult board

      const result = repository.createTheme({ name: 'Other', icon: themes.spring.emojis[0], from: source });

      expect(result).toEqual({ ok: false, error: expect.stringContaining('choose another icon') });
    });
  });

  it('should delete a theme of the player only', () => {
    const repository = createCustomizationsRepository();
    const id = create(repository);
    repository.setColor(id, 'primary', '#000000');

    expect(repository.deleteTheme('spring')).toBe(false);
    expect(repository.deleteTheme(id)).toBe(true);
    expect(repository.get()).toEqual(empty);
    expect(resolved(repository, id)).toBeNull();
  });

  describe('name and icon', () => {
    it('should rename a theme of the player, with a unique name', () => {
      const repository = createCustomizationsRepository();
      const id = create(repository);
      create(repository, { name: 'Other', icon: '🐙' });

      expect(repository.setName(id, '  Unicorn dreams ')).toEqual({ ok: true });
      expect(resolved(repository, id)?.name).toBe('Unicorn dreams');
      expect(repository.setName(id, 'OTHER')).toEqual({ ok: false, error: 'There is already a theme called "OTHER".' });
      expect(repository.setName(id, 'x'.repeat(25))).toEqual({ ok: false, error: 'The name is too long (24 characters at most).' });
      expect(repository.setName(id, 'unicorn DREAMS')).toEqual({ ok: true }); // its own name, in other letters
    });

    it('should change the icon of a theme of the player, taking it off the cards', () => {
      const repository = createCustomizationsRepository();
      const id = create(repository);

      expect(repository.setIcon(id, themes.spring.emojis[3])).toEqual({ ok: true });

      expect(resolved(repository, id)?.icon).toBe(themes.spring.emojis[3]);
      expect(resolved(repository, id)?.emojis).not.toContain(themes.spring.emojis[3]);
      expect(resolved(repository, id)?.emojis).toHaveLength(23);
    });

    it('should keep the name and icon of the built-in themes', () => {
      const repository = createCustomizationsRepository();

      expect(repository.setName('spring', 'Printemps').ok).toBe(false);
      expect(repository.setIcon('spring', '🌷').ok).toBe(false);
      expect(repository.get()).toEqual(empty);
    });
  });

  describe('background', () => {
    it('should store the scene chosen for a theme, and forget it when back to its own', () => {
      const repository = createCustomizationsRepository();

      expect(repository.setBackground('autumn', 'winter')).toBe(true);
      expect(resolved(repository, 'autumn')?.background).toEqual({ kind: 'scene', scene: 'winter' });
      expect(resolved(repository, 'winter')?.background).toEqual({ kind: 'scene', scene: 'winter' });
      repository.setBackground('autumn', 'plain');
      expect(resolved(repository, 'autumn')?.background).toEqual({ kind: 'plain' });

      repository.setBackground('autumn', 'autumn');
      expect(repository.get()).toEqual(empty);
    });

    it('should ignore an unknown scene and keep the current one', () => {
      const repository = createCustomizationsRepository();
      repository.setBackground('autumn', 'plain');

      expect(repository.setBackground('autumn', 'carnival' as 'plain')).toBe(false);
      expect(resolved(repository, 'autumn')?.background).toEqual({ kind: 'plain' });
    });
  });

  describe('themes made from zero', () => {
    it('should start with the original colours, the starter emojis and a colour background', () => {
      const repository = createCustomizationsRepository();

      const id = create(repository, { from: 'blank' });

      expect(repository.get().customThemes[0].basedOn).toBe('blank');
      expect(resolved(repository, id)).toMatchObject({
        kind: 'custom', name: 'Unicorn', icon: '🦄', colors: blankTheme.colors, emojis: blankTheme.emojis,
        background: { kind: 'custom', color: defaultBackgroundColor(blankTheme.colors) }, isCustomized: false,
      });
    });

    it('should take the icon off the starter emojis', () => {
      const repository = createCustomizationsRepository();

      const id = create(repository, { from: 'blank', icon: blankTheme.emojis[0] });

      expect(resolved(repository, id)?.emojis).toEqual(blankTheme.emojis.slice(1));
    });

    it('should reset to the starting point of the themes made from zero', () => {
      const repository = createCustomizationsRepository();
      const id = create(repository, { from: 'blank' });
      repository.setColor(id, 'primary', '#000000');

      repository.resetTheme(id);

      expect(resolved(repository, id)?.colors).toEqual(blankTheme.colors);
    });
  });

  describe('background of the themes of the player', () => {
    const png = (overrides: Partial<PreparedImage> = {}): PreparedImage => ({
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=', name: 'meadow.png', mimeType: 'image/png', width: 1600, height: 900, size: 10_000, ...overrides,
    });
    const gif = (): PreparedImage => png({ dataUrl: 'data:image/gif;base64,R0lGOD', stillDataUrl: 'data:image/png;base64,STILL', name: 'dots.gif', mimeType: 'image/gif' });
    const imageIds = (db: ReturnType<typeof createDatabase>) => db.getRowIds('images');

    it('should not offer the animated scenes to the themes of the player, nor colours and images to the built-in ones', () => {
      const repository = createCustomizationsRepository();
      const id = create(repository);

      expect(repository.setBackground(id, 'winter')).toBe(false);
      expect(repository.setBackgroundColor('spring', '#123456')).toBe(false);
      expect(repository.setBackgroundImage('spring', png()).ok).toBe(false);
    });

    it('should store the colour, and forget it when back to the default one', () => {
      const repository = createCustomizationsRepository();
      const id = create(repository);

      expect(repository.setBackgroundColor(id, '#fff3e0')).toBe(true);
      // (Read back from the database: a regression test, the background cells were once not read.)
      expect(repository.get().settings[id]).toMatchObject({ backgroundColor: '#FFF3E0' });
      expect(resolved(repository, id)?.background).toEqual({ kind: 'custom', color: '#FFF3E0' });
      expect(repository.setBackgroundColor(id, 'pink')).toBe(false);

      repository.setBackgroundColor(id, defaultBackgroundColor(themes.spring.colors));
      expect(repository.get().settings[id]).not.toHaveProperty('backgroundColor');
    });

    it('should follow the quinary colour by default', () => {
      const repository = createCustomizationsRepository();
      const id = create(repository);

      repository.setColor(id, 'quinary', '#000000');

      expect(resolved(repository, id)?.background).toEqual({ kind: 'custom', color: defaultBackgroundColor({ ...themes.spring.colors, quinary: '#000000' }) });
    });

    it('should store an image, and how it covers the screen', () => {
      const db = createDatabase();
      const repository = createCustomizationsRepository(db);
      const id = create(repository);

      expect(repository.setBackgroundImage(id, gif())).toEqual({ ok: true });
      const background = resolved(repository, id)?.background;
      expect(background).toEqual({ kind: 'custom', color: expect.any(String), image: { id: imageIds(db)[0], fit: 'cover' } });
      const imageId = imageIds(db)[0];
      expect(repository.getImage(imageId)).toEqual({ id: imageId, ...gif() });

      expect(repository.setBackgroundFit(id, 'tile')).toBe(true);
      expect(resolved(repository, id)?.background).toMatchObject({ image: { fit: 'tile' } });
      expect(repository.setBackgroundFit(id, 'stretch' as 'tile')).toBe(false);
    });

    it.each([
      ['an unsupported type', { mimeType: 'image/svg+xml', dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=' }],
      ['a data URL of another type', { dataUrl: 'data:text/html;base64,PGh0bWw+' }],
      ['a too big file', { size: 9 * 1024 * 1024 }],
      ['an image without size', { width: 0 }],
    ])('should refuse %s', (_, overrides) => {
      const db = createDatabase();
      const repository = createCustomizationsRepository(db);
      const id = create(repository);

      expect(repository.setBackgroundImage(id, png(overrides))).toEqual({ ok: false, error: 'This image cannot be used.' });
      expect(imageIds(db)).toEqual([]);
    });

    it('should delete the images no theme uses any more, and keep those shared by copies', () => {
      const db = createDatabase();
      const repository = createCustomizationsRepository(db);
      const first = create(repository);
      repository.setBackgroundImage(first, png());
      const [firstImage] = imageIds(db);

      // Replaced: the previous image goes.
      repository.setBackgroundImage(first, gif());
      expect(imageIds(db)).toHaveLength(1);
      expect(imageIds(db)).not.toContain(firstImage);

      // A copy shares the image: deleting the original keeps it.
      const copy = create(repository, { name: 'Copy', icon: '🐙', from: first });
      expect(resolved(repository, copy)?.background).toEqual(resolved(repository, first)?.background);
      repository.deleteTheme(first);
      expect(imageIds(db)).toHaveLength(1);

      // Removed from its last theme: it goes.
      repository.removeBackgroundImage(copy);
      expect(imageIds(db)).toEqual([]);
      expect(resolved(repository, copy)?.background).toEqual({ kind: 'custom', color: expect.any(String) });
    });

    it('should delete the image when the theme is reset, and every image on reset all', () => {
      const db = createDatabase();
      const repository = createCustomizationsRepository(db);
      const id = create(repository);
      repository.setBackgroundImage(id, png());

      repository.resetTheme(id);
      expect(imageIds(db)).toEqual([]);

      repository.setBackgroundImage(id, png());
      repository.resetAll();
      expect(imageIds(db)).toEqual([]);
    });

    it('should return the same image until the images change, and notify their subscribers', () => {
      const db = createDatabase();
      const repository = createCustomizationsRepository(db);
      const id = create(repository);
      repository.setBackgroundImage(id, png());
      const imageId = imageIds(db)[0];
      const listener = vi.fn();
      repository.subscribeImages(listener);

      expect(repository.getImage(imageId)).toBe(repository.getImage(imageId));
      expect(repository.getImage('image-nope')).toBeNull();

      repository.removeBackgroundImage(id);
      expect(listener).toHaveBeenCalled();
      expect(repository.getImage(imageId)).toBeNull();
    });
  });

  describe('colours', () => {
    it('should store the changed colours of a theme, in upper case, and forget the default ones', () => {
      const repository = createCustomizationsRepository();

      expect(repository.setColor('autumn', 'primary', '#1e88e5')).toBe(true);
      repository.setColor('autumn', 'stamp', '#000000');
      expect(repository.get().settings).toEqual({ autumn: { colors: { primary: '#1E88E5', stamp: '#000000' } } });
      expect(resolved(repository, 'autumn')?.isCustomized).toBe(true);

      repository.setColor('autumn', 'primary', themes.autumn.colors.primary.toLowerCase());
      repository.setColor('autumn', 'stamp', themes.autumn.colors.stamp);
      expect(repository.get()).toEqual(empty);
    });

    it.each(['red', '#12345', '#1234567', '#GGGGGG', ''])('should ignore the invalid colour "%s"', (value) => {
      const repository = createCustomizationsRepository();

      expect(repository.setColor('autumn', 'primary', value)).toBe(false);
      expect(repository.get()).toEqual(empty);
    });

    it('should reset one colour, or all the colours of a theme', () => {
      const repository = createCustomizationsRepository();
      repository.setColor('autumn', 'primary', '#111111');
      repository.setColor('autumn', 'secondary', '#222222');
      repository.setColor('winter', 'primary', '#333333');

      repository.resetColors('autumn', 'primary');
      expect(resolved(repository, 'autumn')?.colors).toEqual({ ...themes.autumn.colors, secondary: '#222222' });

      repository.resetColors('autumn');
      expect(repository.get().settings).toEqual({ winter: { colors: { primary: '#333333' } } });
    });
  });

  describe('emojis', () => {
    it('should store the emojis of a theme, and forget them when they are the default ones', () => {
      const repository = createCustomizationsRepository();

      expect(repository.setEmojis('spring', animals)).toEqual({ ok: true });
      expect(resolved(repository, 'spring')?.emojis).toEqual(animals);

      repository.setEmojis('spring', [...themes.spring.emojis]);
      expect(repository.get()).toEqual(empty);
    });

    it.each([
      ['duplicates', [...animals.slice(0, 15), '🐱'], 'Each emoji can only be used once.'],
      ['the card back icon', [...animals.slice(0, 15), themes.spring.icon], `${themes.spring.icon} is the card back icon: it cannot be on the cards.`],
      ['fewer emojis than the pairs of the biggest board', animals.slice(0, 14), 'At least 15 emojis are needed: the biggest board has 15 pairs.'],
    ])('should refuse %s', (_, emojis, error) => {
      const repository = createCustomizationsRepository();

      expect(repository.setEmojis('spring', emojis)).toEqual({ ok: false, error });
      expect(repository.get()).toEqual(empty);
    });

    it('should allow fewer emojis with smaller boards', () => {
      const repository = createCustomizationsRepository();
      ['easy', 'medium', 'difficult'].forEach((level) => repository.setBoardSize('spring', level, { columns: 2, rows: 2 }));

      expect(repository.setEmojis('spring', ['🐱', '🐶'])).toEqual({ ok: true });
    });

    it('should reset the emojis, unless the boards need more', () => {
      const repository = createCustomizationsRepository();
      // (Only animals the theme does not have: duplicates would be refused.)
      repository.setEmojis('spring', [...themes.spring.emojis, ...animals.filter((a) => !themes.spring.emojis.includes(a))]);
      repository.setBoardSize('spring', 'difficult', { columns: 8, rows: 7 }); // 28 pairs > 24 default emojis

      expect(repository.resetEmojis('spring')).toEqual({ ok: false, error: expect.stringContaining('too few for the biggest board (28 pairs)') });

      repository.resetBoardSize('spring');
      expect(repository.resetEmojis('spring')).toEqual({ ok: true });
      expect(repository.get()).toEqual(empty);
    });
  });

  describe('board sizes', () => {
    it('should store the size of a level, and forget it when back to the default size', () => {
      const repository = createCustomizationsRepository();

      expect(repository.setBoardSize('spring', 'easy', { columns: 6, rows: 6 })).toEqual({ ok: true });
      expect(repository.get().settings).toEqual({ spring: { boardSizes: { easy: { columns: 6, rows: 6 } } } });

      repository.setBoardSize('spring', 'easy', { columns: 4, rows: 4 });
      expect(repository.get()).toEqual(empty);
    });

    it.each([
      ['an odd number of cards', { columns: 5, rows: 5 }, 'the number of cards must be even'],
      ['too few columns', { columns: 1, rows: 4 }, 'Columns and rows go from 2 to 12.'],
      ['too many rows', { columns: 4, rows: 13 }, 'Columns and rows go from 2 to 12.'],
      ['more pairs than emojis', { columns: 8, rows: 7 }, '28 pairs needed, but the theme only has 24 emojis.'],
    ])('should refuse %s', (_, size, error) => {
      const repository = createCustomizationsRepository();

      expect(repository.setBoardSize('spring', 'easy', size)).toEqual({ ok: false, error: expect.stringContaining(error) });
      expect(repository.get()).toEqual(empty);
    });

    it('should refuse an unknown level', () => {
      expect(createCustomizationsRepository().setBoardSize('spring', 'insane', { columns: 4, rows: 4 }).ok).toBe(false);
    });

    it('should not reset to a board bigger than the emojis allow', () => {
      const repository = createCustomizationsRepository();
      ['easy', 'medium', 'difficult'].forEach((level) => repository.setBoardSize('spring', level, { columns: 2, rows: 2 }));
      repository.setEmojis('spring', ['🐱', '🐶']);

      expect(repository.resetBoardSize('spring', 'easy')).toEqual({ ok: false, error: expect.stringContaining('8 pairs needed') });
      expect(resolved(repository, 'spring')?.boardSizes.easy).toEqual({ columns: 2, rows: 2 });
    });
  });

  describe('resetting a theme', () => {
    it('should bring a built-in theme back to its original settings', () => {
      const repository = createCustomizationsRepository();
      repository.setColor('spring', 'primary', '#000000');
      repository.setBackground('spring', 'plain');

      expect(repository.resetTheme('spring')).toEqual({ ok: true });
      expect(repository.get()).toEqual(empty);
    });

    it('should bring a theme of the player back to its base, keeping its name and icon (off the cards)', () => {
      const repository = createCustomizationsRepository();
      const id = create(repository, { icon: themes.spring.emojis[0] });
      repository.setColor(id, 'primary', '#000000');
      repository.setEmojis(id, animals);

      expect(repository.resetTheme(id)).toEqual({ ok: true });

      expect(resolved(repository, id)).toMatchObject({
        name: 'Unicorn', icon: themes.spring.emojis[0], colors: themes.spring.colors, emojis: themes.spring.emojis.slice(1),
      });
    });
  });

  it('should reset everything but keep the game history', () => {
    const db = createDatabase();
    const repository = createCustomizationsRepository(db);
    const history = createGameHistory(db);
    history.record({ finishedAt: 1, level: 'easy', themeId: 'spring', outcome: 'won', moves: 8, durationMs: 9_000, pairsFound: 8, totalPairs: 8 });
    create(repository);
    repository.setColor('spring', 'primary', '#000000');

    repository.resetAll();

    expect(repository.get()).toEqual(empty);
    expect(history.list()).toHaveLength(1);
  });

  it('should return the same snapshot until something changes', () => {
    const repository = createCustomizationsRepository();
    const first = repository.get();
    expect(repository.get()).toBe(first);

    repository.setBackground('spring', 'plain');

    expect(repository.get()).not.toBe(first);
  });

  it('should notify subscribers of the changes of the themes only (not of recorded games)', () => {
    const db = createDatabase();
    const repository = createCustomizationsRepository(db);
    const history = createGameHistory(db);
    const listener = vi.fn();
    const unsubscribe = repository.subscribe(listener);

    history.record({ finishedAt: 1, level: 'easy', themeId: 'spring', outcome: 'won', moves: 8, durationMs: 9_000, pairsFound: 8, totalPairs: 8 });
    expect(listener).not.toHaveBeenCalled();

    repository.setColor('spring', 'primary', '#000000');
    create(repository); // one transaction: one notification
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    repository.setBackground('spring', 'plain');
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

// Configuration
import { backgroundImageConfiguration, blankTheme, colorRoles, imageFits } from '../configuration/customization.configuration';
import { isBuiltInThemeId } from '../configuration/themes.configuration';
// Database
import { Database, createDatabase, database } from './database';
// Models
import {
  BackgroundScene, BoardSize, ColorRole, CustomThemeInfo, Customizations, ImageFit, PreparedImage, ResolvedTheme, StoredImage,
  ThemeSettings,
} from '../models/customization.model';
import { CustomThemeId, ThemeColors, ThemeId } from '../models/theme.model';
// Utils
import {
  baseThemeOf, boardSizeError, defaultBackgroundColor, defaultBoardSize, emojisError, iconError, isCustomThemeId, isHexColor,
  isThemeId, resolveTheme, resolveThemes, sameEmoji, sameSize, themeNameError,
} from '../utils/customization.utils';

/** Result of a change: refused changes come with the reason, to show to the player. */
export type ChangeResult = { ok: true } | { ok: false; error: string };

/**
 * Reads and writes the themes created by the player and the changes made to any theme
 * (tables `customThemes` and `themeSettings`).
 *
 * Only changes are stored: setting a default value removes the change, so "reset" and "changed" stay accurate.
 * Every change is checked, so a theme can always be played: no duplicate emoji, the card back icon never on the cards,
 * at least as many emojis as the biggest board has pairs, boards with an even number of cards...
 */
export interface CustomizationsRepository {
  /** Everything created or changed. The same object is returned until something changes (React external store snapshot). */
  get: () => Customizations;
  subscribe: (listener: () => void) => () => void;
  /**
   * Creates a theme, from zero (`blank`: original colours, starter emojis) or from another theme (built-in or custom):
   * it then starts with a copy of its colours, emojis and boards, and of its background if it is a theme of the player
   * (themes of the player have no animated scene: a copy of a built-in theme gets a colour).
   */
  createTheme: (input: { name: string; icon: string; from: ThemeId | 'blank' }) => { ok: true; id: CustomThemeId } | { ok: false; error: string };
  /** Deletes a theme created by the player (the games played with it stay in the statistics). */
  deleteTheme: (id: ThemeId) => boolean;
  /** Name and icon: themes created by the player only. */
  setName: (id: ThemeId, name: string) => ChangeResult;
  /** If the new icon is one of the card emojis, it is taken off the cards. */
  setIcon: (id: ThemeId, icon: string) => ChangeResult;
  /** Scene of a built-in theme (any built-in scene, or the plain gradient). */
  setBackground: (id: ThemeId, scene: BackgroundScene) => boolean;
  /** Background colour of a theme of the player. */
  setBackgroundColor: (id: ThemeId, hex: string) => boolean;
  /** Background image of a theme of the player (replaces the previous one). */
  setBackgroundImage: (id: ThemeId, image: PreparedImage) => ChangeResult;
  setBackgroundFit: (id: ThemeId, fit: ImageFit) => boolean;
  removeBackgroundImage: (id: ThemeId) => void;
  /** An image of the `images` table. The same object is returned until the table changes. */
  getImage: (imageId: string) => StoredImage | null;
  /** Calls `listener` after each change of the `images` table. */
  subscribeImages: (listener: () => void) => () => void;
  setColor: (id: ThemeId, role: ColorRole, hex: string) => boolean;
  resetColors: (id: ThemeId, role?: ColorRole) => void;
  setEmojis: (id: ThemeId, emojis: string[]) => ChangeResult;
  resetEmojis: (id: ThemeId) => ChangeResult;
  setBoardSize: (id: ThemeId, level: string, size: BoardSize) => ChangeResult;
  /** One level, or all of them. */
  resetBoardSize: (id: ThemeId, level?: string) => ChangeResult;
  /** Undoes every change of a theme (a custom theme keeps its name and icon). */
  resetTheme: (id: ThemeId) => ChangeResult;
  /** Deletes the player's themes and every change (the game history is kept). */
  resetAll: () => void;
}

const TABLES = ['customThemes', 'themeSettings'] as const;
const COLOR_ROLES = colorRoles.map(({ role }) => role);
const IMAGE_FITS: readonly string[] = imageFits.map(({ value }) => value);

const ok = (): ChangeResult => ({ ok: true });
const fail = (error: string) => ({ ok: false as const, error });
const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((item, i) => item === b[i]);

export const createCustomizationsRepository = (db: Database = createDatabase()): CustomizationsRepository => {
  let snapshot: Customizations | null = null;
  const invalidate = () => {
    snapshot = null;
  };
  // Once per transaction (creating a theme changes two tables), and only for these tables:
  // recording a game must not re-render everything that follows the theme.
  const listen = (listener: () => void) => db.addDidFinishTransactionListener((store) => {
    const [changedTables] = store.getTransactionChanges();
    if (TABLES.some((table) => table in changedTables)) listener();
  });
  listen(invalidate);

  let sequence = 0;
  const newId = (): CustomThemeId => `custom-${Date.now().toString(36)}-${(sequence++).toString(36)}`;
  const newImageId = () => `image-${Date.now().toString(36)}-${(sequence++).toString(36)}`;

  // Images are read one by one when displayed: each one is kept until the table changes.
  const imageCache = new Map<string, StoredImage>();
  db.addTableListener('images', () => imageCache.clear());

  /** Deletes the images no theme uses any more (several themes can share one: copies). */
  const deleteUnusedImages = () => {
    const used = new Set(Object.values(db.getTable('themeSettings')).map((row) => row.backgroundImage));
    db.getRowIds('images').forEach((imageId) => {
      if (!used.has(imageId)) db.delRow('images', imageId);
    });
  };

  const read = (): Customizations => {
    const customThemes: CustomThemeInfo[] = Object.entries(db.getTable('customThemes'))
      .filter(([id]) => isCustomThemeId(id))
      .map(([id, row]) => ({ id: id as CustomThemeId, basedOn: row.basedOn, createdAt: row.createdAt }))
      .sort((a, b) => a.createdAt - b.createdAt);

    const settings: Customizations['settings'] = {};
    Object.entries(db.getTable('themeSettings')).forEach(([id, row]) => {
      if (!isThemeId(id)) return;
      const colors = Object.fromEntries(COLOR_ROLES.filter((role) => row[role] !== undefined).map((role) => [role, row[role]]));
      const themeSettings: ThemeSettings = {
        name: row.name,
        icon: row.icon,
        background: row.background,
        backgroundColor: row.backgroundColor,
        backgroundImage: row.backgroundImage,
        backgroundFit: row.backgroundFit,
        emojis: row.emojis as string[] | undefined,
        boardSizes: row.boardSizes as ThemeSettings['boardSizes'],
        colors: Object.keys(colors).length > 0 ? colors as Partial<ThemeColors> : undefined,
      };
      settings[id] = Object.fromEntries(Object.entries(themeSettings).filter(([, value]) => value !== undefined));
    });
    return { customThemes, settings };
  };

  const get = () => {
    snapshot ??= read();
    return snapshot;
  };
  const resolve = (id: ThemeId): ResolvedTheme | null => (isThemeId(id) ? resolveTheme(id, get()) : null);
  /**
   * Same, read from the tables. To use inside a transaction: listeners (and so the snapshot invalidation)
   * only run once the transaction is over, so the snapshot would not show the changes made so far.
   */
  const resolveNow = (id: ThemeId): ResolvedTheme => resolveTheme(id, read()) as ResolvedTheme;
  const defaultsOf = (theme: ResolvedTheme) => baseThemeOf(theme.basedOn);
  /** Default emojis of a theme: those of its built-in theme, but its own icon. */
  const defaultEmojis = (theme: ResolvedTheme) => defaultsOf(theme).emojis.filter((emoji) => !sameEmoji(emoji, theme.icon));

  /** Stores the emojis of a theme (nothing when they are the default ones). Must be called inside a transaction if needed. */
  const writeEmojis = (theme: ResolvedTheme, emojis: string[]) => {
    if (sameList(emojis, defaultsOf(theme).emojis)) db.delCell('themeSettings', theme.id, 'emojis');
    else db.setCell('themeSettings', theme.id, 'emojis', [...emojis]);
  };

  const writeBoardSizes = (theme: ResolvedTheme, sizes: Record<string, BoardSize>) => {
    const changed = Object.fromEntries(Object.entries(sizes).filter(([level, size]) => {
      const byDefault = defaultBoardSize(level);
      return byDefault && !sameSize(size, byDefault);
    }));
    if (Object.keys(changed).length === 0) db.delCell('themeSettings', theme.id, 'boardSizes');
    else db.setCell('themeSettings', theme.id, 'boardSizes', changed);
  };

  return {
    get,
    subscribe: (listener) => {
      const id = listen(() => {
        invalidate();
        listener();
      });
      return () => {
        db.delListener(id);
      };
    },

    createTheme: ({ name, icon, from }) => {
      const source = from === 'blank' ? null : resolve(from);
      if (from !== 'blank' && !source) return fail('Unknown theme to start from.');
      const nameProblem = themeNameError(name, resolveThemes(get()).map((t) => t.name));
      if (nameProblem) return fail(nameProblem);
      const iconProblem = iconError(icon);
      if (iconProblem) return fail(iconProblem);

      const newIcon = icon.trim();
      const emojis = (source ?? blankTheme).emojis.filter((emoji) => !sameEmoji(emoji, newIcon));
      if (source && emojisError(emojis, { icon: newIcon, boardSizes: source.boardSizes })) {
        return fail(`${newIcon} is one of the card emojis of ${source.name}, and too few would be left without it: choose another icon.`);
      }

      const id = newId();
      db.transaction(() => {
        db.setRow('customThemes', id, { basedOn: source ? source.basedOn : 'blank', createdAt: Date.now() });
        db.setRow('themeSettings', id, { name: name.trim(), icon: newIcon });
        const created = resolveNow(id);
        writeEmojis(created, emojis);
        if (!source) return;
        // A copy of the source: its changes become the new theme's (later changes of the source do not affect it).
        COLOR_ROLES.forEach((role) => {
          if (source.colors[role] !== defaultsOf(created).colors[role]) db.setCell('themeSettings', id, role, source.colors[role]);
        });
        writeBoardSizes(created, source.boardSizes);
        // Animated scenes are not copied (the new theme gets its default colour); a colour and an image are.
        if (source.background.kind === 'custom') {
          const { color, image } = source.background;
          if (color !== defaultBackgroundColor(resolveNow(id).colors)) {
            db.setCell('themeSettings', id, 'backgroundColor', color);
          }
          if (image) {
            db.setCell('themeSettings', id, 'backgroundImage', image.id);
            db.setCell('themeSettings', id, 'backgroundFit', image.fit);
          }
        }
      });
      return { ok: true, id };
    },

    deleteTheme: (id) => {
      if (!isCustomThemeId(id) || !db.hasRow('customThemes', id)) return false;
      db.transaction(() => {
        db.delRow('customThemes', id);
        db.delRow('themeSettings', id);
        deleteUnusedImages();
      });
      return true;
    },

    setName: (id, name) => {
      const theme = resolve(id);
      if (!theme || theme.kind !== 'custom') return fail('Only your themes can be renamed.');
      const others = resolveThemes(get()).filter((t) => t.id !== id).map((t) => t.name);
      const problem = themeNameError(name, others);
      if (problem) return fail(problem);
      db.setCell('themeSettings', id, 'name', name.trim());
      return ok();
    },

    setIcon: (id, icon) => {
      const theme = resolve(id);
      if (!theme || theme.kind !== 'custom') return fail('Only your themes can change their icon.');
      const problem = iconError(icon);
      if (problem) return fail(problem);

      const newIcon = icon.trim();
      const emojis = theme.emojis.filter((emoji) => !sameEmoji(emoji, newIcon));
      if (emojisError(emojis, { icon: newIcon, boardSizes: theme.boardSizes })) {
        return fail(`${newIcon} is one of the card emojis, and too few would be left without it: add emojis or choose another icon.`);
      }
      db.transaction(() => {
        db.setCell('themeSettings', id, 'icon', newIcon);
        if (emojis.length !== theme.emojis.length) writeEmojis({ ...theme, icon: newIcon }, emojis);
      });
      return ok();
    },

    setBackground: (id, scene) => {
      const theme = resolve(id);
      if (!theme || theme.kind === 'custom' || (scene !== 'plain' && !isBuiltInThemeId(scene))) return false;
      if (scene === theme.basedOn) db.delCell('themeSettings', id, 'background');
      else db.setCell('themeSettings', id, 'background', scene);
      return true;
    },

    setBackgroundColor: (id, hex) => {
      const theme = resolve(id);
      if (!theme || theme.kind !== 'custom' || !isHexColor(hex)) return false;
      if (hex.toUpperCase() === defaultBackgroundColor(theme.colors)) db.delCell('themeSettings', id, 'backgroundColor');
      else db.setCell('themeSettings', id, 'backgroundColor', hex.toUpperCase());
      return true;
    },

    setBackgroundImage: (id, image) => {
      const theme = resolve(id);
      if (!theme || theme.kind !== 'custom') return fail('Only your themes can have a background image.');
      const { types, maxBytes } = backgroundImageConfiguration;
      const valid = types.includes(image.mimeType) && image.dataUrl.startsWith(`data:${image.mimeType}`)
        && image.size > 0 && image.size <= maxBytes && image.width > 0 && image.height > 0
        && (image.stillDataUrl === undefined || image.stillDataUrl.startsWith('data:image/'));
      if (!valid) return fail('This image cannot be used.');

      const imageId = newImageId();
      db.transaction(() => {
        db.setRow('images', imageId, { ...image, ...(image.stillDataUrl === undefined ? {} : { stillDataUrl: image.stillDataUrl }) });
        db.setCell('themeSettings', id, 'backgroundImage', imageId);
        deleteUnusedImages();
      });
      return ok();
    },

    setBackgroundFit: (id, fit) => {
      const theme = resolve(id);
      if (theme?.background.kind !== 'custom' || !theme.background.image || !IMAGE_FITS.includes(fit)) return false;
      if (fit === 'cover') db.delCell('themeSettings', id, 'backgroundFit');
      else db.setCell('themeSettings', id, 'backgroundFit', fit);
      return true;
    },

    removeBackgroundImage: (id) => {
      if (!resolve(id)) return;
      db.transaction(() => {
        db.delCell('themeSettings', id, 'backgroundImage');
        db.delCell('themeSettings', id, 'backgroundFit');
        deleteUnusedImages();
      });
    },

    getImage: (imageId) => {
      if (!db.hasRow('images', imageId)) return null;
      let image = imageCache.get(imageId);
      if (!image) {
        image = { id: imageId, ...db.getRow('images', imageId) } as StoredImage;
        imageCache.set(imageId, image);
      }
      return image;
    },

    subscribeImages: (listener) => {
      const listenerId = db.addTableListener('images', () => {
        imageCache.clear();
        listener();
      });
      return () => {
        db.delListener(listenerId);
      };
    },

    setColor: (id, role, hex) => {
      const theme = resolve(id);
      if (!theme || !COLOR_ROLES.includes(role) || !isHexColor(hex)) return false;
      if (hex.toLowerCase() === defaultsOf(theme).colors[role].toLowerCase()) db.delCell('themeSettings', id, role);
      else db.setCell('themeSettings', id, role, hex.toUpperCase());
      return true;
    },

    resetColors: (id, role) => {
      if (!resolve(id)) return;
      db.transaction(() => (role ? [role] : COLOR_ROLES).forEach((r) => db.delCell('themeSettings', id, r)));
    },

    setEmojis: (id, emojis) => {
      const theme = resolve(id);
      if (!theme) return fail('Unknown theme.');
      const problem = emojisError(emojis, theme);
      if (problem) return fail(problem);
      writeEmojis(theme, emojis);
      return ok();
    },

    resetEmojis: (id) => {
      const theme = resolve(id);
      if (!theme) return fail('Unknown theme.');
      const emojis = defaultEmojis(theme);
      if (emojisError(emojis, theme)) {
        return fail(`The ${emojis.length} default emojis are too few for the biggest board (${Math.max(...Object.values(theme.boardSizes).map((s) => s.columns * s.rows / 2))} pairs): make it smaller first.`);
      }
      writeEmojis(theme, emojis);
      return ok();
    },

    setBoardSize: (id, level, size) => {
      const theme = resolve(id);
      if (!theme || !defaultBoardSize(level)) return fail('Unknown theme or level.');
      const problem = boardSizeError(size, theme.emojis.length);
      if (problem) return fail(problem);
      writeBoardSizes(theme, { ...theme.boardSizes, [level]: { columns: size.columns, rows: size.rows } });
      return ok();
    },

    resetBoardSize: (id, level) => {
      const theme = resolve(id);
      if (!theme) return fail('Unknown theme.');
      const levelNames = level ? [level] : Object.keys(theme.boardSizes);
      const sizes = { ...theme.boardSizes };
      for (const name of levelNames) {
        const byDefault = defaultBoardSize(name);
        if (!byDefault) return fail('Unknown level.');
        const problem = boardSizeError(byDefault, theme.emojis.length);
        if (problem) return fail(problem);
        sizes[name] = byDefault;
      }
      writeBoardSizes(theme, sizes);
      return ok();
    },

    resetTheme: (id) => {
      const theme = resolve(id);
      if (!theme) return fail('Unknown theme.');
      db.transaction(() => {
        db.delRow('themeSettings', id);
        if (theme.kind === 'custom') {
          db.setRow('themeSettings', id, { name: theme.name, icon: theme.icon });
          writeEmojis(resolveNow(id), defaultEmojis(theme));
        }
        deleteUnusedImages();
      });
      return ok();
    },

    resetAll: () => {
      db.transaction(() => [...TABLES, 'images' as const].forEach((table) => db.delTable(table)));
    },
  };
};

/** The themes and changes of the application, stored in the application database. */
export const customizations: CustomizationsRepository = createCustomizationsRepository(database);

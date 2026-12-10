import { createStore } from 'tinybase/store/with-schemas';

// Configuration
import { themeOrder } from '../configuration/themes.configuration';
// Models
import { BackgroundScene, BaseThemeId, ImageFit } from '../models/customization.model';
import { GameOutcome } from '../models/gameRecord.model';

/*
 * The application database: a TinyBase store (https://tinybase.org), kept in memory in the browser.
 * It holds the finished games (statistics), the themes created by the player and the changes made to the themes.
 * Nothing is sent to a server or written to the disk: the data lives as long as the page (a reload starts afresh).
 * To keep it between visits, a TinyBase persister (localStorage, IndexedDB...) can be attached to the store.
 */

const GAME_OUTCOMES = ['won', 'lost', 'gave-up'] as const satisfies readonly GameOutcome[];
const BASE_THEME_IDS = ['blank', ...themeOrder] as [BaseThemeId, ...BaseThemeId[]];
const BACKGROUND_SCENES = ['plain', ...themeOrder] as [BackgroundScene, ...BackgroundScene[]];
const IMAGE_FITS = ['cover', 'contain', 'tile'] as const satisfies readonly ImageFit[];
const color = { type: 'string' } as const;

/**
 * Tables and their columns. TinyBase checks every row against it: a row with a missing cell,
 * a wrong type or an unknown value (outcome, scene...) is rejected. The repositories check the rest.
 */
export const tablesSchema = {
  /** One row per finished game (see GameRecord). */
  games: {
    finishedAt: { type: 'number', required: true },
    level: { type: 'string', required: true },
    /** A built-in theme id, or a custom one (`custom-...`), checked by the repository. */
    themeId: { type: 'string', required: true },
    outcome: { enum: GAME_OUTCOMES, required: true },
    moves: { type: 'number', required: true },
    durationMs: { type: 'number', required: true },
    pairsFound: { type: 'number', required: true },
    totalPairs: { type: 'number', required: true },
  },
  /** Themes created by the player. Row id = theme id (`custom-...`). `basedOn`: built-in theme, or `blank` (from zero). */
  customThemes: {
    basedOn: { enum: BASE_THEME_IDS, required: true },
    createdAt: { type: 'number', required: true },
  },
  /**
   * What the player changed in a theme (built-in or custom). Row id = theme id. Only the changes are stored:
   * a missing cell means "as the built-in theme the theme is based on".
   */
  themeSettings: {
    name: { type: 'string' },
    icon: { type: 'string' },
    /** Built-in themes: scene (or plain gradient). */
    background: { enum: BACKGROUND_SCENES },
    /** Themes of the player: colour, image (id of a row of `images`) and how it covers the screen. */
    backgroundColor: { type: 'string' },
    backgroundImage: { type: 'string' },
    backgroundFit: { enum: IMAGE_FITS },
    /** Emojis the cards are drawn from. */
    emojis: { type: 'array' },
    /** Board size per level name: `{ easy: { columns, rows } }`. */
    boardSizes: { type: 'object' },
    primary: color,
    secondary: color,
    tertiary: color,
    quaternary: color,
    quinary: color,
    stamp: color,
  },
  /**
   * Images uploaded by the player for the backgrounds (data URLs). Row id = image id. Kept apart from the theme settings:
   * those are read again at each change, images are read only when displayed. Unused images are deleted.
   */
  images: {
    dataUrl: { type: 'string', required: true },
    /** First frame of a GIF, shown when the animations are paused. */
    stillDataUrl: { type: 'string' },
    name: { type: 'string', required: true },
    mimeType: { type: 'string', required: true },
    width: { type: 'number', required: true },
    height: { type: 'number', required: true },
    size: { type: 'number', required: true },
  },
} as const;

/** Creates an empty database (the application uses the `database` singleton; tests and stories can create their own). */
export const createDatabase = () => createStore().setTablesSchema(tablesSchema);

export type Database = ReturnType<typeof createDatabase>;

/** The database of the application. */
export const database: Database = createDatabase();

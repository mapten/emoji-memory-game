import { BuiltInThemeId, CustomThemeId, Theme, ThemeColors, ThemeId } from './theme.model';

/** Colour roles of a theme (primary, secondary...). */
export type ColorRole = keyof ThemeColors;

/** Background a built-in theme can have: the animated scene of a built-in theme, or a plain gradient of its colours. */
export type BackgroundScene = BuiltInThemeId | 'plain';

/** How a background image covers the screen: fill (crop), whole image, or tiles. */
export type ImageFit = 'cover' | 'contain' | 'tile';

/**
 * What is displayed behind the application:
 * - built-in themes: an animated scene, or the plain gradient;
 * - themes of the player: a colour, with an image (PNG, JPEG, WebP or GIF) on top or not. No animated scene.
 */
export type ThemeBackground =
  | { kind: 'scene'; scene: BuiltInThemeId }
  | { kind: 'plain' }
  | { kind: 'custom'; color: string; image?: { id: string; fit: ImageFit } };

/** Built-in theme a theme's defaults come from, or `blank` for a theme made from zero. */
export type BaseThemeId = BuiltInThemeId | 'blank';

/** An image uploaded by the player (table `images`). */
export interface StoredImage {
  id: string;
  /** The image itself, as a data URL. */
  dataUrl: string;
  /** First frame of a GIF (data URL), shown instead when the animations are paused. */
  stillDataUrl?: string;
  name: string;
  mimeType: string;
  width: number;
  height: number;
  /** File size, in bytes. */
  size: number;
}

/** An image ready to be stored (see prepareImage). */
export type PreparedImage = Omit<StoredImage, 'id'>;

/** Size of a board, as displayed in landscape (it is turned in portrait). */
export interface BoardSize {
  columns: number;
  rows: number;
}

/**
 * What the player changed in a theme. Only the changes are stored: a missing entry means
 * "as the built-in theme the theme is based on".
 */
export interface ThemeSettings {
  name?: string;
  icon?: string;
  /** Built-in themes only. */
  background?: BackgroundScene;
  /** Themes of the player only: background colour, image (id in the `images` table) and how it covers the screen. */
  backgroundColor?: string;
  backgroundImage?: string;
  backgroundFit?: ImageFit;
  colors?: Partial<ThemeColors>;
  /** Emojis the cards are drawn from (replaces the theme's emojis). */
  emojis?: string[];
  /** Board size, per level name. */
  boardSizes?: Partial<Record<string, BoardSize>>;
}

/** A theme created by the player. */
export interface CustomThemeInfo {
  id: CustomThemeId;
  /**
   * Where its defaults come from: the built-in theme it was created from (or the one that theme was based on),
   * or `blank` when made from zero.
   */
  basedOn: BaseThemeId;
  createdAt: number;
}

/** Everything the player created or changed (the content of the database, apart from the game history). */
export interface Customizations {
  /** Oldest first. */
  customThemes: CustomThemeInfo[];
  settings: Partial<Record<ThemeId, ThemeSettings>>;
}

/** A theme with the player's changes applied: what the game displays and the configuration edits. */
export interface ResolvedTheme extends Theme {
  /** Where the defaults come from (itself for a built-in theme, `blank` for a theme made from zero). */
  basedOn: BaseThemeId;
  background: ThemeBackground;
  /** Board size of every level. */
  boardSizes: Record<string, BoardSize>;
  /** `true` when something differs from the defaults (name and icon of a custom theme aside). */
  isCustomized: boolean;
}

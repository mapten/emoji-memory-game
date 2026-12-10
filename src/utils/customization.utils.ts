// Configuration
import { blankTheme, boardSizeLimits, THEME_NAME_MAX_LENGTH } from '../configuration/customization.configuration';
import { levels as defaultLevels } from '../configuration/game.configuration';
import { isBuiltInThemeId, themeOrder, themes } from '../configuration/themes.configuration';
// Models
import {
  BaseThemeId, BoardSize, Customizations, ResolvedTheme, ThemeBackground, ThemeSettings,
} from '../models/customization.model';
import { Level } from '../models/level.model';
import { CustomThemeId, Theme, ThemeColors, ThemeId } from '../models/theme.model';

/**
 * What makes two emojis the same, whatever their invisible variation selector (U+FE0F): "☔" and "☔️" look alike,
 * and must count as one emoji (a board with both would show two pairs that cannot be told apart).
 */
export const emojiKey = (emoji: string): string => emoji.replace(/\uFE0F/g, '');

export const sameEmoji = (a: string, b: string): boolean => emojiKey(a) === emojiKey(b);

export const isHexColor = (value: string): boolean => /^#[0-9a-f]{6}$/i.test(value);

export const isCustomThemeId = (value: unknown): value is CustomThemeId =>
  typeof value === 'string' && /^custom-[a-z0-9-]+$/.test(value);

export const isThemeId = (value: unknown): value is ThemeId => isBuiltInThemeId(value) || isCustomThemeId(value);

// In landscape, `verticalCards` is the number of columns and `horizontalCards` the number of rows (see Game).
export const boardSizeOf = (level: Level): BoardSize => ({ columns: level.verticalCards, rows: level.horizontalCards });

export const pairsOf = (size: BoardSize): number => (size.columns * size.rows) / 2;

export const sameSize = (a: BoardSize, b: BoardSize): boolean => a.columns === b.columns && a.rows === b.rows;

/** The default board size of a level. */
export const defaultBoardSize = (level: string): BoardSize | undefined => {
  const found = defaultLevels.find((l) => l.name === level);
  return found && boardSizeOf(found);
};

/** Where the defaults of a theme come from: a built-in theme, or the starting point of the themes made from zero. */
export const baseThemeOf = (id: BaseThemeId): Pick<Theme, 'name' | 'icon' | 'emojis' | 'colors'> =>
  (id === 'blank' ? blankTheme : themes[id]);

/** Mixes two hex colours (`ratio` of the second one), e.g. to lighten a colour with white. */
export const mixHex = (a: string, b: string, ratio: number): string => {
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [ca, cb] = [channels(a), channels(b)];
  return '#' + ca.map((c, i) => Math.round(c + (cb[i] - c) * ratio).toString(16).padStart(2, '0')).join('').toUpperCase();
};

/** Default background colour of the themes of the player: a light tint of their quinary colour. */
export const defaultBackgroundColor = (colors: ThemeColors): string => mixHex(colors.quinary, '#FFFFFF', 0.55);

/**
 * A theme with the player's changes applied. Its defaults come from the built-in theme it is based on
 * (itself for a built-in theme), or from the starting point of the themes made from zero.
 * `null` for an unknown custom theme (e.g. deleted).
 */
export const resolveTheme = (id: ThemeId, customizations: Customizations): ResolvedTheme | null => {
  const custom = isCustomThemeId(id) ? customizations.customThemes.find((t) => t.id === id) : undefined;
  if (!custom && !isBuiltInThemeId(id)) return null;

  const basedOn: BaseThemeId = custom ? custom.basedOn : (id as keyof typeof themes);
  const base = baseThemeOf(basedOn);
  const settings: ThemeSettings = customizations.settings[id] ?? {};
  const { name, icon, ...changes } = settings;
  const colors = { ...base.colors, ...settings.colors };

  // Themes of the player have no animated scene: a colour, with an image or not.
  let background: ThemeBackground;
  if (custom) {
    background = { kind: 'custom', color: settings.backgroundColor ?? defaultBackgroundColor(colors) };
    if (settings.backgroundImage) background.image = { id: settings.backgroundImage, fit: settings.backgroundFit ?? 'cover' };
  } else {
    const scene = settings.background ?? (basedOn as keyof typeof themes);
    background = scene === 'plain' ? { kind: 'plain' } : { kind: 'scene', scene };
  }

  return {
    id,
    kind: custom ? 'custom' : themes[basedOn as keyof typeof themes].kind,
    name: name ?? base.name,
    icon: icon ?? base.icon,
    emojis: settings.emojis ?? base.emojis,
    colors,
    background,
    boardSizes: Object.fromEntries(defaultLevels.map((level) => [level.name, settings.boardSizes?.[level.name] ?? boardSizeOf(level)])),
    basedOn,
    isCustomized: Object.values(changes).some((value) => value !== undefined && (typeof value !== 'object' || Object.keys(value).length > 0)),
  };
};

/** Every theme: the built-in ones (in menu order), then the player's (oldest first). */
export const resolveThemes = (customizations: Customizations): ResolvedTheme[] => [
  ...themeOrder.map((id) => resolveTheme(id, customizations) as ResolvedTheme),
  ...customizations.customThemes.map((t) => resolveTheme(t.id, customizations) as ResolvedTheme),
];

/** The levels with the board sizes of a theme. */
export const customizeLevels = (levels: readonly Level[], boardSizes: Partial<Record<string, BoardSize>>): Level[] =>
  levels.map((level) => {
    const size = boardSizes[level.name];
    return size && !sameSize(size, boardSizeOf(level)) ? { ...level, verticalCards: size.columns, horizontalCards: size.rows } : level;
  });

/** Pairs of the biggest board of a theme: the theme needs at least as many emojis. */
export const maxBoardPairs = (boardSizes: Record<string, BoardSize>): number =>
  Math.max(0, ...Object.values(boardSizes).map(pairsOf));

/** Why a board size cannot be used, or `null` when it can. `emojiCount`: emojis of the theme. */
export const boardSizeError = (size: BoardSize, emojiCount: number): string | null => {
  const { min, max } = boardSizeLimits;
  if ([size.columns, size.rows].some((side) => !Number.isInteger(side) || side < min || side > max)) {
    return `Columns and rows go from ${min} to ${max}.`;
  }
  if ((size.columns * size.rows) % 2 !== 0) {
    return `${size.columns} × ${size.rows} makes ${size.columns * size.rows} cards: the number of cards must be even (they go in pairs).`;
  }
  if (pairsOf(size) > emojiCount) {
    return `${pairsOf(size)} pairs needed, but the theme only has ${emojiCount} emojis. Add emojis first (Emojis tab).`;
  }
  return null;
};

/** Why an emoji list cannot be used by a theme, or `null`. */
export const emojisError = (emojis: readonly string[], theme: Pick<ResolvedTheme, 'icon' | 'boardSizes'>): string | null => {
  if (emojis.some((emoji) => typeof emoji !== 'string' || emoji.length === 0) || new Set(emojis.map(emojiKey)).size !== emojis.length) {
    return 'Each emoji can only be used once.';
  }
  if (emojis.some((emoji) => sameEmoji(emoji, theme.icon))) return `${theme.icon} is the card back icon: it cannot be on the cards.`;
  const needed = maxBoardPairs(theme.boardSizes);
  if (emojis.length < needed) return `At least ${needed} emojis are needed: the biggest board has ${needed} pairs.`;
  return null;
};

/**
 * The emojis of a text (e.g. "🐱 🐶🦊 abc" -> ["🐱", "🐶", "🦊"]), each one once, in order.
 * Emojis made of several characters (flags, skin tones, families) are kept whole.
 */
export const parseEmojis = (text: string): string[] => {
  const segments = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map((s) => s.segment);
  const emojis = segments.filter((segment) => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(segment));
  return emojis.filter((emoji, i) => emojis.findIndex((other) => sameEmoji(other, emoji)) === i);
};

/** Why a theme name cannot be used, or `null`. `otherNames`: names of the other themes. */
export const themeNameError = (name: string, otherNames: readonly string[]): string | null => {
  const trimmed = name.trim();
  if (!trimmed) return 'Give the theme a name.';
  if (trimmed.length > THEME_NAME_MAX_LENGTH) return `The name is too long (${THEME_NAME_MAX_LENGTH} characters at most).`;
  if (otherNames.some((other) => other.trim().toLowerCase() === trimmed.toLowerCase())) return `There is already a theme called "${trimmed}".`;
  return null;
};

/** Why a text cannot be a theme icon (exactly one emoji), or `null`. */
export const iconError = (icon: string): string | null => {
  const trimmed = icon.trim();
  const emojis = parseEmojis(trimmed);
  return emojis.length === 1 && emojis[0] === trimmed ? null : 'The icon must be one emoji.';
};

/** Relative luminance contrast ratio of two hex colours (1 to 21), as in WCAG. */
export const contrastRatio = (hexA: string, hexB: string): number => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(hexA), luminance(hexB)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};

/**
 * Emojis to draw the cards of a board from: the emojis of the theme.
 * The configuration keeps enough emojis for every board; should some be missing anyway,
 * the default emojis of the theme then the other themes' complete the deck, so a game can always be dealt.
 */
export const deckFor = (theme: Pick<Theme, 'emojis' | 'icon'> & { basedOn?: BaseThemeId }, pairs: number): string[] => {
  if (theme.emojis.length >= pairs) return theme.emojis;
  const spare = [...(theme.basedOn ? [baseThemeOf(theme.basedOn)] : []), ...themeOrder.map((id) => themes[id])].flatMap((t) => t.emojis);
  const deck = [...theme.emojis, ...spare].filter((emoji) => !sameEmoji(emoji, theme.icon));
  return deck.filter((emoji, i) => deck.findIndex((other) => sameEmoji(other, emoji)) === i);
};

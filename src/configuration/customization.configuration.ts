// Models
import { ColorRole } from '../models/customization.model';

/** The colours the player can change, in display order, with where they show up. */
export const colorRoles: { role: ColorRole; label: string; description: string }[] = [
  { role: 'primary', label: 'Primary', description: 'Titles, labels, card borders, modal border' },
  { role: 'secondary', label: 'Secondary', description: '"Restart" and "Configuration" buttons' },
  { role: 'tertiary', label: 'Tertiary', description: 'Card backs, "Solution" button, modal close button' },
  { role: 'quaternary', label: 'Quaternary', description: 'Main buttons, level selector, figures' },
  { role: 'quinary', label: 'Quinary', description: 'Plain background (with the tertiary colour)' },
  { role: 'stamp', label: 'Stamp', description: '"Edition" stamp of the home screen (holidays and your themes)' },
];

/** Limits of a board side (columns or rows). */
export const boardSizeLimits = {
  min: 2,
  max: 12,
};

/** Longest theme name. */
export const THEME_NAME_MAX_LENGTH = 24;

/**
 * Starting point of a theme made "from zero": the original palette of the game (see `@theme static` in index.css)
 * and everyday emojis, to be replaced by the player's.
 */
export const blankTheme = {
  name: 'From zero',
  icon: '✨',
  emojis: ['🍎', '🍌', '🍇', '🍓', '🍒', '🍍', '🥝', '🍉', '🐶', '🐱', '🐭', '🐰',
    '🦊', '🐻', '🐼', '🐨', '⚽', '🏀', '🎸', '🎲', '🚗', '🚀', '🎈', '💎'],
  colors: {
    primary: '#9B5DE5',
    secondary: '#F15BB5',
    tertiary: '#FEE440',
    quaternary: '#00BBF9',
    quinary: '#00F5D4',
    stamp: '#FF0000',
  },
};

/** Background images of the player's themes. */
export const backgroundImageConfiguration = {
  /** Accepted file types (animated GIFs included). */
  types: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
  /** Largest file, in bytes. Images are kept in memory, in the database. */
  maxBytes: 8 * 1024 * 1024,
  /** Longest side of the still frame kept for GIFs (shown when animations are paused). */
  stillMaxSide: 1920,
};

/** How a background image covers the screen. */
export const imageFits = [
  { value: 'cover', label: 'Fill', hint: 'Fills the screen, cropping the image if needed' },
  { value: 'contain', label: 'Fit whole', hint: 'Whole image, on the background colour' },
  { value: 'tile', label: 'Repeat', hint: 'Tiles the image at its own size (patterns)' },
] as const;

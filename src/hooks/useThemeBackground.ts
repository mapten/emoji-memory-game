// Models
import { ThemeBackground } from '../models/customization.model';
import { useActiveTheme } from './useActiveTheme';

/** The background of the displayed theme: an animated scene, the plain gradient, or a colour with an image or not. */
export const useThemeBackground = (): ThemeBackground => useActiveTheme().background;

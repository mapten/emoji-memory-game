import { useMemo } from 'react';

import { ResolvedTheme } from '../models/customization.model';
import { useThemeStore } from '../store/theme.store';
import { resolveTheme } from '../utils/customization.utils';
import { useCustomizations } from './useCustomizations';

/**
 * The theme currently displayed: the one picked by the player, or the one matching today's date,
 * with the changes made in the configuration (colours, emojis, background, board sizes).
 * A theme that does not exist any more (a deleted custom theme) falls back to today's theme.
 */
export const useActiveTheme = (): ResolvedTheme => {
  const selection = useThemeStore((state) => state.selection);
  const autoThemeId = useThemeStore((state) => state.autoThemeId);
  const customizations = useCustomizations();

  // Same object as long as nothing changes: effects that depend on the theme do not run again for nothing.
  return useMemo(
    () => (selection !== 'auto' && resolveTheme(selection, customizations)) || (resolveTheme(autoThemeId, customizations) as ResolvedTheme),
    [selection, autoThemeId, customizations],
  );
};

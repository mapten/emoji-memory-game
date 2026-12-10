import { useMemo } from 'react';

// Models
import { ResolvedTheme } from '../models/customization.model';
// Utils
import { resolveThemes } from '../utils/customization.utils';
import { useCustomizations } from './useCustomizations';

/** Every theme, with the player's changes: the built-in ones (menu order), then the player's (oldest first). */
export const useThemes = (): ResolvedTheme[] => {
  const customizations = useCustomizations();
  return useMemo(() => resolveThemes(customizations), [customizations]);
};

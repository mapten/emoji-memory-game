import { useMemo } from 'react';

// Configuration
import { levels } from '../configuration/game.configuration';
// Models
import { Level } from '../models/level.model';
// Utils
import { customizeLevels } from '../utils/customization.utils';
import { useActiveTheme } from './useActiveTheme';

/** The difficulty levels, with the board sizes of the displayed theme (configuration page). */
export const useLevels = (): Level[] => {
  const { boardSizes } = useActiveTheme();
  return useMemo(() => customizeLevels(levels, boardSizes), [boardSizes]);
};

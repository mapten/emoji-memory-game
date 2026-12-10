// Models
import { ThemeId } from '../../../models/theme.model';

/** Addresses of the Themes section of the configuration page. */
export const THEMES_PATH = '/configuration/themes';
export const newThemePath = (from?: ThemeId) => `${THEMES_PATH}/new${from ? `?from=${from}` : ''}`;
export const themeEditorPath = (id: ThemeId, tab = 'general') => `${THEMES_PATH}/${id}/${tab}`;

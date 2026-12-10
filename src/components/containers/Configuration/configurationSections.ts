// Models
import { ConfigurationSection } from '../../../models/configurationSection.model';
// Components
import { Statistics } from '../Statistics/Statistics';
import { Themes } from '../Themes/Themes';

/**
 * Sections of the configuration page, in menu order. The first one opens by default.
 * To add a section, create its component and add an entry here: the menu and the route (/configuration/<id>) follow.
 * A section can have its own pages: everything after /configuration/<id>/ is left to it (see Themes).
 */
export const configurationSections: ConfigurationSection[] = [
  {
    id: 'statistics',
    title: 'Statistics',
    icon: '📊',
    description: 'Your results: key figures, charts and the list of your games.',
    component: Statistics,
  },
  {
    id: 'themes',
    title: 'Themes',
    icon: '🎨',
    description: 'Create your own themes, or change any theme: background, colours, emojis and board sizes.',
    component: Themes,
  },
];

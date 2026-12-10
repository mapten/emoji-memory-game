import { Route, Routes } from 'react-router-dom';

// Components
import { CUSTOMIZATION_MEMORY_NOTICE, MemoryNotice } from '../../presentational/MemoryNotice/MemoryNotice';
import { ThemeCreate } from './ThemeCreate';
import { ThemeEditor } from './ThemeEditor';
import { ThemeList } from './ThemeList';

/**
 * Configuration section: the themes.
 * - /configuration/themes: all the themes, with "New theme" and "Edit";
 * - /configuration/themes/new: creates a theme;
 * - /configuration/themes/<theme id>/<tab>: edits a theme (general, background, colours, emojis, board sizes).
 */
export const Themes = () => (
  <div className="flex flex-col gap-5">
    <MemoryNotice>{CUSTOMIZATION_MEMORY_NOTICE}</MemoryNotice>
    <Routes>
      <Route index element={<ThemeList />} />
      <Route path="new" element={<ThemeCreate />} />
      <Route path=":themeId/:tab?" element={<ThemeEditor />} />
    </Routes>
  </div>
);

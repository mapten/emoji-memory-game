import { ComponentType, useState } from 'react';
import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router-dom';

// Store
import { useThemeStore } from '../../../store/theme.store';
// Database
import { customizations as repository } from '../../../database/customizations.repository';
// Models
import { ResolvedTheme } from '../../../models/customization.model';
// Hooks
import { useActiveTheme } from '../../../hooks/useActiveTheme';
import { useThemes } from '../../../hooks/useThemes';
// Components
import { Button } from '../../ui/Button/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog/ConfirmDialog';
import { BackgroundTab } from './tabs/BackgroundTab';
import { BoardSizesTab } from './tabs/BoardSizesTab';
import { ColorsTab } from './tabs/ColorsTab';
import { EmojisTab } from './tabs/EmojisTab';
import { GeneralTab } from './tabs/GeneralTab';
import { THEMES_PATH, newThemePath, themeEditorPath } from './themesPaths';

/** Tabs of the theme editor (/configuration/themes/<theme id>/<tab id>), in order. The first one opens by default. */
export const themeEditorTabs: { id: string; title: string; icon: string; component: ComponentType<{ theme: ResolvedTheme }> }[] = [
  { id: 'general', title: 'General', icon: '📝', component: GeneralTab },
  { id: 'background', title: 'Background', icon: '🖼️', component: BackgroundTab },
  { id: 'colors', title: 'Colours', icon: '🎨', component: ColorsTab },
  { id: 'emojis', title: 'Emojis', icon: '😀', component: EmojisTab },
  { id: 'boards', title: 'Board sizes', icon: '📐', component: BoardSizesTab },
];

const KIND_LABELS = { season: 'Built-in season', holiday: 'Built-in holiday', custom: 'Your theme' };

/** Edits one theme: header with its actions, then one tab per kind of setting. Changes apply right away. */
export const ThemeEditor = () => {
  const navigate = useNavigate();
  const { themeId, tab: tabId } = useParams();
  const theme = useThemes().find((t) => t.id === themeId);
  const activeTheme = useActiveTheme();
  const selection = useThemeStore((state) => state.selection);
  const setSelection = useThemeStore((state) => state.setSelection);
  const [confirming, setConfirming] = useState<'reset' | 'delete' | null>(null);

  if (!theme) return <Navigate to={THEMES_PATH} replace />;
  const tab = themeEditorTabs.find((t) => t.id === tabId);
  if (!tab) return <Navigate to={themeEditorPath(theme.id)} replace />;
  const TabContent = tab.component;
  const displayed = activeTheme.id === theme.id;

  const deleteTheme = () => {
    if (selection === theme.id) setSelection('auto');
    repository.deleteTheme(theme.id);
    navigate(THEMES_PATH);
  };

  return (
    <div className="flex flex-col gap-5">
      <Link to={THEMES_PATH} className="self-start text-quaternary underline-offset-4 hover:underline">⬅️ All themes</Link>

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-5xl" aria-hidden="true">{theme.icon}</span>
          <div>
            <h3 className="text-2xl lg:text-3xl text-primary">{theme.name}</h3>
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="rounded-full bg-primary/10 px-2 text-primary">{KIND_LABELS[theme.kind]}</span>
              {displayed && <span className="rounded-full bg-quaternary px-2 text-white">Displayed</span>}
              {theme.isCustomized && theme.kind !== 'custom' && <span className="rounded-full bg-quaternary/15 px-2 text-quaternary">Changed</span>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!displayed && <Button onClick={() => setSelection(theme.id)} className="text-base py-2">👁️ Display it</Button>}
          <Button onClick={() => navigate(newThemePath(theme.id))} className="text-base py-2">📑 Make a copy</Button>
          {theme.isCustomized && <Button onClick={() => setConfirming('reset')} className="bg-secondary text-base py-2">↺ Undo all changes</Button>}
          {theme.kind === 'custom' && <Button onClick={() => setConfirming('delete')} className="bg-secondary text-base py-2">🗑️ Delete</Button>}
        </div>
      </header>

      <nav aria-label="Theme settings">
        <ul className="flex gap-1 overflow-x-auto border-b-2 border-quaternary/30">
          {themeEditorTabs.map((t) => (
            <li key={t.id} className="shrink-0">
              <NavLink
                to={themeEditorPath(theme.id, t.id)}
                className={({ isActive }) => 'block rounded-t-xl px-4 py-2 transition-colors ' +
                  (isActive ? 'bg-quaternary text-white' : 'text-quaternary hover:bg-quaternary/15')}
              >
                <span aria-hidden="true">{t.icon} </span>{t.title}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <TabContent theme={theme} />

      {confirming === 'reset' && (
        <ConfirmDialog title="Undo all changes?" confirmLabel="↺ Undo them" cancelLabel="Keep them"
          onCancel={() => setConfirming(null)} onConfirm={() => {
            repository.resetTheme(theme.id);
            setConfirming(null);
          }}>
          {theme.kind === 'custom'
            ? `${theme.name} goes back to the background, colours, emojis and boards of its base theme. Its name and icon stay.`
            : `${theme.name} goes back to its original background, colours, emojis and boards.`}
        </ConfirmDialog>
      )}
      {confirming === 'delete' && (
        <ConfirmDialog title={`Delete ${theme.name}?`} confirmLabel="🗑️ Delete" cancelLabel="Keep it"
          onCancel={() => setConfirming(null)} onConfirm={deleteTheme}>
          The theme is deleted for good. The games played with it stay in the statistics.
        </ConfirmDialog>
      )}
    </div>
  );
};

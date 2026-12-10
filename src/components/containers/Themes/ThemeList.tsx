import { Link } from 'react-router-dom';

// Configuration
import { themes as builtInThemes } from '../../../configuration/themes.configuration';
// Models
import { ResolvedTheme } from '../../../models/customization.model';
// Store
import { useThemeStore } from '../../../store/theme.store';
// Hooks
import { useActiveTheme } from '../../../hooks/useActiveTheme';
import { useThemes } from '../../../hooks/useThemes';
// Components
import { newThemePath, themeEditorPath } from './themesPaths';

const SWATCH_ROLES = ['primary', 'secondary', 'tertiary', 'quaternary', 'quinary'] as const;

type CardProps = { theme: ResolvedTheme; displayed: boolean; onDisplay: () => void };

const ThemeCard = ({ theme, displayed, onDisplay }: CardProps) => (
  <li data-testid={`theme-card-${theme.id}`} className={'flex flex-col gap-3 rounded-2xl border-2 bg-white p-4 ' + (displayed ? 'border-quaternary' : 'border-primary/20')}>
    <div className="flex items-center gap-3">
      <span className="text-4xl" aria-hidden="true">{theme.icon}</span>
      <div className="min-w-0">
        <h4 className="line-clamp-2 break-words text-xl font-bold text-primary" title={theme.name}>{theme.name}</h4>
        <div className="flex flex-wrap gap-1 text-xs">
          {displayed && <span className="rounded-full bg-quaternary px-2 text-white">Displayed</span>}
          {theme.isCustomized && theme.kind !== 'custom' && <span className="rounded-full bg-quaternary/15 px-2 text-quaternary">Changed</span>}
        </div>
      </div>
    </div>
    <div className="flex gap-1" aria-hidden="true">
      {SWATCH_ROLES.map((role) => (
        <span key={role} className="h-5 flex-1 rounded-md border border-gray-300" style={{ backgroundColor: theme.colors[role] }} />
      ))}
    </div>
    <div className="mt-auto flex flex-wrap gap-2">
      <Link to={themeEditorPath(theme.id)} aria-label={`Edit ${theme.name}`}
        className="rounded-xl bg-quaternary px-3 py-1.5 text-white shadow-md hover:shadow-xl">✏️ Edit</Link>
      {!displayed && (
        <button onClick={onDisplay} aria-label={`Display ${theme.name}`}
          className="rounded-xl border-2 border-quaternary px-3 py-1 text-quaternary hover:bg-quaternary/15">👁️ Display</button>
      )}
    </div>
  </li>
);

/** All the themes, with a button to create one and to edit each of them. */
export const ThemeList = () => {
  const themes = useThemes();
  const activeTheme = useActiveTheme();
  const selection = useThemeStore((state) => state.selection);
  const autoTheme = builtInThemes[useThemeStore((state) => state.autoThemeId)];
  const setSelection = useThemeStore((state) => state.setSelection);

  const group = (title: string, kind: ResolvedTheme['kind'], empty?: string) => {
    const list = themes.filter((t) => t.kind === kind);
    return (
      <section aria-label={title}>
        <h3 className="text-xl lg:text-2xl text-primary mb-3">{title}</h3>
        {list.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-primary/30 p-4 text-gray-700">{empty}</p>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {list.map((t) => <ThemeCard key={t.id} theme={t} displayed={activeTheme.id === t.id} onDisplay={() => setSelection(t.id)} />)}
          </ul>
        )}
      </section>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p data-testid="displayed-theme" className="text-lg text-gray-800">
          Displayed: <strong className="text-primary">{activeTheme.icon} {activeTheme.name}</strong>
          {selection === 'auto' ? ' (follows the calendar)' : ''}
          {selection !== 'auto' && (
            <button onClick={() => setSelection('auto')} className="ml-2 rounded-lg px-2 py-1 text-quaternary hover:bg-quaternary/15">
              ✨ Follow the calendar (today: {autoTheme.icon} {autoTheme.name})
            </button>
          )}
        </p>
        <Link to={newThemePath()} className="rounded-xl bg-quaternary px-4 py-2 text-lg text-white shadow-md hover:shadow-xl">➕ New theme</Link>
      </div>
      {group('Your themes', 'custom', 'No theme of yours yet: create one with ➕ New theme. It starts as a copy of any theme, then change what you like.')}
      {group('Seasons', 'season')}
      {group('Holidays', 'holiday')}
    </div>
  );
};

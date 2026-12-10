import { FormEvent, useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

// Configuration
import { THEME_NAME_MAX_LENGTH } from '../../../configuration/customization.configuration';
// Database
import { customizations as repository } from '../../../database/customizations.repository';
// Models
import { ThemeId } from '../../../models/theme.model';
// Store
import { useThemeStore } from '../../../store/theme.store';
// Hooks
import { useThemes } from '../../../hooks/useThemes';
// Components
import { Button } from '../../ui/Button/Button';
import { EmojiIconField } from '../../ui/EmojiPicker/EmojiIconField';
import { SegmentedControl } from '../../ui/SegmentedControl/SegmentedControl';
import { THEMES_PATH, themeEditorPath } from './themesPaths';

/**
 * Creates a theme (/configuration/themes/new?from=<theme id>): a name, an icon, and where to start from:
 * from zero (original colours, starter emojis), or a copy of a theme (colours, emojis, boards). It then opens in the editor.
 */
export const ThemeCreate = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const themes = useThemes();
  const setSelection = useThemeStore((state) => state.setSelection);

  const requested = themes.find((t) => t.id === searchParams.get('from'));
  // From zero, unless a theme to copy is given (e.g. "Make a copy" in the editor).
  const [from, setFrom] = useState<ThemeId | 'blank'>(requested?.id ?? 'blank');
  const source = themes.find((t) => t.id === from);
  const [name, setName] = useState(requested ? `${requested.name} (copy)`.slice(0, THEME_NAME_MAX_LENGTH) : '');
  const [icon, setIcon] = useState('⭐');
  const [display, setDisplay] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  // A reason given for the previous try is outdated as soon as the form changes.
  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setError(null);
  };

  const create = (event: FormEvent) => {
    event.preventDefault();
    const result = repository.createTheme({ name, icon, from });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (display) setSelection(result.id);
    navigate(themeEditorPath(result.id));
  };

  return (
    <form onSubmit={create} className="flex flex-col gap-5" aria-labelledby="new-theme-title" noValidate>
      <Link to={THEMES_PATH} className="self-start text-quaternary underline-offset-4 hover:underline">⬅️ All themes</Link>
      <h3 id="new-theme-title" className="text-2xl lg:text-3xl text-primary">➕ New theme</h3>

      <div className="flex flex-col gap-4 max-w-2xl">
        <label className="flex flex-col gap-1">
          <span className="font-bold text-primary">Name</span>
          <input type="text" value={name} maxLength={THEME_NAME_MAX_LENGTH} placeholder="My theme" autoFocus
            onChange={(event) => change(setName)(event.target.value)} className="rounded-xl border-2 border-gray-300 bg-white px-3 py-2" />
        </label>
        <EmojiIconField label="Icon" value={icon} hint="Tab, menu and card backs." onChange={(emoji) => {
          change(setIcon)(emoji);
          return null;
        }} />
      </div>

      <div className="flex flex-col gap-1">
        <SegmentedControl
          label="Start from"
          value={from}
          onChange={change(setFrom)}
          options={[{ value: 'blank', label: '✨ From zero' }, ...themes.map((t) => ({ value: t.id, label: `${t.icon} ${t.name}` }))]}
        />
        <span data-testid="start-from-hint" className="text-sm text-gray-600">
          {!source
            ? 'A blank start: the original colours of the game, a background colour and everyday emojis, all yours to change.'
            : source.kind === 'custom'
              ? `A copy of the colours, emojis, boards and background of ${source.name}.`
              : `A copy of the colours, emojis and boards of ${source.name}. Your themes have no animated scene: the background is a colour (add an image or a GIF after).`}
        </span>
      </div>

      <label className="inline-flex items-center gap-3 text-gray-800">
        <input type="checkbox" checked={display} onChange={(event) => setDisplay(event.target.checked)} className="h-5 w-5 accent-quaternary" />
        Display the new theme right away
      </label>

      {error && <p id={errorId} role="alert" className="text-outcome-lost">⚠️ {error}</p>}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" aria-describedby={error ? errorId : undefined} className="text-lg py-2">✨ Create the theme</Button>
        <Button type="button" onClick={() => navigate(THEMES_PATH)} className="bg-secondary text-lg py-2">Cancel</Button>
      </div>
    </form>
  );
};

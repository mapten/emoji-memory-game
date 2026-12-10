import { useId, useState } from 'react';

// Configuration
import { themes } from '../../../../configuration/themes.configuration';
// Database
import { ChangeResult, customizations as repository } from '../../../../database/customizations.repository';
// Models
import { ResolvedTheme, ThemeBackground } from '../../../../models/customization.model';
// Hooks
import { useImage } from '../../../../hooks/useImage';
// Utils
import { baseThemeOf } from '../../../../utils/customization.utils';
// Components
import { EmojiIconField } from '../../../ui/EmojiPicker/EmojiIconField';
import { ThemePreview } from '../../../presentational/ThemePreview/ThemePreview';

type FieldProps = {
  label: string;
  value: string;
  hint?: string;
  className?: string;
  /** Saves the value; a refused value is kept in the field with the reason, until the field is left. */
  onCommit: (value: string) => ChangeResult;
};

/** Text field saved as soon as its value is valid. */
const CommittedField = ({ label, value, hint, className = '', onCommit }: FieldProps) => {
  const [draft, setDraft] = useState(value);
  const [shown, setShown] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const noteId = useId();
  if (shown !== value) {
    setShown(value);
    setDraft(value);
  }

  return (
    <div className="flex flex-col gap-1">
      <label className="flex flex-col gap-1">
        <span className="font-bold text-primary">{label}</span>
        <input
          type="text"
          value={draft}
          aria-invalid={error !== null}
          aria-describedby={error || hint ? noteId : undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            const result = onCommit(event.target.value);
            setError(result.ok ? null : result.error);
          }}
          onBlur={() => {
            setDraft(value);
            setError(null);
          }}
          className={'rounded-xl border-2 bg-white px-3 py-2 ' + (error ? 'border-outcome-lost ' : 'border-gray-300 ') + className}
        />
      </label>
      {error
        ? <span id={noteId} role="alert" className="text-sm text-outcome-lost">⚠️ {error}</span>
        : hint && <span id={noteId} className="text-sm text-gray-600">{hint}</span>}
    </div>
  );
};

/** Theme editor tab: name and icon (themes created by the player), and an overview of the theme. */
export const GeneralTab = ({ theme }: { theme: ResolvedTheme }) => {
  const base = baseThemeOf(theme.basedOn);
  const backgroundImage = useImage(theme.background.kind === 'custom' ? theme.background.image?.id : undefined);
  const describeBackground = (background: ThemeBackground) => {
    if (background.kind === 'scene') return `${themes[background.scene].icon} ${themes[background.scene].name} scene`;
    if (background.kind === 'plain') return '🎨 Plain gradient';
    const fit = background.image && { cover: 'fill', contain: 'whole image', tile: 'repeated' }[background.image.fit];
    return backgroundImage ? `🖼️ ${backgroundImage.name} (${fit}) on ${background.color}` : `🎨 Colour ${background.color}`;
  };
  const boards = Object.entries(theme.boardSizes).map(([level, size]) => `${level} ${size.columns} × ${size.rows}`).join(', ');

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
      <div className="flex flex-col gap-5">
        {theme.kind === 'custom' ? (
          <div className="flex flex-col gap-4">
            <CommittedField label="Name" value={theme.name} onCommit={(name) => repository.setName(theme.id, name)} />
            <EmojiIconField label="Icon" value={theme.icon} hint="Tab, menu and card backs."
              onChange={(icon) => {
                const result = repository.setIcon(theme.id, icon);
                return result.ok ? null : result.error;
              }} />
          </div>
        ) : (
          <p className="text-gray-800">
            Built-in themes keep their name and icon ({theme.icon} {theme.name}).
            {' '}To choose your own, make a copy of this theme (button above).
          </p>
        )}

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl border-2 border-primary/20 bg-white p-4">
          <dt className="font-bold text-primary">Kind</dt>
          <dd>
            {theme.kind !== 'custom' ? `Built-in ${theme.kind}`
              : theme.basedOn === 'blank' ? 'Your theme, made from zero' : `Your theme, based on ${base.icon} ${base.name}`}
          </dd>
          <dt className="font-bold text-primary">Background</dt>
          <dd className="break-all">{describeBackground(theme.background)}</dd>
          <dt className="font-bold text-primary">Emojis</dt>
          <dd className="break-words">{theme.emojis.length}: {theme.emojis.join(' ')}</dd>
          <dt className="font-bold text-primary">Boards</dt>
          <dd className="capitalize">{boards}</dd>
        </dl>
      </div>
      <ThemePreview theme={theme} />
    </div>
  );
};

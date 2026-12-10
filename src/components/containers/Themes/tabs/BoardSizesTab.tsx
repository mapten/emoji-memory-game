import { useState } from 'react';

// Configuration
import { boardSizeLimits } from '../../../../configuration/customization.configuration';
import { gameConfiguration, levels } from '../../../../configuration/game.configuration';
// Database
import { customizations as repository } from '../../../../database/customizations.repository';
// Models
import { BoardSize, ResolvedTheme } from '../../../../models/customization.model';
import { ThemeId } from '../../../../models/theme.model';
// Utils
import { boardSizeError, boardSizeOf, pairsOf, sameSize } from '../../../../utils/customization.utils';
// Components
import { Button } from '../../../ui/Button/Button';
import { BoardPreview } from '../../../presentational/BoardPreview/BoardPreview';

type StepperProps = { label: string; value: number; onChange: (value: number) => void };

const Stepper = ({ label, value, onChange }: StepperProps) => (
  <div className="flex items-center gap-2">
    <span className="w-16 text-gray-700">{label}</span>
    <button aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= boardSizeLimits.min} onClick={() => onChange(value - 1)}
      className="h-9 w-9 rounded-lg border-2 border-quaternary text-xl leading-none text-quaternary hover:bg-quaternary/15 disabled:opacity-30">−</button>
    <output aria-label={label} className="w-6 text-center text-xl font-bold text-quaternary">{value}</output>
    <button aria-label={`More ${label.toLowerCase()}`} disabled={value >= boardSizeLimits.max} onClick={() => onChange(value + 1)}
      className="h-9 w-9 rounded-lg border-2 border-quaternary text-xl leading-none text-quaternary hover:bg-quaternary/15 disabled:opacity-30">+</button>
  </div>
);

type EditorProps = { themeId: ThemeId; level: string; saved: BoardSize; defaultSize: BoardSize; emojiCount: number };

/** Board size of one level. A size is saved as soon as it is valid; an invalid one is shown but not saved. */
const LevelSizeEditor = ({ themeId, level, saved, defaultSize, emojiCount }: EditorProps) => {
  const [draft, setDraft] = useState<BoardSize>(saved);
  const [lastSaved, setLastSaved] = useState<BoardSize>(saved);
  // Follows changes made elsewhere (reset).
  if (!sameSize(lastSaved, saved)) {
    setLastSaved(saved);
    setDraft(saved);
  }

  const error = boardSizeError(draft, emojiCount);
  const isDefault = sameSize(saved, defaultSize);
  const defaultFits = pairsOf(defaultSize) <= emojiCount;

  const change = (size: BoardSize) => {
    setDraft(size);
    if (!boardSizeError(size, emojiCount)) repository.setBoardSize(themeId, level, size);
  };

  return (
    <li data-testid={`board-size-${level}`} className="flex flex-col gap-3 rounded-2xl border-2 border-primary/20 bg-white p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-xl font-bold capitalize text-primary">{level}</h3>
        <span className="text-sm text-gray-600">Default: {defaultSize.columns} × {defaultSize.rows}</span>
      </div>
      <Stepper label="Columns" value={draft.columns} onChange={(columns) => change({ ...draft, columns })} />
      <Stepper label="Rows" value={draft.rows} onChange={(rows) => change({ ...draft, rows })} />
      <div className="flex min-h-[140px] items-center justify-center">
        <BoardPreview size={draft} />
      </div>
      <p className="text-gray-800">
        {draft.columns * draft.rows} cards{(draft.columns * draft.rows) % 2 === 0 ? `, ${pairsOf(draft)} pairs` : ''}
      </p>
      {error && (
        <p role="alert" className="text-sm text-outcome-lost">
          ⚠️ {error} Not saved: the game keeps {saved.columns} × {saved.rows}.
        </p>
      )}
      <button onClick={() => repository.resetBoardSize(themeId, level)} disabled={isDefault || !defaultFits}
        title={defaultFits ? undefined : `The theme has too few emojis for ${pairsOf(defaultSize)} pairs`}
        className={'self-start rounded-lg px-2 py-1 text-quaternary hover:bg-quaternary/15 disabled:opacity-40 disabled:hover:bg-transparent' + (isDefault ? ' invisible' : '')}>
        ↺ Back to {defaultSize.columns} × {defaultSize.rows}
      </button>
    </li>
  );
};

/** Theme editor tab: the board size (columns × rows) of each difficulty level when the theme is displayed. */
export const BoardSizesTab = ({ theme }: { theme: ResolvedTheme }) => {
  const anyChange = levels.some((level) => !sameSize(theme.boardSizes[level.name], boardSizeOf(level)));
  const allDefaultsFit = levels.every((level) => pairsOf(boardSizeOf(level)) <= theme.emojis.length);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-gray-800">
        <p>Sizes are given for a landscape screen: in portrait, the board is turned. The cards shrink to fit the screen.</p>
        <p>
          Up to {boardSizeLimits.max} × {boardSizeLimits.max}, with an even number of cards, and at most <strong>{theme.emojis.length} pairs</strong>:
          {' '}the theme has {theme.emojis.length} emojis (add some in the Emojis tab for bigger boards).
          {' '}The time limit stays {gameConfiguration.timeLimit} seconds.
        </p>
      </div>

      <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {levels.map((level) => (
          <LevelSizeEditor
            key={level.name}
            themeId={theme.id}
            level={level.name}
            saved={theme.boardSizes[level.name]}
            defaultSize={boardSizeOf(level)}
            emojiCount={theme.emojis.length}
          />
        ))}
      </ul>

      <Button onClick={() => repository.resetBoardSize(theme.id)} disabled={!anyChange || !allDefaultsFit}
        className="self-start bg-secondary text-base py-2 disabled:opacity-50 disabled:pointer-events-none">↺ Reset all board sizes</Button>
    </div>
  );
};

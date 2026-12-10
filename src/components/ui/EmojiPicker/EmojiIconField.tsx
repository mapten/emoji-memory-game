import { useId, useState } from 'react';

// Utils
import { sameEmoji } from '../../../utils/customization.utils';
// Components
import { EmojiPicker, ExtraEmojiGroup } from './EmojiPicker';

type Props = {
  label: string;
  value: string;
  hint?: string;
  /** Saves the emoji chosen; returns why it is refused, or `null`. */
  onChange: (emoji: string) => string | null;
  extraGroups?: ExtraEmojiGroup[];
};

/** One emoji to choose (e.g. a theme icon): the current one, and a button that opens the emoji picker. */
export const EmojiIconField = ({ label, value, hint, onChange, extraGroups }: Props) => {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pickerId = useId();
  const noteId = useId();

  const pick = (emoji: string) => {
    const problem = onChange(emoji);
    setError(problem);
    if (!problem) setOpen(false);
  };

  return (
    <div className="flex flex-col gap-1">
      <span className="font-bold text-primary" id={`${pickerId}-label`}>{label}</span>
      <div className="flex items-center gap-3">
        <span data-testid="emoji-icon-value" className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-gray-300 bg-white text-3xl">{value}</span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={pickerId}
          aria-describedby={error || hint ? noteId : undefined}
          onClick={() => setOpen((isOpen) => !isOpen)}
          className="rounded-xl border-2 border-quaternary px-3 py-1.5 text-quaternary hover:bg-quaternary/15"
        >
          {open ? 'Close' : `Change the ${label.toLowerCase()}`}
        </button>
      </div>
      {error
        ? <span id={noteId} role="alert" className="text-sm text-outcome-lost">⚠️ {error}</span>
        : hint && <span id={noteId} className="text-sm text-gray-600">{hint}</span>}
      {open && (
        <div id={pickerId} className="mt-1">
          <EmojiPicker label={`Choose the ${label.toLowerCase()}`} isSelected={(emoji) => sameEmoji(emoji, value)} onPick={pick} extraGroups={extraGroups} />
        </div>
      )}
    </div>
  );
};

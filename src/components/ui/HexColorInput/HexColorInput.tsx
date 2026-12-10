import { useState } from 'react';

// Utils
import { isHexColor } from '../../../utils/customization.utils';

type Props = {
  value: string;
  label: string;
  onCommit: (hex: string) => void;
};

/** Hex code field (e.g. #1E88E5): the colour is applied as soon as the code is complete and valid. */
export const HexColorInput = ({ value, label, onCommit }: Props) => {
  const [draft, setDraft] = useState(value);
  const [shown, setShown] = useState(value);
  // Follows changes made elsewhere (colour picker, reset).
  if (shown !== value) {
    setShown(value);
    setDraft(value);
  }
  // A code being typed is not an error yet: only a complete one can be.
  const invalid = draft.length >= 7 && !isHexColor(draft);

  return (
    <input
      type="text"
      aria-label={label}
      aria-invalid={invalid}
      value={draft}
      maxLength={7}
      spellCheck={false}
      onChange={(event) => {
        const next = event.target.value.trim();
        setDraft(next);
        if (isHexColor(next)) onCommit(next);
      }}
      onBlur={() => setDraft(value)}
      className={'w-24 rounded-lg border-2 bg-white px-2 py-1 font-mono uppercase ' + (invalid ? 'border-outcome-lost' : 'border-gray-300')}
    />
  );
};

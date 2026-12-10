import { useState } from 'react';

// Database
import { customizations as repository } from '../../../../database/customizations.repository';
// Models
import { ResolvedTheme } from '../../../../models/customization.model';
// Utils
import { baseThemeOf, emojiKey, maxBoardPairs, sameEmoji } from '../../../../utils/customization.utils';
// Components
import { Button } from '../../../ui/Button/Button';
import { EmojiPicker } from '../../../ui/EmojiPicker/EmojiPicker';

/** Theme editor tab: the emojis the cards are drawn from, chosen in the emoji picker. */
export const EmojisTab = ({ theme }: { theme: ResolvedTheme }) => {
  const [error, setError] = useState<string | null>(null);

  const base = baseThemeOf(theme.basedOn);
  const defaults = base.emojis.filter((emoji) => !sameEmoji(emoji, theme.icon));
  const selected = theme.emojis;
  const selectedKeys = new Set(selected.map(emojiKey));
  const isSelected = (emoji: string) => selectedKeys.has(emojiKey(emoji));

  // Every board must find enough different emojis: at least as many as the pairs of the biggest one.
  const minimum = maxBoardPairs(theme.boardSizes);
  const biggest = Object.entries(theme.boardSizes).find(([, size]) => size.columns * size.rows / 2 === minimum)?.[0];
  const atMinimum = selected.length <= minimum;

  const save = (emojis: string[]) => {
    const result = repository.setEmojis(theme.id, emojis);
    setError(result.ok ? null : result.error);
  };

  /** Adds or removes an emoji. The selection keeps the theme's own emojis first (in their order), then the others. */
  const toggle = (emoji: string) => {
    if (isSelected(emoji)) {
      save(selected.filter((e) => !sameEmoji(e, emoji)));
      return;
    }
    const next = [...selected, emoji];
    const nextKeys = new Set(next.map(emojiKey));
    const own = defaults.filter((e) => nextKeys.has(emojiKey(e)));
    save([...own, ...next.filter((e) => !own.some((o) => sameEmoji(o, e)))]);
  };

  const disabledReason = (emoji: string) => {
    if (sameEmoji(emoji, theme.icon)) return `${theme.icon} is the card back icon: it cannot be on the cards`;
    if (isSelected(emoji) && atMinimum) return `At least ${minimum} emojis are needed: add others before removing this one`;
    return null;
  };

  const reset = () => {
    const result = repository.resetEmojis(theme.id);
    setError(result.ok ? null : result.error);
  };

  const isDefault = selected.length === defaults.length && defaults.every(isSelected);
  const ownTab = theme.basedOn === 'blank' ? 'Starter emojis' : theme.kind === 'custom' ? `Emojis of ${base.name}` : 'Emojis of the theme';

  return (
    <div className="flex flex-col gap-6">
      <p data-testid="emoji-count" className="text-lg text-gray-800">
        <strong className="text-quaternary">{selected.length}</strong> emojis selected.
        {' '}At least <strong>{minimum}</strong> needed: the biggest board{biggest ? ` (${biggest})` : ''} has {minimum} pairs.
      </p>

      <section aria-labelledby="selected-emojis">
        <h3 id="selected-emojis" className="text-xl lg:text-2xl text-primary mb-1">On the cards</h3>
        <p className="mb-3 text-sm text-gray-600">
          {atMinimum ? 'The selection is at its minimum: add emojis before removing others.' : 'Remove an emoji with its ✕, or click it again in the picker.'}
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {selected.map((emoji) => (
            <li key={emoji} data-testid="selected-emoji" className="flex items-center rounded-xl border-2 border-quaternary bg-quaternary/15 py-0.5 pl-2 pr-0.5 text-2xl">
              {emoji}
              <button aria-label={`Remove ${emoji}`} disabled={atMinimum} onClick={() => toggle(emoji)}
                className="rounded-lg px-1.5 text-sm text-gray-700 hover:bg-white disabled:invisible">✕</button>
            </li>
          ))}
        </ul>
        {error && <p role="alert" className="mt-2 text-outcome-lost">⚠️ {error}</p>}
      </section>

      <section aria-labelledby="emoji-picker-title">
        <h3 id="emoji-picker-title" className="text-xl lg:text-2xl text-primary mb-1">Add or remove emojis</h3>
        <p className="mb-3 text-sm text-gray-600">Browse the categories or search, then click an emoji to put it on the cards or take it off.</p>
        <EmojiPicker
          label="Emojis of the cards"
          isSelected={isSelected}
          disabledReason={disabledReason}
          onPick={toggle}
          extraGroups={[{ key: 'theme', label: ownTab, icon: theme.basedOn === 'blank' ? '✨' : base.icon, emojis: base.emojis }]}
        />
      </section>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => save([...defaults, ...selected.filter((e) => !defaults.some((d) => sameEmoji(d, e)))])}
          disabled={defaults.every(isSelected)}
          className="text-base py-2 disabled:opacity-50 disabled:pointer-events-none">✅ Add all the {ownTab.toLowerCase()}</Button>
        <Button onClick={reset} disabled={isDefault || defaults.length < minimum}
          className="bg-secondary text-base py-2 disabled:opacity-50 disabled:pointer-events-none">↺ Reset the emojis</Button>
      </div>
      {!isDefault && defaults.length < minimum && (
        <p className="-mt-3 text-sm text-gray-600">
          The {defaults.length} default emojis are too few for the biggest board ({minimum} pairs): make it smaller first to reset.
        </p>
      )}
    </div>
  );
};

import { KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react';

// Data
import { EmojiEntry, EmojiGroup, EmojiSubgroup, loadEmojiGroups } from '../../../data/emojiData';
// Utils
import { emojiKey } from '../../../utils/customization.utils';

/** A tab of emojis given by the caller (e.g. the emojis of the theme), shown before the categories. */
export interface ExtraEmojiGroup {
  key: string;
  label: string;
  icon: string;
  emojis: string[];
}

type Props = {
  /** Accessible name of the picker (e.g. "Emojis of the cards"). */
  label: string;
  /** Whether an emoji is selected (its button is shown pressed). */
  isSelected: (emoji: string) => boolean;
  /** Why an emoji cannot be clicked for now, or `null`. */
  disabledReason?: (emoji: string) => string | null;
  onPick: (emoji: string) => void;
  extraGroups?: ExtraEmojiGroup[];
};

/**
 * Every word of the search must start a word of the emoji's name or keywords: "cat face" finds 🐱 (cat face),
 * "ca" finds 🐱 and 🚗 (car), but "cat" does not find 🥴 (its keyword "intoxicated" only contains it).
 * An emoji typed or pasted in the search finds itself.
 */
const matches = (entry: EmojiEntry, words: string[]) => {
  const entryWords = `${entry.name} ${entry.tags}`.toLowerCase().split(/[\s:,.'’()-]+/);
  return words.every((word) => entryWords.some((entryWord) => entryWord.startsWith(word)) || emojiKey(entry.emoji) === emojiKey(word));
};

/**
 * Emoji picker: categories in tabs (with their subcategories), and a search on names and keywords across all of them.
 * Each emoji is a toggle button: the caller decides what a click does (add / remove, or choose).
 * The emoji list is loaded on first use; the extra groups are shown right away.
 */
export const EmojiPicker = ({ label, isSelected, disabledReason, onPick, extraGroups = [] }: Props) => {
  const id = useId();
  const [groups, setGroups] = useState<EmojiGroup[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    let cancelled = false;
    loadEmojiGroups().then((loaded) => !cancelled && setGroups(loaded), () => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  // Names of all the emojis, to describe those of the extra groups too.
  const entries = useMemo(() => {
    const byKey = new Map<string, EmojiEntry>();
    groups?.forEach((group) => group.subgroups.forEach((subgroup) => subgroup.emojis.forEach((entry) => byKey.set(emojiKey(entry.emoji), entry))));
    return byKey;
  }, [groups]);
  const entryOf = (emoji: string): EmojiEntry => entries.get(emojiKey(emoji)) ?? { emoji, name: emoji, tags: '' };

  const tabs: EmojiGroup[] = [
    ...extraGroups.map((group) => ({
      key: group.key, label: group.label, icon: group.icon, subgroups: [{ label: '', emojis: group.emojis.map(entryOf) }],
    })),
    ...(groups ?? []),
  ];
  const active = tabs.find((tab) => tab.key === activeKey) ?? tabs[0];
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  // Search: across all the tabs, each emoji once.
  const results = useMemo(() => {
    if (words.length === 0) return null;
    const seen = new Set<string>();
    return tabs.map((tab) => ({
      label: `${tab.icon} ${tab.label}`,
      emojis: tab.subgroups.flatMap((subgroup) => subgroup.emojis).filter((entry) => {
        if (seen.has(emojiKey(entry.emoji)) || !matches(entry, words)) return false;
        seen.add(emojiKey(entry.emoji));
        return true;
      }),
    })).filter((subgroup) => subgroup.emojis.length > 0);
  }, [words.join(' '), extraGroups.map((group) => group.key + group.emojis.join('')).join('|'), groups]);
  const resultCount = results?.reduce((sum, subgroup) => sum + subgroup.emojis.length, 0) ?? 0;

  const selectTab = (key: string) => {
    setActiveKey(key);
    setQuery('');
    tabRefs.current.get(key)?.focus();
  };

  // Tabs keyboard: arrows move between tabs, Home / End go to the first / last one.
  const onTabKeyDown = (event: KeyboardEvent) => {
    const index = tabs.findIndex((tab) => tab.key === active?.key);
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectTab(tabs[(next + tabs.length) % tabs.length].key);
  };

  const renderEmoji = (entry: EmojiEntry) => {
    const reason = disabledReason?.(entry.emoji) ?? null;
    return (
      <button
        key={entry.emoji}
        type="button"
        aria-pressed={isSelected(entry.emoji)}
        aria-label={entry.name}
        title={reason ?? entry.name}
        disabled={reason !== null}
        onClick={() => onPick(entry.emoji)}
        className="h-11 w-11 rounded-lg border-2 border-transparent text-2xl transition-transform hover:scale-110 hover:bg-quaternary/15
          aria-pressed:border-quaternary aria-pressed:bg-quaternary/20 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:scale-100"
      >
        {entry.emoji}
      </button>
    );
  };

  const renderSubgroups = (subgroups: EmojiSubgroup[], headingLevel: 'h4' | 'h5' = 'h4') => subgroups.map((subgroup, i) => {
    const Heading = headingLevel;
    return (
      <div key={`${subgroup.label}-${i}`} role="group" aria-label={subgroup.label || undefined}>
        {subgroup.label && <Heading className="sticky top-0 z-10 bg-white/95 px-1 py-1 text-sm font-bold text-primary">{subgroup.label}</Heading>}
        <div className="flex flex-wrap gap-0.5">{subgroup.emojis.map(renderEmoji)}</div>
      </div>
    );
  });

  return (
    <div role="region" aria-label={label} className="flex flex-col gap-2 rounded-2xl border-2 border-primary/20 bg-white p-3">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label="Search emojis"
        placeholder="🔍 Search: cat, heart, pizza, rocket…"
        className="rounded-xl border-2 border-gray-300 bg-white px-3 py-2"
      />

      <div role="tablist" aria-label="Emoji categories" onKeyDown={onTabKeyDown} className="flex gap-1 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const selected = !results && tab.key === active?.key;
          return (
            <button
              key={tab.key}
              ref={(element) => {
                if (element) tabRefs.current.set(tab.key, element);
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${tab.key}`}
              aria-selected={selected}
              aria-controls={`${id}-panel`}
              tabIndex={selected || (results && tab === tabs[0]) ? 0 : -1}
              title={tab.label}
              onClick={() => selectTab(tab.key)}
              className={'flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xl transition-colors '
                + (selected ? 'bg-quaternary text-white' : 'hover:bg-quaternary/15')}
            >
              <span aria-hidden="true">{tab.icon}</span>
              <span className="sr-only">{tab.label}</span>
            </button>
          );
        })}
        {!groups && !failed && <span className="self-center px-2 text-sm text-gray-600">Loading the emojis…</span>}
      </div>
      {failed && <p className="text-sm text-outcome-lost">⚠️ The emoji list could not be loaded: reload the page to try again.</p>}

      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={results || !active ? undefined : `${id}-tab-${active.key}`}
        aria-label={results ? 'Search results' : undefined}
        className="max-h-80 overflow-y-auto"
      >
        {results ? (
          <>
            <p aria-live="polite" className="px-1 pb-1 text-sm text-gray-600">
              {resultCount === 0 ? `No emoji found for "${query.trim()}".` : `${resultCount} emoji${resultCount > 1 ? 's' : ''} found.`}
            </p>
            {renderSubgroups(results)}
          </>
        ) : active && (
          <>
            <h4 className="px-1 pb-1 font-bold text-primary">{active.icon} {active.label}</h4>
            {renderSubgroups(active.subgroups, 'h5')}
          </>
        )}
      </div>
    </div>
  );
};

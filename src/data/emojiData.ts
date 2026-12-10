/** An emoji of the picker: the character, its name and more words to find it. */
export interface EmojiEntry {
  emoji: string;
  name: string;
  /** Search words, separated by spaces (besides the name). */
  tags: string;
}

export interface EmojiSubgroup {
  label: string;
  emojis: EmojiEntry[];
}

/** A category of the picker (smileys, animals...). */
export interface EmojiGroup {
  key: string;
  label: string;
  icon: string;
  subgroups: EmojiSubgroup[];
}

let loading: Promise<EmojiGroup[]> | null = null;

/**
 * The emojis of the picker, by category (generated from emojibase-data: see scripts/generate-emoji-data.mjs).
 * Loaded on first use (about 100 kB), then kept.
 */
export const loadEmojiGroups = (): Promise<EmojiGroup[]> => {
  loading ??= import('./emojis.json').then(({ default: data }) => data.groups.map((group) => ({
    ...group,
    subgroups: group.subgroups.map((subgroup) => ({
      label: subgroup.label,
      emojis: subgroup.emojis.map(([emoji, name, tags = '']) => ({ emoji, name, tags })),
    })),
  })));
  return loading;
};

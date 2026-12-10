/**
 * Generates src/data/emojis.json, the emojis of the emoji picker (theme editor), from emojibase-data (MIT):
 * `pnpm emojis`. Run it again after updating emojibase-data.
 *
 * Only what the picker needs is kept (emoji, name, search words), grouped by category and subcategory, without:
 * - skin tone variants and "component" characters (hair styles, skin tones alone);
 * - emojis newer than MAX_EMOJI_VERSION, which many systems cannot display yet (they would show as empty boxes).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const MAX_EMOJI_VERSION = 14;
const require = createRequire(import.meta.url);
const data = require('emojibase-data/en/data.json');
const messages = require('emojibase-data/en/messages.json');
const { version } = JSON.parse(readFileSync(require.resolve('emojibase-data/package.json'), 'utf8'));

/** Picker tabs: emojibase group key -> label and icon. The "component" group is left out. */
const GROUPS = {
  'smileys-emotion': { label: 'Smileys & emotion', icon: '😀' },
  'people-body': { label: 'People & body', icon: '👋' },
  'animals-nature': { label: 'Animals & nature', icon: '🐻' },
  'food-drink': { label: 'Food & drink', icon: '🍔' },
  'travel-places': { label: 'Travel & places', icon: '✈️' },
  'activities': { label: 'Activities', icon: '⚽' },
  'objects': { label: 'Objects', icon: '💡' },
  'symbols': { label: 'Symbols', icon: '❤️' },
  'flags': { label: 'Flags', icon: '🏁' },
};

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const groups = messages.groups
  .filter(({ key }) => GROUPS[key])
  .sort((a, b) => a.order - b.order)
  .map(({ key, order }) => {
    const subgroups = new Map();
    data
      .filter((emoji) => emoji.group === order && emoji.version <= MAX_EMOJI_VERSION)
      .sort((a, b) => a.order - b.order)
      .forEach((emoji) => {
        const subgroup = messages.subgroups.find((s) => s.order === emoji.subgroup);
        const label = capitalize(subgroup?.message ?? 'other');
        if (!subgroups.has(label)) subgroups.set(label, []);
        // Search words: the tags that are not already in the name.
        const nameWords = new Set(emoji.label.toLowerCase().split(/\W+/));
        const tags = (emoji.tags ?? []).filter((tag) => !nameWords.has(tag)).join(' ');
        subgroups.get(label).push(tags ? [emoji.emoji, emoji.label, tags] : [emoji.emoji, emoji.label]);
      });
    return {
      key,
      ...GROUPS[key],
      subgroups: [...subgroups].map(([label, emojis]) => ({ label, emojis })),
    };
  });

const output = {
  source: `emojibase-data ${version} (MIT, https://emojibase.dev), Emoji ${MAX_EMOJI_VERSION}.0 and older, no skin tone variants`,
  groups,
};
writeFileSync(new URL('../src/data/emojis.json', import.meta.url), JSON.stringify(output) + '\n');

const count = groups.reduce((sum, g) => sum + g.subgroups.reduce((s, sg) => s + sg.emojis.length, 0), 0);
console.log(`src/data/emojis.json: ${count} emojis in ${groups.length} groups`);

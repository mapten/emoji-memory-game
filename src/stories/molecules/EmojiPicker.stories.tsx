import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

// Components
import { EmojiPicker } from '../../components/ui/EmojiPicker/EmojiPicker';
import { EmojiIconField } from '../../components/ui/EmojiPicker/EmojiIconField';
// Utils
import { sameEmoji } from '../../utils/customization.utils';

const meta = {
  title: 'Molecules/EmojiPicker',
  component: EmojiPicker,
  decorators: [(story) => <div className="max-w-2xl">{story()}</div>],
} satisfies Meta<typeof EmojiPicker>;

type Story = StoryObj<typeof meta>;

/** Several emojis to pick (as in the Emojis tab of the theme editor). */
export const MultipleChoice = {
  args: { label: 'Emojis of the cards', isSelected: () => false, onPick: () => {} },
  render: function Render(args) {
    const [selected, setSelected] = useState<string[]>(['🐝', '🌷']);
    return (
      <div className="flex flex-col gap-3">
        <p>Selected: {selected.join(' ') || '–'}</p>
        <EmojiPicker
          {...args}
          isSelected={(emoji) => selected.some((s) => sameEmoji(s, emoji))}
          disabledReason={(emoji) => (sameEmoji(emoji, '🌸') ? 'The card back icon' : null)}
          onPick={(emoji) => setSelected((current) => (current.some((s) => sameEmoji(s, emoji))
            ? current.filter((s) => !sameEmoji(s, emoji)) : [...current, emoji]))}
          extraGroups={[{ key: 'theme', label: 'Emojis of the theme', icon: '🌸', emojis: ['🐝', '🌷', '🌼', '🦋', '🐞'] }]}
        />
      </div>
    );
  },
} satisfies Story;

/** One emoji to choose (theme icon). */
export const IconField = {
  args: { label: 'Icon', isSelected: () => false, onPick: () => {} },
  render: function Render() {
    const [icon, setIcon] = useState('⭐');
    return <EmojiIconField label="Icon" value={icon} hint="Tab, menu and card backs." onChange={(emoji) => {
      setIcon(emoji);
      return null;
    }} />;
  },
} satisfies Story;

export default meta;

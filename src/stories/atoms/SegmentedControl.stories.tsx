import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

// Components
import { SegmentedControl } from '../../components/ui/SegmentedControl/SegmentedControl';

const meta = {
  title: 'Atoms/SegmentedControl',
  component: SegmentedControl,
} satisfies Meta<typeof SegmentedControl>;

type Story = StoryObj<typeof meta>;

export const Levels = {
  args: {
    label: 'Level',
    value: 'all',
    options: [
      { value: 'all', label: 'All levels' },
      { value: 'easy', label: 'Easy' },
      { value: 'medium', label: 'Medium' },
      { value: 'difficult', label: 'Difficult' },
    ],
    onChange: () => {},
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return <SegmentedControl {...args} value={value} onChange={setValue} />;
  },
} satisfies Story;

export default meta;

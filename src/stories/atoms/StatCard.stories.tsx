import type { Meta, StoryObj } from '@storybook/react-vite';

// Components
import { StatCard } from '../../components/presentational/StatCard/StatCard';

const meta = {
  title: 'Atoms/StatCard',
  component: StatCard,
  decorators: [(story) => <div className="w-56">{story()}</div>],
} satisfies Meta<typeof StatCard>;

type Story = StoryObj<typeof meta>;

export const WinRate = {
  args: { icon: '🏆', label: 'Win rate', value: '67%', hint: '8 of 12 games' },
} satisfies Story;

export const WithoutHint = {
  args: { icon: '🔥', label: 'Win streak', value: '3' },
} satisfies Story;

export default meta;

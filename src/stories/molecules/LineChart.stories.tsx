import type { Meta, StoryObj } from '@storybook/react-vite';

// Components
import { LineChart } from '../../components/ui/charts/LineChart';

const meta = {
  title: 'Molecules/Charts/LineChart',
  component: LineChart,
  decorators: [(story) => <div className="w-96">{story()}</div>],
} satisfies Meta<typeof LineChart>;

type Story = StoryObj<typeof meta>;

export const Progress = {
  args: {
    title: 'Progress',
    subtitle: 'Time to win, last 8 wins (oldest on the left)',
    valueLabel: 'Time to win',
    points: [38.2, 41.5, 33.9, 30.4, 35.1, 27.8, 24.6, 22.3].map((value, i) => ({ value, label: `Game ${i + 1}` })),
    formatValue: (seconds: number) => `${seconds.toFixed(1)} s`,
    formatTick: (seconds: number) => `${seconds}s`,
    colorClassName: 'text-quaternary',
    showAverage: true,
  },
} satisfies Story;

export const SinglePoint = {
  args: {
    ...Progress.args,
    subtitle: 'Time to win, last win',
    points: [{ value: 31.4, label: 'Game 1' }],
  },
} satisfies Story;

export default meta;

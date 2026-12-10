import type { Meta, StoryObj } from '@storybook/react-vite';

// Components
import { BarChart } from '../../components/ui/charts/BarChart';

const meta = {
  title: 'Molecules/Charts/BarChart',
  component: BarChart,
  decorators: [(story) => <div className="w-96">{story()}</div>],
} satisfies Meta<typeof BarChart>;

type Story = StoryObj<typeof meta>;

const series = [
  { id: 'won', label: 'Won', colorClassName: 'text-outcome-won' },
  { id: 'lost', label: 'Time up', colorClassName: 'text-outcome-lost' },
  { id: 'gave-up', label: 'Gave up', colorClassName: 'text-outcome-gave-up' },
];

export const Activity = {
  args: {
    title: 'Activity',
    subtitle: 'Games per day, last 7 days',
    series,
    data: [
      { label: 'Thu', values: { won: 2, lost: 1 } },
      { label: 'Fri', values: {} },
      { label: 'Sat', values: { won: 5, lost: 2, 'gave-up': 1 } },
      { label: 'Sun', values: { won: 3 } },
      { label: 'Mon', values: { lost: 1 } },
      { label: 'Tue', values: { won: 1, 'gave-up': 1 } },
      { label: 'Today', values: { won: 4, lost: 1 } },
    ],
  },
} satisfies Story;

export const NoActivity = {
  args: {
    ...Activity.args,
    data: Activity.args.data.map(({ label }) => ({ label, values: {} })),
  },
} satisfies Story;

export default meta;

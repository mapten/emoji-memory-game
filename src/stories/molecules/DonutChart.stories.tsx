import type { Meta, StoryObj } from '@storybook/react-vite';

// Components
import { DonutChart } from '../../components/ui/charts/DonutChart';

const meta = {
  title: 'Molecules/Charts/DonutChart',
  component: DonutChart,
  decorators: [(story) => <div className="w-80">{story()}</div>],
} satisfies Meta<typeof DonutChart>;

type Story = StoryObj<typeof meta>;

export const GameResults = {
  args: {
    title: 'Results',
    subtitle: 'How your games ended',
    centerValue: '67%',
    centerLabel: 'won',
    segments: [
      { id: 'won', label: 'Won', value: 8, colorClassName: 'text-outcome-won' },
      { id: 'lost', label: 'Time up', value: 3, colorClassName: 'text-outcome-lost' },
      { id: 'gave-up', label: 'Gave up', value: 1, colorClassName: 'text-outcome-gave-up' },
    ],
  },
} satisfies Story;

export const ThemeColours = {
  args: {
    title: 'Theme colours',
    centerValue: '5',
    centerLabel: 'colours',
    // Class names written in full: Tailwind only generates the classes it finds in the source files.
    segments: [
      { id: 'primary', label: 'primary', value: 1, colorClassName: 'text-primary' },
      { id: 'secondary', label: 'secondary', value: 1, colorClassName: 'text-secondary' },
      { id: 'tertiary', label: 'tertiary', value: 1, colorClassName: 'text-tertiary' },
      { id: 'quaternary', label: 'quaternary', value: 1, colorClassName: 'text-quaternary' },
      { id: 'quinary', label: 'quinary', value: 1, colorClassName: 'text-quinary' },
    ],
  },
} satisfies Story;

export const Empty = {
  args: {
    ...GameResults.args,
    centerValue: '–',
    segments: GameResults.args.segments.map((segment) => ({ ...segment, value: 0 })),
  },
} satisfies Story;

export default meta;

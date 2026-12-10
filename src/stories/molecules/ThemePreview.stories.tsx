import type { Meta, StoryObj } from '@storybook/react-vite';

// Configuration
import { themes } from '../../configuration/themes.configuration';
// Components
import { ThemePreview } from '../../components/presentational/ThemePreview/ThemePreview';

const meta = {
  title: 'Molecules/ThemePreview',
  component: ThemePreview,
  decorators: [(story) => <div className="w-80">{story()}</div>],
} satisfies Meta<typeof ThemePreview>;

type Story = StoryObj<typeof meta>;

export const Season = {
  args: { theme: themes.spring },
} satisfies Story;

/** Holidays show the "Edition" stamp. */
export const Holiday = {
  args: { theme: themes.halloween },
} satisfies Story;

export const CustomColours = {
  args: { theme: { ...themes.winter, colors: { ...themes.winter.colors, primary: '#1B1B3A', quaternary: '#E4572E', tertiary: '#F3A712' } } },
} satisfies Story;

export default meta;

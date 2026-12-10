import type { Meta, StoryObj } from '@storybook/react-vite';

// Components
import { BoardPreview } from '../../components/presentational/BoardPreview/BoardPreview';

const meta = {
  title: 'Atoms/BoardPreview',
  component: BoardPreview,
} satisfies Meta<typeof BoardPreview>;

type Story = StoryObj<typeof meta>;

export const Easy = {
  args: { size: { columns: 4, rows: 4 } },
} satisfies Story;

export const Biggest = {
  args: { size: { columns: 8, rows: 8 } },
} satisfies Story;

export default meta;

// Models
import { BoardSize } from '../../../models/customization.model';

type Props = {
  size: BoardSize;
};

/** The cards of a board, as small tiles (landscape layout). */
export const BoardPreview = ({ size }: Props) => (
  <div
    data-testid="board-preview"
    className="grid gap-1"
    // Tiles of the same size whatever the board (up to a width of 220px).
    style={{ gridTemplateColumns: `repeat(${size.columns}, 1fr)`, width: `min(100%, 220px, ${size.columns * 30}px)` }}
    role="img"
    aria-label={`${size.columns} columns by ${size.rows} rows: ${size.columns * size.rows} cards`}
  >
    {Array.from({ length: size.columns * size.rows }, (_, i) => (
      <div key={i} className="aspect-square rounded-sm border-2 border-primary bg-tertiary" />
    ))}
  </div>
);

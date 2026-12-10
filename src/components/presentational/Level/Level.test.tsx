import { describe, it, expect } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';

import { Level } from './Level';

const tiles = () => [...screen.getByRole('button').querySelectorAll<HTMLElement>('.aspect-square')];

describe('Level', () => {
  it('should preview the board with 40px tiles', () => {
    render(<Level level={{ name: 'easy', verticalCards: 6, horizontalCards: 5 }} onClick={() => {}} />);

    expect(tiles()).toHaveLength(30);
    expect(tiles()[0].style).toMatchObject({ minHeight: '40px', borderWidth: '' });
  });

  it('should use smaller tiles for big boards, so the preview stays within 240px', () => {
    render(<Level level={{ name: 'huge', verticalCards: 12, horizontalCards: 10 }} onClick={() => {}} />);

    expect(tiles()).toHaveLength(120);
    // (Inline style: jsdom does not compute borders.)
    expect(tiles()[0].style).toMatchObject({ minHeight: '20px', borderWidth: '2px' });
  });
});

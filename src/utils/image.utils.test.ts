import { describe, it, expect, vi, beforeEach } from 'vitest';

import { decodeImage } from './image.decoder';
import { formatBytes, prepareImage } from './image.utils';

// jsdom cannot decode images: the browser-only part is replaced.
vi.mock('./image.decoder', () => ({ decodeImage: vi.fn() }));

const file = (name: string, type: string, bytes = 100) => new File([new Uint8Array(bytes)], name, { type });

describe('image utils', () => {
  beforeEach(() => {
    vi.mocked(decodeImage).mockReset().mockResolvedValue({ width: 1600, height: 900, still: () => 'data:image/png;base64,STILL' });
  });

  it('should format sizes', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(2_500_000)).toBe('2.4 MB');
  });

  it('should prepare an image: data URL, size in pixels and in bytes', async () => {
    const result = await prepareImage(file('meadow.png', 'image/png'));

    expect(result).toEqual({ ok: true, image: {
      dataUrl: expect.stringMatching(/^data:image\/png;base64,/), name: 'meadow.png', mimeType: 'image/png', width: 1600, height: 900, size: 100,
    } });
  });

  it('should keep a still first frame of a GIF, for when the animations are paused', async () => {
    const result = await prepareImage(file('dots.gif', 'image/gif'));

    expect(result.ok && result.image.stillDataUrl).toBe('data:image/png;base64,STILL');
  });

  it.each([
    ['an unsupported type', file('drawing.svg', 'image/svg+xml'), 'Choose a PNG, JPEG, WebP or GIF image.'],
    ['a text file', file('notes.txt', 'text/plain'), 'Choose a PNG, JPEG, WebP or GIF image.'],
    ['a too big file', file('huge.jpg', 'image/jpeg', 9 * 1024 * 1024), 'The image is too big (9.0 MB): 8.0 MB at most.'],
  ])('should refuse %s', async (_, input, error) => {
    expect(await prepareImage(input)).toEqual({ ok: false, error });
    expect(decodeImage).not.toHaveBeenCalled();
  });

  it('should refuse a file the browser cannot decode', async () => {
    vi.mocked(decodeImage).mockRejectedValue(new Error('EncodingError'));

    expect(await prepareImage(file('broken.png', 'image/png'))).toEqual({ ok: false, error: 'This file could not be read as an image.' });
  });
});

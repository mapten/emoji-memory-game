/**
 * Browser-only part of the image preparation (kept apart so tests can replace it: jsdom cannot decode images).
 */

export interface DecodedImage {
  width: number;
  height: number;
  /** Draws the image (its first frame for a GIF) as a PNG data URL, its longest side at most `maxSide`. */
  still: (maxSide: number) => string;
}

/** Decodes an image given as a data URL. Rejects when the browser cannot read it. */
export const decodeImage = async (dataUrl: string): Promise<DecodedImage> => {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();

  return {
    width: image.naturalWidth,
    height: image.naturalHeight,
    still: (maxSide) => {
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/png');
    },
  };
};

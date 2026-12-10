// Configuration
import { backgroundImageConfiguration } from '../configuration/customization.configuration';
// Models
import { PreparedImage } from '../models/customization.model';
// Utils
import { decodeImage } from './image.decoder';

/** e.g. 1536 -> "1.5 KB", 2_500_000 -> "2.4 MB". */
export const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const readAsDataUrl = (file: File): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as string);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

/**
 * Checks an image file chosen by the player and turns it into an image to store: data URL, size in pixels,
 * and for a GIF, a still first frame (shown when the animations are paused).
 */
export const prepareImage = async (file: File): Promise<{ ok: true; image: PreparedImage } | { ok: false; error: string }> => {
  const { types, maxBytes, stillMaxSide } = backgroundImageConfiguration;
  if (!types.includes(file.type)) return { ok: false, error: 'Choose a PNG, JPEG, WebP or GIF image.' };
  if (file.size > maxBytes) {
    return { ok: false, error: `The image is too big (${formatBytes(file.size)}): ${formatBytes(maxBytes)} at most.` };
  }

  try {
    const dataUrl = await readAsDataUrl(file);
    const decoded = await decodeImage(dataUrl);
    const image: PreparedImage = {
      dataUrl,
      name: file.name,
      mimeType: file.type,
      width: decoded.width,
      height: decoded.height,
      size: file.size,
    };
    if (file.type === 'image/gif') image.stillDataUrl = decoded.still(stillMaxSide);
    return { ok: true, image };
  } catch {
    return { ok: false, error: 'This file could not be read as an image.' };
  }
};

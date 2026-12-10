import { useCallback, useSyncExternalStore } from 'react';

// Database
import { CustomizationsRepository, customizations } from '../database/customizations.repository';
// Models
import { StoredImage } from '../models/customization.model';

/** An image uploaded by the player (`null` when there is none). Re-renders when the images change. */
export const useImage = (imageId: string | undefined, repository: CustomizationsRepository = customizations): StoredImage | null => {
  const getSnapshot = useCallback(() => (imageId ? repository.getImage(imageId) : null), [imageId, repository]);
  return useSyncExternalStore(repository.subscribeImages, getSnapshot);
};

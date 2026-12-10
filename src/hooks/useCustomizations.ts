import { useSyncExternalStore } from 'react';

// Database
import { CustomizationsRepository, customizations as appCustomizations } from '../database/customizations.repository';
// Models
import { Customizations } from '../models/customization.model';

/** The player's customizations. The component re-renders when they change. */
export const useCustomizations = (repository: CustomizationsRepository = appCustomizations): Customizations =>
  useSyncExternalStore(repository.subscribe, repository.get);

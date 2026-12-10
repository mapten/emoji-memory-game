import { ReactNode } from 'react';

type Props = {
  children: ReactNode;
};

/** Reminds that the configuration data lives in the in-memory database (lost when the page is reloaded). */
export const MemoryNotice = ({ children }: Props) => (
  <p data-testid="memory-notice" className="text-sm text-gray-600">
    <span aria-hidden="true">💾 </span>{children}
  </p>
);

export const CUSTOMIZATION_MEMORY_NOTICE = 'Changes apply right away and are kept in memory while the game is open: '
  + 'reloading or closing the page deletes your themes and brings back the original ones.';

import { ComponentType } from 'react';

/** A section of the configuration page (see src/components/containers/Configuration/configurationSections.ts). */
export interface ConfigurationSection {
  /** Used in the URL: /configuration/<id>. */
  id: string;
  title: string;
  /** Emoji shown in the menu and the title. */
  icon: string;
  /** One sentence under the title. */
  description: string;
  /** Content of the section. */
  component: ComponentType;
}

import { CSSProperties } from 'react';

// Styles
import './ThemePreview.css';

// Models
import { Theme } from '../../../models/theme.model';

type Props = {
  theme: Theme;
};

/**
 * Small mock-up of the game in the colours of a theme. The colours are set as CSS variables on the preview only,
 * so any theme can be previewed without changing the rest of the page.
 */
export const ThemePreview = ({ theme }: Props) => {
  const variables = Object.fromEntries(
    Object.entries(theme.colors).map(([role, hex]) => [`--color-${role}`, hex]),
  ) as CSSProperties;

  return (
    <div data-testid="theme-preview" style={variables} className="overflow-hidden rounded-2xl border-2 border-primary/20"
      aria-label={`Preview of the ${theme.name} colours`} role="img">
      <div className="plain-background-preview flex flex-col gap-3 p-4">
        <div className="rounded-2xl bg-[rgba(255,255,255,0.9)] p-4 flex flex-col gap-3">
          <div className="text-2xl text-primary">👋 Welcome!</div>
          {theme.kind !== 'season' && (
            <div className="self-end -rotate-12 border-4 border-stamp px-2 font-bold uppercase text-stamp">{theme.icon} {theme.name} Edition</div>
          )}
          <div className="flex flex-wrap gap-2 text-white">
            <span className="rounded-xl bg-quaternary px-3 py-2 shadow-md">Start game 🚀</span>
            <span className="rounded-xl bg-secondary px-3 py-2 shadow-md">🔄 Restart</span>
            <span className="rounded-xl bg-tertiary px-3 py-2 shadow-md">🔍 Solution</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border-4 border-primary bg-tertiary">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-2xl">{theme.icon}</span>
            </div>
            <div className="flex-1 text-lg">
              <div className="flex justify-between"><span className="text-primary">⏱️ Time left:</span><span className="text-quaternary">42</span></div>
              <div className="flex justify-between"><span className="text-primary">👣 Moves:</span><span className="text-quaternary">7</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

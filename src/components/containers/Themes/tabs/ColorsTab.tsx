// Configuration
import { colorRoles } from '../../../../configuration/customization.configuration';
// Database
import { customizations as repository } from '../../../../database/customizations.repository';
// Models
import { ColorRole, ResolvedTheme } from '../../../../models/customization.model';
// Utils
import { baseThemeOf, contrastRatio } from '../../../../utils/customization.utils';
// Components
import { Button } from '../../../ui/Button/Button';
import { HexColorInput } from '../../../ui/HexColorInput/HexColorInput';
import { ThemePreview } from '../../../presentational/ThemePreview/ThemePreview';

/** Colours shown behind white text (buttons): warn when white text becomes hard to read on them. */
const WHITE_TEXT_ROLES: ColorRole[] = ['secondary', 'quaternary'];
const MIN_CONTRAST = 3; // WCAG AA for large text (the buttons)

/** Theme editor tab: the six colours of the theme, with a preview. */
export const ColorsTab = ({ theme }: { theme: ResolvedTheme }) => {
  const defaults = baseThemeOf(theme.basedOn).colors;
  const changed = (role: ColorRole) => theme.colors[role].toLowerCase() !== defaults[role].toLowerCase();
  const anyChange = colorRoles.some(({ role }) => changed(role));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
      <ul className="flex flex-col divide-y divide-gray-200 rounded-2xl border-2 border-primary/20 bg-white">
        {colorRoles.map(({ role, label, description }) => {
          const hex = theme.colors[role];
          const lowContrast = WHITE_TEXT_ROLES.includes(role) && contrastRatio('#FFFFFF', hex) < MIN_CONTRAST;
          return (
            <li key={role} data-testid={`color-${role}`} className="flex flex-wrap items-center gap-3 p-3">
              <input
                type="color"
                aria-label={`${label} colour`}
                value={hex.toLowerCase()}
                onChange={(event) => repository.setColor(theme.id, role, event.target.value)}
                className="h-11 w-14 cursor-pointer rounded-lg border-2 border-gray-300 bg-white p-0.5"
              />
              <div className="min-w-40 flex-1">
                <div className="font-bold text-primary">
                  {label}
                  {changed(role) && <span className="ml-2 rounded-full bg-quaternary/15 px-2 text-xs font-normal text-quaternary">changed</span>}
                </div>
                <div className="text-sm text-gray-600">{description}</div>
                {lowContrast && <div className="text-sm text-outcome-lost">⚠️ White text is hard to read on this colour.</div>}
              </div>
              <HexColorInput value={hex} label={`${label} colour code`} onCommit={(next) => repository.setColor(theme.id, role, next)} />
              <button
                onClick={() => repository.resetColors(theme.id, role)}
                disabled={!changed(role)}
                aria-label={`Reset the ${label.toLowerCase()} colour`}
                title={`Default: ${defaults[role]}`}
                className="rounded-lg px-2 py-1 text-quaternary hover:bg-quaternary/15 disabled:invisible"
              >
                ↺
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col gap-3">
        <ThemePreview theme={theme} />
        <Button onClick={() => repository.resetColors(theme.id)} disabled={!anyChange}
          className="bg-secondary text-base py-2 disabled:opacity-50 disabled:pointer-events-none">
          ↺ Reset the colours
        </Button>
      </div>
    </div>
  );
};

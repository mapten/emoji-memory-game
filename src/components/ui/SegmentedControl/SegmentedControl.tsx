import { useId } from 'react';

export interface SegmentedControlOption<T extends string> {
  value: T;
  label: string;
}

type Props<T extends string> = {
  /** Accessible name of the group (e.g. "Level"). Shown before the options. */
  label: string;
  options: SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

/**
 * A row of mutually exclusive options. Built on native radio buttons, so the keyboard works as expected
 * (Tab to reach the group, arrow keys to change the option).
 */
export const SegmentedControl = <T extends string>({ label, options, value, onChange }: Props<T>) => {
  const name = useId();

  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="sr-only">{label}</legend>
      <span className="text-primary font-bold" aria-hidden="true">{label}:</span>
      <div className="inline-flex flex-wrap rounded-xl border-2 border-quaternary overflow-hidden">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            {/* `peer-checked:hover:` keeps the selected option solid under the mouse (plain `hover:` would win over `peer-checked:`). */}
            <span className="block px-3 py-1.5 text-quaternary transition-colors hover:bg-quaternary/15
              peer-checked:bg-quaternary peer-checked:hover:bg-quaternary peer-checked:text-white
              peer-focus-visible:outline-3 peer-focus-visible:-outline-offset-3 peer-focus-visible:outline-primary">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};

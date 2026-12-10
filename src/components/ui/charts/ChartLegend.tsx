export interface LegendItem {
  id: string;
  label: string;
  /** Text colour class (e.g. `text-outcome-won`): the swatch is drawn with `currentColor`. */
  colorClassName: string;
  /** Optional figure shown after the label. */
  value?: string;
}

type Props = {
  items: LegendItem[];
};

export const ChartLegend = ({ items }: Props) => (
  <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-gray-700">
    {items.map((item) => (
      <li key={item.id} className="flex items-center gap-1.5">
        <span className={`inline-block h-3 w-3 rounded-sm bg-current ${item.colorClassName}`} aria-hidden="true" />
        <span>{item.label}</span>
        {item.value !== undefined && <span className="font-bold text-gray-800">{item.value}</span>}
      </li>
    ))}
  </ul>
);

import { ReactNode } from 'react';

type Props = {
  title: string;
  /** Short explanation under the title. */
  subtitle?: string;
  children: ReactNode;
};

/** Card around a chart: title, optional subtitle, then the chart and its legend. */
export const ChartFrame = ({ title, subtitle, children }: Props) => (
  <figure className="flex flex-col gap-3 rounded-2xl border-2 border-primary/20 bg-white p-4 min-w-0">
    <figcaption>
      <div className="text-lg font-bold text-primary">{title}</div>
      {subtitle && <div className="text-sm text-gray-600">{subtitle}</div>}
    </figcaption>
    {children}
  </figure>
);

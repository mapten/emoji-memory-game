// Components
import { ChartFrame } from './ChartFrame';
import { ChartLegend } from './ChartLegend';
// Utils
import { niceScale } from './scale';

export interface BarSeries {
  id: string;
  label: string;
  /** Text colour class (e.g. `text-outcome-won`): the bars are drawn with `currentColor`. */
  colorClassName: string;
}

export interface BarDatum {
  /** Label under the bar. */
  label: string;
  /** Value of each series (by series id), stacked from the bottom in the order of `series`. */
  values: Record<string, number>;
}

type Props = {
  title: string;
  subtitle?: string;
  series: BarSeries[];
  data: BarDatum[];
};

// Small drawing: the chart is scaled up to its container, so the texts stay readable.
const WIDTH = 280;
const HEIGHT = 170;
const MARGIN = { top: 10, right: 6, bottom: 24, left: 26 };
const PLOT_WIDTH = WIDTH - MARGIN.left - MARGIN.right;
const PLOT_HEIGHT = HEIGHT - MARGIN.top - MARGIN.bottom;

/** Vertical bars, one per datum, with the series stacked on top of each other (for counts). */
export const BarChart = ({ title, subtitle, series, data }: Props) => {
  const totals = data.map((datum) => series.reduce((sum, s) => sum + (datum.values[s.id] ?? 0), 0));
  const scale = niceScale(Math.max(0, ...totals), { integer: true });
  const y = (value: number) => MARGIN.top + PLOT_HEIGHT - (value / scale.max) * PLOT_HEIGHT;
  const band = data.length === 0 ? PLOT_WIDTH : PLOT_WIDTH / data.length;
  const barWidth = Math.min(band * 0.6, 28);

  const summary = data.map((datum, i) =>
    `${datum.label}: ${totals[i]}` + (totals[i] === 0 ? '' : ` (${series.map((s) => `${datum.values[s.id] ?? 0} ${s.label}`).join(', ')})`),
  ).join('; ');

  return (
    <ChartFrame title={title} subtitle={subtitle}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label={`${title}. ${summary}`}>
        {scale.ticks.map((tick) => (
          <g key={tick}>
            <line x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(tick)} y2={y(tick)} className="stroke-gray-300" strokeDasharray={tick === 0 ? undefined : '3 3'} />
            <text x={MARGIN.left - 6} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-gray-600 text-[12px]">{tick}</text>
          </g>
        ))}
        {data.map((datum, i) => {
          const x = MARGIN.left + band * i + (band - barWidth) / 2;
          let stacked = 0;
          return (
            <g key={datum.label} data-testid="bar">
              {series.map((s) => {
                const value = datum.values[s.id] ?? 0;
                if (value <= 0) return null;
                const top = y(stacked + value);
                const height = y(stacked) - top;
                stacked += value;
                return (
                  <rect key={s.id} x={x} y={top} width={barWidth} height={height} rx="2" fill="currentColor" className={s.colorClassName}>
                    <title>{`${datum.label} – ${s.label}: ${value}`}</title>
                  </rect>
                );
              })}
              <text x={x + barWidth / 2} y={HEIGHT - 6} textAnchor="middle" className="fill-gray-600 text-[12px]">{datum.label}</text>
            </g>
          );
        })}
      </svg>
      <ChartLegend items={series.map(({ id, label, colorClassName }) => ({ id, label, colorClassName }))} />
    </ChartFrame>
  );
};

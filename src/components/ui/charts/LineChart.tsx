// Components
import { ChartFrame } from './ChartFrame';
import { ChartLegend } from './ChartLegend';
// Utils
import { niceScale } from './scale';

export interface LinePoint {
  value: number;
  /** Shown in the tooltip of the point (e.g. the date of the game). */
  label: string;
}

type Props = {
  title: string;
  subtitle?: string;
  points: LinePoint[];
  /** Name of the values, for the legend and the screen reader summary (e.g. "Time to win"). */
  valueLabel: string;
  /** Formats a value for tooltips and the summary (e.g. 23.4 -> "23.4 s"). */
  formatValue: (value: number) => string;
  /** Formats the values of the axis (defaults to the number itself). */
  formatTick?: (value: number) => string;
  /** Text colour class of the line (e.g. `text-quaternary`). */
  colorClassName: string;
  /** Draws a dashed line at the average. */
  showAverage?: boolean;
};

// Small drawing: the chart is scaled up to its container, so the texts stay readable.
const WIDTH = 280;
const HEIGHT = 170;
const MARGIN = { top: 12, right: 10, bottom: 12, left: 36 };
const PLOT_WIDTH = WIDTH - MARGIN.left - MARGIN.right;
const PLOT_HEIGHT = HEIGHT - MARGIN.top - MARGIN.bottom;

/** Evolution of a value, oldest point on the left. */
export const LineChart = ({ title, subtitle, points, valueLabel, formatValue, formatTick = String, colorClassName, showAverage = false }: Props) => {
  const scale = niceScale(Math.max(0, ...points.map((point) => point.value)));
  const x = (index: number) => MARGIN.left + (points.length <= 1 ? PLOT_WIDTH / 2 : (index / (points.length - 1)) * PLOT_WIDTH);
  const y = (value: number) => MARGIN.top + PLOT_HEIGHT - (value / scale.max) * PLOT_HEIGHT;

  const average = points.length === 0 ? null : points.reduce((sum, point) => sum + point.value, 0) / points.length;
  const path = points.map((point, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(point.value)}`).join(' ');

  const summary = points.length === 0
    ? 'No data'
    : `${points.length} values, from ${formatValue(points[0].value)} to ${formatValue(points[points.length - 1].value)}` +
      (average === null ? '' : `, average ${formatValue(average)}`);

  return (
    <ChartFrame title={title} subtitle={subtitle}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label={`${title}. ${summary}`}>
        {scale.ticks.map((tick) => (
          <g key={tick}>
            <line x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(tick)} y2={y(tick)} className="stroke-gray-300" strokeDasharray={tick === 0 ? undefined : '3 3'} />
            <text x={MARGIN.left - 6} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-gray-600 text-[12px]">{formatTick(tick)}</text>
          </g>
        ))}
        {showAverage && average !== null && points.length > 1 && (
          <line data-testid="line-chart-average" x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(average)} y2={y(average)}
            className="stroke-gray-600" strokeWidth="1.5" strokeDasharray="6 4" />
        )}
        <g className={colorClassName}>
          {points.length > 1 && <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
          {points.map((point, i) => (
            <circle key={i} data-testid="line-chart-point" cx={x(i)} cy={y(point.value)} r="4" fill="currentColor" className="stroke-white" strokeWidth="1.5">
              <title>{`${point.label}: ${formatValue(point.value)}`}</title>
            </circle>
          ))}
        </g>
      </svg>
      <ChartLegend items={[
        { id: 'value', label: valueLabel, colorClassName },
        ...(showAverage && average !== null && points.length > 1
          ? [{ id: 'average', label: 'Average', colorClassName: 'text-gray-600', value: formatValue(average) }]
          : []),
      ]} />
    </ChartFrame>
  );
};

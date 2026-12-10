// Components
import { ChartFrame } from './ChartFrame';
import { ChartLegend } from './ChartLegend';

export interface DonutSegment {
  id: string;
  label: string;
  value: number;
  /** Text colour class (e.g. `text-outcome-won`): the arc is drawn with `currentColor`. */
  colorClassName: string;
}

type Props = {
  title: string;
  subtitle?: string;
  segments: DonutSegment[];
  /** Big figure in the hole (e.g. "67%"). */
  centerValue: string;
  centerLabel: string;
};

const RADIUS = 40;
const STROKE = 16;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Share of each segment in a ring, with the figures in the legend. */
export const DonutChart = ({ title, subtitle, segments, centerValue, centerLabel }: Props) => {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const percent = (value: number) => (total === 0 ? 0 : Math.round((value / total) * 100));

  let offset = 0;
  const arcs = segments.filter((segment) => segment.value > 0).map((segment) => {
    const length = (segment.value / total) * CIRCUMFERENCE;
    const arc = { ...segment, length, offset };
    offset += length;
    return arc;
  });

  const summary = segments.map((segment) => `${segment.label}: ${segment.value} (${percent(segment.value)}%)`).join(', ');

  return (
    <ChartFrame title={title} subtitle={subtitle}>
      <svg viewBox="0 0 120 120" className="mx-auto w-full max-w-[200px]" role="img" aria-label={`${title}. ${centerLabel}: ${centerValue}. ${summary}`}>
        <g transform="rotate(-90 60 60)">
          <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-gray-200" />
          {arcs.map((arc) => (
            <circle
              key={arc.id}
              data-testid={`donut-segment-${arc.id}`}
              cx="60" cy="60" r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth={STROKE}
              strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
              strokeDashoffset={-arc.offset}
              className={arc.colorClassName}
            >
              <title>{`${arc.label}: ${arc.value} (${percent(arc.value)}%)`}</title>
            </circle>
          ))}
        </g>
        <text x="60" y="60" textAnchor="middle" className="fill-primary text-[22px] font-bold">{centerValue}</text>
        <text x="60" y="76" textAnchor="middle" className="fill-gray-600 text-[9px]">{centerLabel}</text>
      </svg>
      <ChartLegend items={segments.map((segment) => ({
        id: segment.id,
        label: segment.label,
        colorClassName: segment.colorClassName,
        value: `${segment.value} (${percent(segment.value)}%)`,
      }))} />
    </ChartFrame>
  );
};

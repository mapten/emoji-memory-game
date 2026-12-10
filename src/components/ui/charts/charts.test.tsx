import { describe, it, expect } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';

import { niceScale } from './scale';
import { DonutChart } from './DonutChart';
import { BarChart } from './BarChart';
import { LineChart } from './LineChart';

describe('niceScale', () => {
  it.each([
    [4, { integer: true }, [0, 1, 2, 3, 4]],
    [7, { integer: true }, [0, 2, 4, 6, 8]],
    [1, { integer: true }, [0, 1]],
    [0, { integer: true }, [0, 1]],
    [42.3, {}, [0, 20, 40, 60]],
    [60, {}, [0, 20, 40, 60]],
    [0.7, {}, [0, 0.2, 0.4, 0.6, 0.8]],
  ])('should make round ticks for a maximum of %s', (max, options, ticks) => {
    const scale = niceScale(max, options);

    expect(scale.ticks).toEqual(ticks);
    expect(scale.max).toBe(ticks[ticks.length - 1]);
  });

  it('should fall back to a 0-1 scale for invalid maximums', () => {
    expect(niceScale(Number.NaN).max).toBe(1);
    expect(niceScale(-5).max).toBe(1);
  });
});

describe('DonutChart', () => {
  const segments = [
    { id: 'won', label: 'Won', value: 3, colorClassName: 'text-outcome-won' },
    { id: 'lost', label: 'Time up', value: 1, colorClassName: 'text-outcome-lost' },
    { id: 'gave-up', label: 'Gave up', value: 0, colorClassName: 'text-outcome-gave-up' },
  ];

  it('should draw one arc per non-empty segment, proportional to its value', () => {
    render(<DonutChart title="Results" segments={segments} centerValue="75%" centerLabel="won" />);

    const won = screen.getByTestId('donut-segment-won');
    const lost = screen.getByTestId('donut-segment-lost');
    const [wonLength, wonGap] = won.getAttribute('stroke-dasharray')!.split(' ').map(Number);
    const [lostLength] = lost.getAttribute('stroke-dasharray')!.split(' ').map(Number);

    expect(wonLength / (wonLength + wonGap)).toBeCloseTo(0.75);
    expect(wonLength / lostLength).toBeCloseTo(3);
    // The second arc starts where the first one ends.
    expect(Number(lost.getAttribute('stroke-dashoffset'))).toBeCloseTo(-wonLength);
    expect(screen.queryByTestId('donut-segment-gave-up')).not.toBeInTheDocument();
  });

  it('should describe the figures for screen readers and in the legend', () => {
    render(<DonutChart title="Results" segments={segments} centerValue="75%" centerLabel="won" />);

    expect(screen.getByRole('img')).toHaveAccessibleName('Results. won: 75%. Won: 3 (75%), Time up: 1 (25%), Gave up: 0 (0%)');
    expect(screen.getByText('3 (75%)')).toBeInTheDocument();
    expect(screen.getByText('0 (0%)')).toBeInTheDocument();
  });

  it('should draw an empty ring when every value is 0', () => {
    render(<DonutChart title="Results" segments={segments.map((s) => ({ ...s, value: 0 }))} centerValue="–" centerLabel="won" />);

    expect(screen.queryByTestId(/donut-segment/)).not.toBeInTheDocument();
  });
});

describe('BarChart', () => {
  const series = [
    { id: 'won', label: 'Won', colorClassName: 'text-outcome-won' },
    { id: 'lost', label: 'Time up', colorClassName: 'text-outcome-lost' },
  ];

  it('should draw one stacked bar per datum', () => {
    const { container } = render(<BarChart title="Activity" series={series} data={[
      { label: 'Mon', values: { won: 2, lost: 1 } },
      { label: 'Tue', values: { won: 0, lost: 0 } },
      { label: 'Today', values: { won: 1 } },
    ]} />);

    const bars = screen.getAllByTestId('bar');
    expect(bars).toHaveLength(3);
    expect(bars[0].querySelectorAll('rect')).toHaveLength(2);
    expect(bars[1].querySelectorAll('rect')).toHaveLength(0);
    expect(bars[2].querySelectorAll('rect')).toHaveLength(1);

    // Stacked: the "Time up" part sits on top of the "Won" part, with half its height.
    const [won, lost] = [...bars[0].querySelectorAll('rect')].map((rect) => ({
      y: Number(rect.getAttribute('y')), height: Number(rect.getAttribute('height')),
    }));
    expect(lost.y + lost.height).toBeCloseTo(won.y);
    expect(won.height / lost.height).toBeCloseTo(2);

    expect(container.querySelector('title')).toHaveTextContent('Mon – Won: 2');
  });

  it('should summarize the bars for screen readers', () => {
    render(<BarChart title="Activity" series={series} data={[
      { label: 'Mon', values: { won: 2, lost: 1 } },
      { label: 'Tue', values: {} },
    ]} />);

    expect(screen.getByRole('img')).toHaveAccessibleName('Activity. Mon: 3 (2 Won, 1 Time up); Tue: 0');
  });
});

describe('LineChart', () => {
  const props = {
    title: 'Progress',
    valueLabel: 'Time to win',
    formatValue: (v: number) => `${v} s`,
    colorClassName: 'text-quaternary',
  };

  it('should draw a point per value, lower values lower on the chart', () => {
    render(<LineChart {...props} points={[{ value: 40, label: 'first' }, { value: 20, label: 'second' }]} />);

    const [first, second] = screen.getAllByTestId('line-chart-point');
    expect(Number(first.getAttribute('cy'))).toBeLessThan(Number(second.getAttribute('cy')));
    expect(Number(first.getAttribute('cx'))).toBeLessThan(Number(second.getAttribute('cx')));
    expect(first).toHaveTextContent('first: 40 s');
  });

  it('should show the average on demand', () => {
    const { rerender } = render(<LineChart {...props} points={[{ value: 40, label: 'a' }, { value: 20, label: 'b' }]} />);
    expect(screen.queryByTestId('line-chart-average')).not.toBeInTheDocument();

    rerender(<LineChart {...props} showAverage points={[{ value: 40, label: 'a' }, { value: 20, label: 'b' }]} />);

    expect(screen.getByTestId('line-chart-average')).toBeInTheDocument();
    expect(screen.getByText('30 s')).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAccessibleName('Progress. 2 values, from 40 s to 20 s, average 30 s');
  });

  it('should handle a single point', () => {
    render(<LineChart {...props} showAverage points={[{ value: 25, label: 'only' }]} />);

    expect(screen.getAllByTestId('line-chart-point')).toHaveLength(1);
    expect(screen.queryByTestId('line-chart-average')).not.toBeInTheDocument();
  });
});

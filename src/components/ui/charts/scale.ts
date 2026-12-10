export interface Scale {
  /** Top of the axis (a "nice" number at or above the largest value). */
  max: number;
  /** Values of the grid lines, from 0 to `max`. */
  ticks: number[];
}

/**
 * Y axis starting at 0, with round steps (1, 2 or 5 times a power of ten) and at most about `tickCount` steps.
 * `integer`: steps are at least 1 (for counts).
 */
export const niceScale = (maxValue: number, { tickCount = 4, integer = false } = {}): Scale => {
  const safeMax = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 1;
  const rawStep = safeMax / tickCount;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const residual = rawStep / magnitude;
  const niceStep = (residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 5 ? 5 : 10) * magnitude;
  const step = integer ? Math.max(1, Math.round(niceStep)) : niceStep;
  const steps = Math.ceil(safeMax / step - 1e-9);

  // Rounded to avoid floating point noise such as 0.30000000000000004.
  const ticks = Array.from({ length: steps + 1 }, (_, i) => Number((i * step).toPrecision(12)));
  return { max: ticks[ticks.length - 1], ticks };
};

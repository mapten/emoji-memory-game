// Models
import { GameOutcome } from '../models/gameRecord.model';

/**
 * How each game outcome is shown in the statistics.
 * Their colours are the same in every theme (green = won, red = time up, grey = gave up), so the charts stay readable:
 * they are defined in src/index.css (`--color-outcome-*`).
 */
export const outcomeDisplay: Record<GameOutcome, { label: string; icon: string; textClassName: string; badgeClassName: string }> = {
  'won': { label: 'Won', icon: '🏆', textClassName: 'text-outcome-won', badgeClassName: 'bg-outcome-won' },
  'lost': { label: 'Time up', icon: '⌛', textClassName: 'text-outcome-lost', badgeClassName: 'bg-outcome-lost' },
  'gave-up': { label: 'Gave up', icon: '🏳️', textClassName: 'text-outcome-gave-up', badgeClassName: 'bg-outcome-gave-up' },
};

/** Order in which outcomes are listed in the charts and legends. */
export const outcomeOrder: readonly GameOutcome[] = ['won', 'lost', 'gave-up'];

export const statisticsConfiguration = {
  /** Days shown in the activity chart (today included). */
  activityDays: 7,
  /** Won games shown in the progress chart. */
  progressGames: 20,
  /** Games listed in the "Latest games" table before "Show all". */
  latestGames: 10,
};

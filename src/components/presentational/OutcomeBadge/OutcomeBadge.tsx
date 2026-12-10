// Configuration
import { outcomeDisplay } from '../../../configuration/statistics.configuration';
// Models
import { GameOutcome } from '../../../models/gameRecord.model';

type Props = {
  outcome: GameOutcome;
};

export const OutcomeBadge = ({ outcome }: Props) => {
  const { icon, label, badgeClassName } = outcomeDisplay[outcome];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-sm font-bold text-white ${badgeClassName}`}>
      <span aria-hidden="true">{icon}</span>{label}
    </span>
  );
};

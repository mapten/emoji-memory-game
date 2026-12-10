// Models
import { GameRecord } from '../../../models/gameRecord.model';
// Utils
import { formatDuration } from '../../../utils/statistics.utils';
// Components
import { OutcomeBadge } from '../OutcomeBadge/OutcomeBadge';

type Props = {
  /** Games to list, in display order. */
  games: GameRecord[];
  /** Icon and name of the theme a game was played with (it may have been renamed or deleted since). */
  describeTheme: (themeId: GameRecord['themeId']) => { icon: string; name: string };
};

const th = 'px-3 py-2 font-bold text-primary whitespace-nowrap';
const td = 'px-3 py-2 whitespace-nowrap';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const LatestGamesTable = ({ games, describeTheme }: Props) => (
  <div className="overflow-x-auto rounded-2xl border-2 border-primary/20 bg-white">
    <table className="w-full text-left">
      <caption className="sr-only">Latest games</caption>
      <thead className="bg-primary/10">
        <tr>
          <th scope="col" className={th}>Date</th>
          <th scope="col" className={th}>Level</th>
          <th scope="col" className={th}>Theme</th>
          <th scope="col" className={th}>Result</th>
          <th scope="col" className={`${th} text-right`}>Pairs</th>
          <th scope="col" className={`${th} text-right`}>Moves</th>
          <th scope="col" className={`${th} text-right`}>Time</th>
        </tr>
      </thead>
      <tbody>
        {games.map((game) => {
          const theme = describeTheme(game.themeId);
          return (
            <tr key={game.id} data-testid="latest-game-row" className="border-t border-gray-200 text-gray-800">
              <td className={td}><time dateTime={new Date(game.finishedAt).toISOString()}>{dateFormat.format(game.finishedAt)}</time></td>
              <td className={`${td} capitalize`}>{game.level}</td>
              <td className={td}><span aria-hidden="true">{theme.icon} </span>{theme.name}</td>
              <td className={td}><OutcomeBadge outcome={game.outcome} /></td>
              <td className={`${td} text-right`}>{game.pairsFound}/{game.totalPairs}</td>
              <td className={`${td} text-right`}>{game.moves}</td>
              <td className={`${td} text-right`}>{formatDuration(game.durationMs)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

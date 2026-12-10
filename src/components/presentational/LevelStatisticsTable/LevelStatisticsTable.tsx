// Utils
import { LevelStatistics, formatAverage, formatDuration, formatPercent } from '../../../utils/statistics.utils';

type Props = {
  rows: LevelStatistics[];
};

const th = 'px-3 py-2 font-bold text-primary whitespace-nowrap';
const td = 'px-3 py-2 whitespace-nowrap';

/** Results per difficulty level. Times and moves are averaged over won games only. */
export const LevelStatisticsTable = ({ rows }: Props) => (
  <div className="overflow-x-auto rounded-2xl border-2 border-primary/20 bg-white">
    <table className="w-full text-left">
      <caption className="sr-only">Results per level</caption>
      <thead className="bg-primary/10">
        <tr>
          <th scope="col" className={th}>Level</th>
          <th scope="col" className={`${th} text-right`}>Played</th>
          <th scope="col" className={`${th} text-right`}>Won</th>
          <th scope="col" className={`${th} text-right`}>Win rate</th>
          <th scope="col" className={`${th} text-right`}>Best time</th>
          <th scope="col" className={`${th} text-right`}>Avg. time <span className="font-normal">(wins)</span></th>
          <th scope="col" className={`${th} text-right`}>Avg. moves <span className="font-normal">(wins)</span></th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.level} data-testid="level-statistics-row" className="border-t border-gray-200 text-gray-800">
            <th scope="row" className={`${td} font-bold capitalize text-quaternary`}>{row.level}</th>
            <td className={`${td} text-right`}>{row.played}</td>
            <td className={`${td} text-right`}>{row.won}</td>
            <td className={`${td} text-right`}>{formatPercent(row.winRate)}</td>
            <td className={`${td} text-right`}>{formatDuration(row.bestTimeMs)}</td>
            <td className={`${td} text-right`}>{formatDuration(row.averageWinTimeMs)}</td>
            <td className={`${td} text-right`}>{formatAverage(row.averageWinMoves)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

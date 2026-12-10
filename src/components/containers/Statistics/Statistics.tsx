import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Configuration
import { levels } from '../../../configuration/game.configuration';
import { outcomeDisplay, outcomeOrder, statisticsConfiguration } from '../../../configuration/statistics.configuration';
// Database
import { gameHistory } from '../../../database/gameHistory.repository';
// Hooks
import { useGameHistory } from '../../../hooks/useGameHistory';
import { useThemes } from '../../../hooks/useThemes';
// Utils
import {
  dailyActivity, formatAverage, formatDuration, formatPercent, latestGames, recentWins, statisticsByLevel, summarize,
} from '../../../utils/statistics.utils';
// Components
import { Button } from '../../ui/Button/Button';
import { Modal } from '../../ui/Modal/Modal';
import { SegmentedControl } from '../../ui/SegmentedControl/SegmentedControl';
import { BarChart } from '../../ui/charts/BarChart';
import { DonutChart } from '../../ui/charts/DonutChart';
import { LineChart } from '../../ui/charts/LineChart';
import { StatCard } from '../../presentational/StatCard/StatCard';
import { LevelStatisticsTable } from '../../presentational/LevelStatisticsTable/LevelStatisticsTable';
import { LatestGamesTable } from '../../presentational/LatestGamesTable/LatestGamesTable';
import { MemoryNotice } from '../../presentational/MemoryNotice/MemoryNotice';

const ALL_LEVELS = 'all';
/** Shown for the games played with a theme deleted since. */
const DELETED_THEME = { icon: '🗑️', name: 'Deleted theme' };

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const shortDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

const SectionTitle = ({ children }: { children: string }) => (
  <h3 className="text-xl lg:text-2xl text-primary mb-3">{children}</h3>
);

/** Configuration section with the results of the finished games: key figures, charts and tables. */
export const Statistics = () => {
  const navigate = useNavigate();
  const games = useGameHistory();
  const themes = useThemes();
  const [levelFilter, setLevelFilter] = useState<string>(ALL_LEVELS);
  const [showAllGames, setShowAllGames] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);

  const memoryNotice = (
    <MemoryNotice>
      Statistics are kept in memory while the game is open: reloading or closing the page starts them afresh.
      Games restarted or left before the end are not counted.
    </MemoryNotice>
  );

  if (games.length === 0) {
    return (
      <div data-testid="statistics-empty" className="flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-primary/30 p-8 text-center">
        <div className="text-5xl" aria-hidden="true">📭</div>
        <p className="text-xl text-primary">No games played yet.</p>
        <p className="text-gray-700">Finish a game (win it, run out of time or show the solution) to see your statistics here.</p>
        <Button onClick={() => navigate('/select-difficulty')} className="text-lg lg:text-2xl">Start game 🚀</Button>
        {memoryNotice}
      </div>
    );
  }

  const levelNames = levels.map((level) => level.name);
  const filteredGames = levelFilter === ALL_LEVELS ? games : games.filter((game) => game.level === levelFilter);
  const summary = summarize(filteredGames);
  const lastWins = recentWins(filteredGames, statisticsConfiguration.progressGames);
  const activity = dailyActivity(filteredGames, statisticsConfiguration.activityDays);
  const newestFirst = latestGames(filteredGames);
  const listedGames = showAllGames ? newestFirst : newestFirst.slice(0, statisticsConfiguration.latestGames);

  const clearStatistics = () => {
    gameHistory.clear();
    setConfirmingClear(false);
    setLevelFilter(ALL_LEVELS);
    setShowAllGames(false);
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <SegmentedControl
            label="Level"
            value={levelFilter}
            onChange={(value) => {
              setLevelFilter(value);
              setShowAllGames(false);
            }}
            options={[{ value: ALL_LEVELS, label: 'All levels' }, ...levelNames.map((name) => ({ value: name, label: capitalize(name) }))]}
          />
          <Button onClick={() => setConfirmingClear(true)} className="bg-secondary text-base lg:text-lg py-2">🗑️ Clear statistics</Button>
        </div>
        {memoryNotice}
      </div>

      {filteredGames.length === 0 ? (
        <p data-testid="statistics-level-empty" className="rounded-2xl border-2 border-dashed border-primary/30 p-8 text-center text-xl text-primary">
          No games played at the {levelFilter} level yet.
        </p>
      ) : (<>
        <section aria-label="Key figures" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 lg:gap-4">
          <StatCard icon="🎮" label="Games played" value={String(summary.played)}
            hint={outcomeOrder.map((outcome) => `${summary[outcome]} ${outcomeDisplay[outcome].label.toLowerCase()}`).join(' · ')} />
          <StatCard icon="🏆" label="Win rate" value={formatPercent(summary.winRate)} hint={`${summary.won} of ${summary.played} games`} />
          <StatCard icon="⚡" label="Best time" value={formatDuration(summary.fastestWin?.durationMs ?? null)}
            hint={summary.fastestWin ? `${capitalize(summary.fastestWin.level)} · avg. ${formatDuration(summary.averageWinTimeMs)}` : 'Win a game to set it'} />
          <StatCard icon="🎯" label="Fewest moves" value={summary.fewestMovesWin ? String(summary.fewestMovesWin.moves) : '–'}
            hint={summary.fewestMovesWin ? `${capitalize(summary.fewestMovesWin.level)} · avg. ${formatAverage(summary.averageWinMoves)}` : 'Win a game to set it'} />
          <StatCard icon="🔥" label="Win streak" value={String(summary.currentStreak)} hint={`Best: ${summary.bestStreak}`} />
        </section>

        <section aria-label="Charts" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <DonutChart
            title="Results"
            subtitle="How your games ended"
            centerValue={formatPercent(summary.winRate)}
            centerLabel="won"
            segments={outcomeOrder.map((outcome) => ({
              id: outcome,
              label: outcomeDisplay[outcome].label,
              value: summary[outcome],
              colorClassName: outcomeDisplay[outcome].textClassName,
            }))}
          />
          <BarChart
            title="Activity"
            subtitle={`Games per day, last ${statisticsConfiguration.activityDays} days`}
            series={outcomeOrder.map((outcome) => ({
              id: outcome,
              label: outcomeDisplay[outcome].label,
              colorClassName: outcomeDisplay[outcome].textClassName,
            }))}
            data={activity.map((day, i) => ({
              label: i === activity.length - 1 ? 'Today' : weekdayFormat.format(day.date),
              values: { won: day.won, lost: day.lost, 'gave-up': day['gave-up'] },
            }))}
          />
          <div className="md:col-span-2 xl:col-span-1 min-w-0">
            {lastWins.length === 0 ? (
              <div className="flex h-full flex-col gap-3 rounded-2xl border-2 border-primary/20 bg-white p-4">
                <div className="text-lg font-bold text-primary">Progress</div>
                <p className="my-auto text-center text-gray-600">Win a game to follow your times here.</p>
              </div>
            ) : (
              <LineChart
                title="Progress"
                subtitle={`Time to win, last ${lastWins.length === 1 ? 'win' : `${lastWins.length} wins`} (oldest on the left)`}
                valueLabel="Time to win"
                points={lastWins.map((game) => ({
                  value: game.durationMs / 1000,
                  label: `${shortDateFormat.format(game.finishedAt)} · ${capitalize(game.level)} · ${game.moves} moves`,
                }))}
                formatValue={(seconds) => formatDuration(seconds * 1000)}
                formatTick={(seconds) => `${seconds}s`}
                colorClassName="text-quaternary"
                showAverage
              />
            )}
          </div>
        </section>

        <section aria-labelledby="statistics-by-level">
          <div id="statistics-by-level"><SectionTitle>By level</SectionTitle></div>
          <LevelStatisticsTable rows={statisticsByLevel(filteredGames, levelFilter === ALL_LEVELS ? levelNames : [levelFilter])} />
        </section>

        <section aria-labelledby="statistics-latest-games">
          <div id="statistics-latest-games"><SectionTitle>Latest games</SectionTitle></div>
          <LatestGamesTable games={listedGames} describeTheme={(themeId) => themes.find((t) => t.id === themeId) ?? DELETED_THEME} />
          {newestFirst.length > statisticsConfiguration.latestGames && (
            <div className="mt-3 flex justify-center">
              <button
                className="rounded-xl px-4 py-2 text-quaternary underline-offset-4 hover:underline"
                onClick={() => setShowAllGames((showAll) => !showAll)}
                aria-expanded={showAllGames}
              >
                {showAllGames ? 'Show fewer games' : `Show all ${newestFirst.length} games`}
              </button>
            </div>
          )}
        </section>
      </>)}

      {confirmingClear && (
        <Modal onClose={() => setConfirmingClear(false)}>
          <div className="text-3xl lg:text-4xl text-primary pb-4">Clear statistics?</div>
          <p className="text-gray-700 pb-8">The results of all {games.length} finished games will be deleted. This cannot be undone.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button onClick={() => setConfirmingClear(false)} className="text-lg lg:text-xl">Keep them</Button>
            <Button onClick={clearStatistics} className="bg-secondary text-lg lg:text-xl">🗑️ Clear</Button>
          </div>
        </Modal>
      )}
    </div>
  );
};

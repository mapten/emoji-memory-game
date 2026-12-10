import { useNavigate } from 'react-router-dom';
// Hooks
import { useLevels } from '../../../hooks/useLevels';
// Components
import { Level } from '../../presentational/Level/Level';
import { Button } from '../../ui/Button/Button';

export const DifficultyLevelSelector = () => {
  const navigate = useNavigate();
  // Board sizes can be customized (configuration page).
  const levels = useLevels();

  const selectDifficultyHandler = (dificulty: string) => {
    navigate(`/game?difficulty=${dificulty}`);
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center">
      <div className="bg-[rgba(255,255,255,0.9)] p-8 m-8 rounded-3xl">
        {/* In-app way back (to the configuration and statistics, among others): reloading the page would reset the statistics. */}
        <Button onClick={() => navigate('/')} className="text-lg lg:text-2xl mb-6">⬅️ Back to home</Button>
        <h1 className="text-2xl lg:text-6xl text-primary mb-8">
          Select game difficulty:
        </h1>
        <div className="flex flex-col lg:flex-row gap-8">
          {levels.map((level, i) => (
            <div className="grow" key={i}>
              <Level level={level} onClick={() => selectDifficultyHandler(level.name)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
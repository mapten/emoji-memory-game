// Configuration
import { levels } from '../../configuration/game.configuration';
import { themeOrder } from '../../configuration/themes.configuration';
// Models
import { GameOutcome, NewGameRecord } from '../../models/gameRecord.model';
// Utils
import { createRandom } from '../../components/backgrounds/shared/random';

/**
 * Realistic finished games spread over the last week (the same ones on every call: seeded random),
 * for the statistics stories. `count` games, oldest first.
 */
export const sampleGames = (count = 24, now: Date = new Date()): NewGameRecord[] => {
  const random = createRandom(42);
  const dayMs = 24 * 60 * 60 * 1000;
  const start = now.getTime() - 6.5 * dayMs;

  return Array.from({ length: count }, (_, i) => {
    const level = random.pick(levels);
    const totalPairs = (level.horizontalCards * level.verticalCards) / 2;
    // The player gets better over time: more wins, faster.
    const skill = i / count;
    const roll = random.next();
    const outcome: GameOutcome = roll < 0.55 + skill * 0.3 ? 'won' : roll < 0.92 ? 'lost' : 'gave-up';
    const pairsFound = outcome === 'won' ? totalPairs : Math.floor(random.between(0, totalPairs));
    const moves = outcome === 'won' ? Math.round(totalPairs * random.between(1.1, 2.2 - skill * 0.5)) : Math.round(random.between(pairsFound, totalPairs * 2));
    const durationMs = outcome === 'lost' ? 60_000 : Math.round(totalPairs * random.between(2_400, 4_000 - skill * 1_200));

    return {
      finishedAt: Math.round(start + (i / count) * 6.4 * dayMs),
      level: level.name,
      themeId: random.pick(themeOrder),
      outcome,
      moves,
      durationMs: outcome === 'gave-up' ? Math.round(durationMs / 2) : durationMs,
      pairsFound,
      totalPairs,
    };
  });
};

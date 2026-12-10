import { useLocation } from 'react-router-dom';
import { CSSProperties, Fragment, createRef, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

// Configuration
import { gameConfiguration } from '../../../configuration/game.configuration';
// Database
import { gameHistory } from '../../../database/gameHistory.repository';
// Models
import { CardState } from '../../../models/cardState.model';
import { GameOutcome } from '../../../models/gameRecord.model';
import { Level as LevelModel } from '../../../models/level.model';
import { ThemeId } from '../../../models/theme.model';
// Utils
import { getRandomSubarray, shuffleArray } from '../../../utils/array.utils';
import { deckFor } from '../../../utils/customization.utils';
// Hooks
import { useScreenOrientation } from '../../../hooks/useScreenOrientation';
import { useActiveTheme } from '../../../hooks/useActiveTheme';
import { useLevels } from '../../../hooks/useLevels';
// Components
import { Card } from '../../presentational/Card/Card';
import { GamePanel, TimeCounterRefType } from '../../presentational/GamePanel/GamePanel';
import { GameOver } from '../../presentational/GameOver/GameOver';
import { YouWon } from '../../presentational/YouWon/YouWon';
// Styles
import './Game.css';

/** The board being played, to record its result in the game history. */
interface Round {
  level: string;
  themeId: ThemeId;
  totalPairs: number;
  startedAt: number;
  /** Set once the result is recorded: a board is recorded once, whatever happens next. */
  finished: boolean;
}

/**
 * The Game component represents the main game screen.
 * It manages the state of the game, including the cards, moves, remaining pairs, and game over/win status.
 * The component also handles user interactions such as card clicks and game restarts.
 * Each board that ends (won, time up or solution shown) is recorded in the game history, for the statistics.
 */
export const Game = () => {
  const timeCounterRef = createRef<TimeCounterRefType>();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const difficulty = queryParams.get('difficulty');

  const screenOrientation = useScreenOrientation();
  const theme = useActiveTheme();
  // Board sizes can be customized (configuration page).
  const levels = useLevels();
  const [cards, setCards] = useState<CardState[]>([]);
  const [moveCount, setMoveCount] = useState<number>(0);
  const [remainingPairs, setRemainingPairs] = useState<number>(0);
  const [showGameOver, setShowGameOver] = useState<boolean>(false);
  const [showYouWon, setShowYouWon] = useState<boolean>(false);

  const disableAllCards = () => {
    setCards((updatedCards) => updatedCards.map((c) => ({...c, isDisabled: true})));
  };

  const flipAllCards = () => {
    setCards((updatedCards) => updatedCards.map((c) => ({...c, isFlipped: true})));
  };

  // Timer that turns a wrong pair face down again (null when no wrong pair is displayed).
  const flipBackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelFlipBack = () => {
    if (flipBackTimer.current) {
      clearTimeout(flipBackTimer.current);
      flipBackTimer.current = null;
    }
  };

  /** Turns the wrong pair face down and makes every unmatched card playable again. */
  const turnWrongPairBack = (list: CardState[]): CardState[] => list.map((c) => {
    if (c.isMatched || (!c.isFlipped && !c.isDisabled && !c.feedback)) return c; // unchanged: not re-rendered
    return { ...c, isFlipped: false, isDisabled: false, feedback: undefined };
  });

  const round = useRef<Round | null>(null);

  /** Records the result of the current board (only the first time it ends). */
  const finishRound = (outcome: GameOutcome, moves: number, pairsFound: number) => {
    const current = round.current;
    // The countdown may report the end twice (React runs state updaters twice in development).
    if (!current || current.finished) return;
    current.finished = true;

    const now = Date.now();
    const timeLimitMs = gameConfiguration.timeLimit * 1000;
    gameHistory.record({
      finishedAt: now,
      level: current.level,
      themeId: current.themeId,
      outcome,
      moves,
      durationMs: outcome === 'lost' ? timeLimitMs : Math.min(now - current.startedAt, timeLimitMs),
      pairsFound,
      totalPairs: current.totalPairs,
    });
  };

  const countPairsFound = () => (round.current ? round.current.totalPairs - remainingPairs : 0);

  const cardClickHandle = (cardId: string) => {
    let currentCards = cards;

    // A wrong pair is still displayed: the player has already started the next move,
    // so turn the pair back right away instead of ignoring the click.
    if (flipBackTimer.current) {
      cancelFlipBack();
      currentCards = turnWrongPairBack(currentCards);
    }

    const card = currentCards.find((c) => c.id === cardId);
    if (!card || card.isMatched || card.isDisabled) {
      if (currentCards !== cards) setCards(currentCards);
      return;
    }

    // Flip the selected card, and disable it
    const updatedCards = currentCards.map((c) => {
      if (c.id === card.id) {
        return {
          ...c,
          isFlipped: true,
          isDisabled: true,
        };
      }
      return c;
    });
    setCards(updatedCards);

    const flippedCards = updatedCards.filter((c) => c.isFlipped && !c.isMatched);

    if (flippedCards.length === 2) {
      setMoveCount((moveCount) => moveCount + 1);

      if (flippedCards[0].emoji === flippedCards[1].emoji) {
        setRemainingPairs((remainingPairs) => remainingPairs - 1);
        const pairIds = flippedCards.map((c) => c.id);
        const matchedCards = updatedCards.map((c) => {
          if (pairIds.includes(c.id)) {
            return {
              ...c,
              isMatched: true,
              isDisabled: true,
              // The two cards of the pair celebrate (bounce).
              feedback: 'match' as const,
            };
          }
          return c;
        });

        setCards(matchedCards);

        // Checked here rather than in a state updater: updaters must not have side effects (recording the game).
        if (matchedCards.every((c) => c.isMatched)) {
          youWonHandler(moveCount + 1);
        }
        return;
      }

      // If the cards don't match, they shake, then flip back after `flipBackTime`.
      // Both stay disabled meanwhile; the other cards remain playable (clicking one turns the pair back at once).
      const wrongPairIds = flippedCards.map((c) => c.id);
      setCards(updatedCards.map((c) => (wrongPairIds.includes(c.id) ? { ...c, feedback: 'mismatch' as const } : c)));

      flipBackTimer.current = setTimeout(() => {
        flipBackTimer.current = null;
        setCards((current) => turnWrongPairBack(current));
      }, gameConfiguration.flipBackTime);
    }
  };

  // Stable click handler per card, so a click re-renders only the cards that change (Card is memoized).
  const latestCardClickHandle = useRef(cardClickHandle);
  useLayoutEffect(() => {
    latestCardClickHandle.current = cardClickHandle;
  });
  const deckKey = cards.map((c) => c.id).join('|');
  const cardClickHandlers = useMemo(
    () => new Map(cards.map((c) => [c.id, () => latestCardClickHandle.current(c.id)])),
    [deckKey],
  );

  // No wrong pair left to turn back once the game screen is closed.
  useEffect(() => cancelFlipBack, []);

  const timeUpHandler = () => {
    cancelFlipBack();
    setShowGameOver(true);
    disableAllCards();
    finishRound('lost', moveCount, countPairsFound());
  };

  // The countdown keeps the callback it got first: give it a stable one that calls the latest handler,
  // so the recorded moves and pairs are up to date.
  const latestTimeUpHandler = useRef(timeUpHandler);
  useLayoutEffect(() => {
    latestTimeUpHandler.current = timeUpHandler;
  });
  const onTimeUp = useCallback(() => latestTimeUpHandler.current(), []);

  const startAgainHandler = () => {
    // A wrong pair of the previous board must not be turned back on the new one.
    cancelFlipBack();
    initializeCards(difficulty as string);
    timeCounterRef.current?.restartCountdown();
    setMoveCount(0);
  };

  const showSolutionHandler = () => {
    cancelFlipBack();
    disableAllCards();
    flipAllCards();
    timeCounterRef.current?.stop();
    finishRound('gave-up', moveCount, countPairsFound());
  };

  const youWonHandler = (moves: number) => {
    setShowYouWon(true);
    disableAllCards();
    timeCounterRef.current?.stop();
    finishRound('won', moves, round.current?.totalPairs ?? 0);
  };


  const initializeCards = (difficulty: string) => {
    const level = levels.find((level) => level.name === difficulty) as LevelModel;
    const pairs = level.horizontalCards * level.verticalCards / 2;

    setRemainingPairs(pairs);
    round.current = { level: level.name, themeId: theme.id, totalPairs: pairs, startedAt: Date.now(), finished: false };

    // Cards are drawn from the emojis of the active theme (season or holiday), as customized by the player.
    const selectedEmojis = getRandomSubarray(deckFor(theme, pairs), pairs);

    const shuffledEmojis = shuffleArray([...selectedEmojis, ...selectedEmojis]);

    const newCards = shuffledEmojis.map((emoji, index) => ({
      id: `${index}-${emoji}`,
      emoji,
      isFlipped: false,
      isMatched: false,
      isDisabled: false,
    }));

    setCards(newCards);
  };

  useEffect(() => {
    if (!difficulty) return;

    initializeCards(difficulty);
  }, [difficulty]);

  // Derived (not kept in state): the board follows the size of the displayed theme, which may change during a game.
  const level = levels.find((l) => l.name === difficulty) ?? levels[0];

  // When the theme changes during a game (picked by the player, or a new period starting),
  // deal a fresh board with the new theme's emojis.
  const dealtThemeId = useRef(theme.id);
  useEffect(() => {
    if (dealtThemeId.current === theme.id) return;
    dealtThemeId.current = theme.id;
    if (!difficulty) return;

    startAgainHandler();
  }, [theme.id]);

  const verticalCards = screenOrientation === 'landscape' ? level.verticalCards : level.horizontalCards;
  const horizontalCards = screenOrientation === 'landscape' ? level.horizontalCards : level.verticalCards;

  return (
    <div className="flex p-2 md:p-4 xl:p-8 h-screen w-screen overflow-hidden" style={{flexDirection: screenOrientation === 'landscape' ? 'row' : 'column'}}>
      <div className="flex flex-col gap-2 lg:gap-8 mb-2 md:mr-4 lg:mr-8">
        <GamePanel
          ref={timeCounterRef}
          moves={moveCount}
          remainingPairs={remainingPairs}
          onTimeUp={onTimeUp}
          onStartAgain={startAgainHandler}
          onShowSolution={showSolutionHandler} />
      </div>
      {/* The board takes the space left by the panel, and the cards shrink to fit in it (see Game.css). */}
      {/*
        Room is kept under the board for the floating theme buttons (bottom-right corner): big boards reach the bottom.
        Their height, minus the padding of the page: 60px - 8px, 76px - 16px (lg), 76px - 32px (xl).
      */}
      <div data-testid="board" className="board flex flex-1 min-w-0 min-h-0 pb-14 lg:pb-16 xl:pb-12">
        <div className="board-grid grid m-auto"
          style={{ '--board-columns': verticalCards, '--board-rows': horizontalCards } as CSSProperties}>
          { cards.map((card) => (
            <Fragment key={card.id}>
              <Card
                emoji={card.emoji}
                backIcon={theme.icon}
                feedback={card.feedback}
                disabled={card.isDisabled}
                initialShowBack={!card.isFlipped}
                onClick={cardClickHandlers.get(card.id) as () => void} />
            </Fragment>
          ))}
        </div>
      </div>
      { showGameOver && <GameOver onClose={() => setShowGameOver(false)} onStartAgain={startAgainHandler} />}
      { showYouWon && <YouWon onClose={() => setShowYouWon(false)} onStartAgain={startAgainHandler} />}
    </div>
  );
};
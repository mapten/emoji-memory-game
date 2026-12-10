import { lazy, Suspense } from 'react';
import {
  createBrowserRouter,
  RouterProvider,
} from 'react-router-dom';

// Hooks
import { useThemeSync } from './hooks/useThemeSync';
import { usePerformanceMonitor } from './hooks/usePerformanceMonitor';
// Components
import { Home } from './components/containers/Home/Home';
import { DifficultyLevelSelector } from './components/containers/DifficultyLevelSelector/DifficultyLevelSelector';
import { Game } from './components/containers/Game/Game';
import { ThemedBackground } from './components/containers/ThemedBackground/ThemedBackground';
import { ThemeControls } from './components/containers/ThemeControls/ThemeControls';

// The configuration page (statistics, theme editor) is loaded when opened: the game does not need it.
const Configuration = lazy(() => import('./components/containers/Configuration/Configuration')
  .then((module) => ({ default: module.Configuration })));

const configurationPage = (
  <Suspense fallback={<div className="p-8 text-2xl text-primary" role="status">⚙️ Loading the configuration…</div>}>
    <Configuration />
  </Suspense>
);

const router = createBrowserRouter([
  {
    path: '/',
    element: <Home />
  },
  {
    path: '/select-difficulty',
    element: <DifficultyLevelSelector />
  },
  {
    path: '/game',
    element: <Game />
  },
  {
    // Without a section id (or with an unknown one), the first section opens.
    path: '/configuration',
    element: configurationPage
  },
  {
    // A section can have its own pages (e.g. /configuration/themes/new).
    path: '/configuration/:sectionId/*',
    element: configurationPage
  },
]);

export const App = () => {
  useThemeSync();
  usePerformanceMonitor();

  return (
    <>
      <ThemedBackground />
      <div className="relative">
        <RouterProvider router={router} />
      </div>
      <ThemeControls />
    </>
  );
};

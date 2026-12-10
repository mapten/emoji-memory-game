import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef } from 'react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';

// Configuration
import { themes } from '../../configuration/themes.configuration';
// Database
import { gameHistory } from '../../database/gameHistory.repository';
import { customizations } from '../../database/customizations.repository';
// Store
import { useThemeStore } from '../../store/theme.store';
// Components
import { Configuration } from '../../components/containers/Configuration/Configuration';
// Data
import { sampleGames } from '../data/sampleGames';
import { sampleTileGif } from '../data/sampleImages';

const meta = {
  title: 'Pages/Configuration',
  component: Configuration,
  parameters: { layout: 'fullscreen', themedBackground: true },
  // Each story opens its page (`parameters.path`, after /configuration/).
  decorators: [(story, { parameters }) => (
    <MemoryRouter initialEntries={[`/configuration/${parameters.path ?? 'statistics'}`]}>
      <Routes>
        <Route path="/configuration" element={story()} />
        <Route path="/configuration/:sectionId/*" element={story()} />
      </Routes>
    </MemoryRouter>
  )],
  loaders: [() => {
    customizations.resetAll();
    useThemeStore.setState({ selection: 'auto' });
  }],
} satisfies Meta<typeof Configuration>;

type Story = StoryObj<typeof meta>;

/** A theme of the player, "Unicorn", based on Spring with a few changes. Returns its id. */
const createUnicorn = () => {
  const created = customizations.createTheme({ name: 'Unicorn', icon: '🦄', from: 'spring' });
  if (!created.ok) throw new Error(created.error);
  customizations.setColor(created.id, 'primary', '#7B2CBF');
  customizations.setColor(created.id, 'quaternary', '#E0529C');
  customizations.setBackgroundColor(created.id, '#FDE7F3');
  customizations.setEmojis(created.id, [...themes.spring.emojis.slice(3), '🍭', '🧁', '🎠', '🦩']);
  customizations.setBoardSize(created.id, 'easy', { columns: 6, rows: 4 });
  return created.id;
};

/** Statistics section, with a week of sample games in the in-memory database. */
export const Statistics = {
  loaders: [() => {
    gameHistory.clear();
    sampleGames().forEach((game) => gameHistory.record(game));
  }],
} satisfies Story;

/** Statistics section before any game has been finished. */
export const NoGames = {
  loaders: [() => {
    gameHistory.clear();
  }],
} satisfies Story;

/** All the themes, with one of the player's (displayed) and a changed built-in theme. */
export const Themes = {
  parameters: { path: 'themes' },
  loaders: [() => {
    customizations.resetAll();
    useThemeStore.setState({ selection: createUnicorn() });
    customizations.setColor('winter', 'primary', '#1B1B3A');
  }],
} satisfies Story;

export const NewTheme = {
  parameters: { path: 'themes/new?from=halloween' },
} satisfies Story;

/** Goes once to an address (for the pages whose address is only known once the story data is created). */
const GoTo = ({ to }: { to: string }) => {
  const navigate = useNavigate();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    navigate(to, { replace: true });
  }, [navigate, to]);
  return null;
};

/** The editor of a theme of the player (its id is generated, hence the redirection). Other tabs below. */
export const EditThemeGeneral = {
  parameters: { path: 'themes' },
  loaders: [() => {
    customizations.resetAll();
    return { id: createUnicorn() };
  }],
  render: (args, { loaded }) => (
    <>
      <Configuration {...args} />
      <GoTo to={`/configuration/themes/${loaded.id}/general`} />
    </>
  ),
} satisfies Story;

/** Background of a built-in theme: the animated scenes. */
export const EditThemeBackground = {
  parameters: { path: 'themes/autumn/background' },
} satisfies Story;

/** Background of a theme of the player: a colour, and a GIF tiled on top. */
export const EditYourThemeBackground = {
  parameters: { path: 'themes' },
  loaders: [() => {
    customizations.resetAll();
    const id = createUnicorn();
    customizations.setBackgroundImage(id, sampleTileGif);
    customizations.setBackgroundFit(id, 'tile');
    return { id };
  }],
  render: (args, { loaded }) => (
    <>
      <Configuration {...args} />
      <GoTo to={`/configuration/themes/${loaded.id}/background`} />
    </>
  ),
} satisfies Story;

/** Creation of a theme, from zero by default. */
export const NewThemeFromZero = {
  parameters: { path: 'themes/new' },
} satisfies Story;

export const EditThemeColours = {
  parameters: { path: 'themes/halloween/colors' },
} satisfies Story;

export const EditThemeEmojis = {
  parameters: { path: 'themes/spring/emojis' },
  loaders: [() => {
    customizations.resetAll();
    customizations.setEmojis('spring', [...themes.spring.emojis.slice(2), '🐱', '🐶', '🦊']);
  }],
} satisfies Story;

export const EditThemeBoardSizes = {
  parameters: { path: 'themes/winter/boards' },
  loaders: [() => {
    customizations.resetAll();
    customizations.setBoardSize('winter', 'easy', { columns: 8, rows: 3 });
  }],
} satisfies Story;

export default meta;

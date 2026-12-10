# 🍂 Emoji Memory Game

A seasonal take on the classic [Concentration](https://en.wikipedia.org/wiki/Concentration_(card_game)) card game, built with React, TypeScript and Tailwind CSS.

Flip the cards, find all the emoji pairs and beat the clock! The game dresses up for the time of the year:
spring, summer, autumn and winter, plus Christmas, Halloween and Easter editions.

## How to play

1. Press **Start game** on the home screen.
2. Pick a difficulty:

   | Level     | Board | Pairs |
   |-----------|-------|-------|
   | Easy      | 4 × 4 | 8     |
   | Medium    | 4 × 6 | 12    |
   | Difficult | 5 × 6 | 15    |

   Each theme can have its own board sizes, like its colours, emojis and background: see [Themes](#themes).

3. Tap a card to turn it over, then tap a second one. Every card shines like a holographic trading card when
   its front shows up (sweep, rays, prism, ring or glitter: both cards of a pair share the same effect).
   - If they match, they bounce with a gold ring and stay face up.
   - If not, they shake sideways with a red flash and flip back after a short delay.
4. Reveal every pair before the **60-second** countdown runs out to win.

The game panel shows:

- ⏱️ **Time counter**: the countdown.
- 🔁 **Move counter**: goes up by one each time two cards are turned over, whether they match or not.
- 🧩 **Remaining pairs**: pairs still to be found.
- Buttons to **start again**, **show the solution**, or **go back** to level selection.

The board switches between landscape and portrait layouts to fit the screen.

## Seasonal themes

The theme is picked automatically from today's date. Holidays take precedence over seasons:

| Theme        | Dates                                                   | Stamp on the home screen |
|--------------|---------------------------------------------------------|--------------------------|
| 🎄 Christmas | 1 December – 6 January                                  | 🎄 Christmas Edition     |
| 🎃 Halloween | 15 October – 1 November                                 | 🎃 Halloween Edition     |
| 🐣 Easter    | Palm Sunday – Easter Monday (computed every year)       | 🐣 Easter Edition        |
| 🌸 Spring    | 20 March – 20 June                                      | –                        |
| ☀️ Summer    | 21 June – 21 September                                  | –                        |
| 🍂 Autumn    | 22 September – 30 November                              | –                        |
| ❄️ Winter    | 7 January – 19 March                                    | –                        |

Season dates are for the northern hemisphere. The hemisphere is detected from the browser time zone
(e.g. `Australia/Sydney`, `America/Sao_Paulo`), and southern players get the opposite seasons. Holidays keep their dates.
While the game is open, the date is checked again every minute, so the theme changes by itself when a new period starts.

Each theme comes with:

- **An animated vector background**: snow falling in several depth layers, leaves and petals tumbling, windows
  switching on and off, chasing Christmas lights, bats, a floating ghost, a turning windmill, rolling waves...
- **Its own colours** for titles, buttons, cards and modals.
- **Its own emoji deck** for the cards, and its icon on the back of the cards.
- **Its icon in the tab title and favicon.**
- **An "Edition" stamp** on the home screen, with the holiday emoji (holidays and themes created by the player).

The round buttons in the bottom-right corner let players:

- ⏸️ **pause or resume the background animation**. It starts paused when the system asks for reduced motion,
  or on low-end devices (see below).
- 🎨 **pick any theme** (yours included, under "Your themes"), or go back to **Automatic**. The choice is remembered
  in `localStorage` (a theme of yours is not: it goes when the page is reloaded, see [Themes](#themes)).

URL parameters, handy to preview or share a theme:

| Parameter              | Effect                                                     |
|------------------------|------------------------------------------------------------|
| `?theme=halloween`     | Selects a theme (`auto` goes back to the calendar)          |
| `?date=2026-10-31`     | Pretends today is another day (for the automatic theme)     |
| `?hemisphere=south`    | Overrides the hemisphere detected from the time zone        |
| `?performance=low`     | Behaves as on a low-end device (static background)          |
| `?performance=high`    | Disables the low-end device detection                       |

### Low-end devices

On low-end devices, the background stays displayed but becomes **static**: its animations are frozen on a
complete frame of the scene, and themes switch without cross-fade or colour blending. A device is considered low-end when:

- the browser reports **2 GB of memory or less** (`navigator.deviceMemory`) or **2 CPU cores or fewer**
  (`navigator.hardwareConcurrency`), or the user turned on a **data saver**. These hints are read at start-up, but
  not every browser exposes them (Safari and Firefox do not give the memory, for instance);
- or, on any browser, the animated scene runs at **less than 40 frames per second**. Each scene is measured once per
  visit, for 3 seconds after a short warm-up, only while the tab is visible. This also catches battery-saver modes that
  cap the frame rate. The result is remembered for 7 days, so the next visits start static right away.

The player can still press ▶️ to play the animation: their choice always wins. Thresholds are in
[`src/utils/device.utils.ts`](src/utils/device.utils.ts). The result is also exposed as
`<html data-performance="low|normal">` for stylesheets.

Card flips, bounces and shakes are kept on every device: they are short transforms handled by the GPU, and they
are part of the gameplay feedback. The holographic shine is reduced to a plain light sweep (colour blending is costly).
With the system "reduce motion" setting, cards do not move: the gold / red rings tell whether a pair matches.

## Configuration page

The **⚙️ Configuration** button of the home screen opens the configuration page (`/configuration`). It is split into
sections, listed in a menu (a sidebar on large screens, tabs on small ones); each section has its own address
(`/configuration/<section>`), and an unknown or missing one opens the first section.

| Section          | Address                     | Content                                                              |
|------------------|-----------------------------|----------------------------------------------------------------------|
| 📊 Statistics    | `/configuration/statistics` | Key figures, charts and tables about the finished games              |
| 🎨 Themes        | `/configuration/themes`     | Create themes, and edit any theme (background, colours, emojis, boards) |

### Statistics

Every board that ends is recorded: **won** (all pairs found), **time up** (the countdown ran out) or **gave up**
(the solution was shown), with its level, theme, moves, time and pairs found. Boards restarted or left before one of
these endings are not counted. The section shows:

- **Key figures**: games played, win rate, best time, fewest moves (among won games) and the current / best win streak.
- **Charts**: results (won / time up / gave up), activity (games per day over the last 7 days) and progress
  (time to win over the last 20 wins, with the average).
- **Tables**: results per level (win rate, best time, average time and moves of the won games) and the latest games
  (10 at first, then all of them on demand).
- A **level filter**, which applies to everything above, and a **Clear statistics** button (with a confirmation).

Outcome colours are the same in every theme (green = won, red = time up, grey = gave up, `--color-outcome-*` in
`src/index.css`) so the charts stay readable; everything else follows the theme. The charts are plain SVG components
(`src/components/ui/charts/`), with a text summary for screen readers.

### Themes

The **Themes** section lists every theme: yours first ("Your themes"), then the seasons and the holidays. Each one shows
its colours, whether it is displayed, and whether it was changed. From there:

- **➕ New theme** (`/configuration/themes/new`): give it a name and an icon (one emoji: tab, menu and card backs), and
  choose where to start from:
  - **✨ From zero** (the default): the original colours of the game, a background colour and 24 everyday emojis
    (fruits, animals, toys...), all to be changed;
  - or **a copy of a theme**: its colours, emojis and boards (later changes of that theme do not affect the copy), and
    its background if it is one of yours. A copy of a built-in theme gets a background colour instead of the animated scene.

  The new theme is displayed right away (unless unticked) and opens in the editor.
- **✏️ Edit** opens the editor of a theme (`/configuration/themes/<theme>/<tab>`), **👁️ Display** shows it in the game,
  and **✨ Follow the calendar** goes back to the automatic theme.

The editor has a header with the theme's actions (**Display it**, **Make a copy**, **Undo all changes**, and **Delete**
for your themes, both with a confirmation), then one tab per kind of setting. Changes apply right away, everywhere.

| Tab            | What can be changed                                                                                                  |
|----------------|----------------------------------------------------------------------------------------------------------------------|
| 📝 General     | Name and icon (your themes only: built-in themes keep theirs), an overview of the theme and a preview of its colours |
| 🖼️ Background  | Built-in themes: any built-in animated scene (their own by default), or **plain**: a gradient of the quinary and tertiary colours. Your themes have **no animated scene**: a **colour** (by default a light tint of the quinary colour), with an **image** on top if you like (PNG, JPEG, WebP or animated GIF, up to 8 MB, chosen or dropped), shown to **fill** the screen, **fit whole** on the colour, or **repeat** as tiles. Also "Animate the background" (all themes, same as the ⏸️ button) |
| 🎨 Colours     | The six colours, with the colour picker or a hex code. Each says where it is used; a preview shows them, and a warning appears when white button text becomes hard to read |
| 😀 Emojis      | The emojis on the cards (each with ✕ to remove it), and an **emoji picker** to add or remove others: the theme's own emojis first, then 9 categories (smileys, people, animals, food, travel, activities, objects, symbols, flags) split into subcategories, and a **search** on names and keywords (every word must start a word: "cat face", "pizza"...; a pasted emoji finds itself) |
| 📐 Board sizes | Columns × rows of each level, **2 to 12** (up to 144 cards), with an even number of cards. Sizes are for a landscape screen (turned in portrait); the time limit does not change |

Rules that keep every theme playable (the editor explains them, and the database refuses anything else):

- A theme has at least as many emojis as its biggest board has pairs (15 by default), and no board needs more pairs
  than the theme has emojis. To play bigger boards, add emojis first; to keep fewer emojis, make the boards smaller first.
- The card back icon is never on the cards: choosing an icon that is one of the emojis takes it off the cards.
  Icons are chosen with the same emoji picker.
- Emojis that only differ by their invisible variation selector (U+FE0F, e.g. "☔" and "☔️") count as the same one:
  a board cannot get two pairs that look alike.
- Theme names are unique (24 characters at most).
- A size or a value that breaks a rule is shown with the reason, but not saved: the game keeps the last valid one.

"Undo all changes" brings a built-in theme back to its original settings, and a theme of yours back to those of the
built-in theme it is based on, or to the starting point of the themes made from zero (its name and icon stay).

When the animations are paused (⏸️ button, reduced motion, low-end device), an animated GIF shows its first frame:
a still copy is made when the GIF is chosen. Images are kept in memory like the rest (see below), so the size limit
keeps the page light. Deleting a theme keeps its games in the statistics
("Deleted theme"); if it was displayed, the calendar takes over.

Whatever the board, the cards shrink to fit the space left by the game panel (they never grow beyond their usual size):
the board is a CSS size container, and the card size is computed from its width and height
([`src/components/containers/Game/Game.css`](src/components/containers/Game/Game.css)). On big boards the gaps, borders
and corners shrink with the cards (e.g. 12 × 12: about 56px cards on a 1440 × 900 screen, 26px on a phone), and room is
kept at the bottom for the floating buttons. The previews of the level selection shrink too.

#### Emoji picker data

The picker's emojis ([`src/data/emojis.json`](src/data/emojis.json), about 100 kB, loaded the first time a picker opens)
are generated from [emojibase-data](https://emojibase.dev) (MIT, a development dependency) by
[`scripts/generate-emoji-data.mjs`](scripts/generate-emoji-data.mjs): run `pnpm emojis` after updating emojibase-data.
Only the emoji, its name and keywords are kept, by category and subcategory, without skin tone variants, and without the
emojis newer than Emoji 14.0 (2021), which many systems cannot display yet. The themes may still use newer ones (🫎).

### In-memory database

The games, the themes created by the player and the changes made to the themes are stored in a
[TinyBase](https://tinybase.org/) store kept **in memory**, in the browser ([`src/database/database.ts`](src/database/database.ts)):
nothing is sent to a server or written to the disk. They therefore last as long as the page: **reloading or closing it
starts the statistics afresh, deletes your themes and brings back the original ones** (each section says so).
The chosen theme and the animation setting are not in the database: they are kept in `localStorage`, as before
(a theme of yours cannot be restored after a reload: the calendar takes over).
Move around with the in-app buttons (every screen leads back to the home screen) rather than by typing addresses.

- Tables: `games` (one row per finished game), `customThemes` (one row per theme created by the player: the built-in
  theme it is based on, or `blank` when made from zero), `themeSettings` (one row per changed theme: name, icon,
  background, colours, emojis, board sizes) and `images` (the background images, as data URLs, with the still frame of
  the GIFs). Only changes are stored: what is missing comes from the built-in theme (or the starting point of the themes
  made from zero, in `src/configuration/customization.configuration.ts`).
- Images are apart from the theme settings (which are read again at each change) and read only when displayed. A copy
  of a theme shares its image; an image no theme uses any more is deleted.
- Theme ids: the built-in ones (`spring`...), and `custom-...` for the player's.
- The schema rejects rows with a missing value, a wrong type, or an unknown outcome or scene. The repositories check
  the rest: [`src/database/gameHistory.repository.ts`](src/database/gameHistory.repository.ts) reads and writes the
  games, [`src/database/customizations.repository.ts`](src/database/customizations.repository.ts) the themes (with the
  rules above). The `useGameHistory` and `useCustomizations` hooks re-render a component when they change; `useThemes`
  gives every theme with its changes, and `useActiveTheme`, `useLevels` and `useBackgroundScene` the displayed theme,
  its levels and its scene.
- To keep the data between visits, a TinyBase persister (`localStorage`, IndexedDB...) can be attached to the store.

### Adding a section

1. Create the component of the section (e.g. `src/components/containers/Sounds/Sounds.tsx`).
2. Add an entry to [`configurationSections.ts`](src/components/containers/Configuration/configurationSections.ts):
   `id` (used in the address), `title`, `icon`, `description` and `component`.

The menu and the address follow. Everything after `/configuration/<id>/` is left to the section, which can have its
own pages with nested routes (see [`Themes.tsx`](src/components/containers/Themes/Themes.tsx)). If the section needs
to store data, add a table to `tablesSchema` in `src/database/database.ts`, with a repository next to it.

## Performance

The animated backgrounds run hundreds of CSS animations. They stay smooth because the browser runs
them on its compositor thread, away from the main thread (where React, clicks and card flips happen).
A few rules keep it that way, and breaking any of them made card flips stutter now and then:

- **No `animationiteration` listener.** React listens to every event type on its root element, and a
  single `animationiteration` listener in the page makes the browser report each loop of each animation
  to the main thread. `src/utils/dom.utils.ts` filters that listener out (`main.tsx`); do not use
  `onAnimationIteration` in the app.
- **Keyframes only animate `transform` and `opacity`,** and **contain no CSS variables** (variables inside
  keyframes are re-resolved for every element each time the main thread draws a frame). Amounts are
  picked with variant classes instead (e.g. `.sway--medium`, `.drift--long`, `.particle-motion--tumble-2`).
  `src/animations.performance.test.ts` checks every stylesheet.
- **Few animations per element type:** particles use one animation each, stars twinkle in groups and
  Christmas bulbs blink by chase phase.
- **Cards:** the flip is a CSS transition on `data-state`; cards are memoized so a click only re-renders
  the cards that change. After a wrong pair, the board stays playable: clicking another card turns the pair back at once.

- **The configuration page is loaded when opened** (`lazy()` in `App.tsx`): the statistics and the theme editor are not
  part of the code needed to play. The emoji picker data is loaded when a picker opens.

Measure with a production build (`pnpm build && pnpm preview`): the development build adds React's extra checks.

## Tech stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/) for development and builds
- [React Router](https://reactrouter.com/) for navigation
- [Tailwind CSS 4](https://tailwindcss.com/) for styling, through its Vite plugin (no PostCSS / Autoprefixer).
  It is configured in CSS, in [`src/index.css`](src/index.css) (`@import "tailwindcss"` and `@theme`): there is no
  `tailwind.config` file. Only the colours defined there exist (Tailwind's default palette is disabled).
- [Zustand](https://zustand.docs.pmnd.rs/) for the theme settings (persisted in `localStorage`)
- [TinyBase](https://tinybase.org/) as the in-memory database of the statistics (only its `store` module is bundled)
- [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) for tests
- [Storybook](https://storybook.js.org/) for building and documenting components

## Getting started

Requirements: [Node.js](https://nodejs.org/) 20.19+ or 22.12+ (required by Vite 8) and [pnpm](https://pnpm.io/).

Supported browsers: Safari 16.4+, Chrome 111+ and Firefox 128+ (the baseline of Tailwind CSS 4). Older browsers
are not supported, but the CSS degrades gracefully in those that understand cascade layers (Safari 15.4+,
Chrome 99+, Firefox 97+): Tailwind's output and the card styles include fallbacks (plain colours where `color-mix()`
is missing, default values for Tailwind's `@property` variables). Browsers without cascade layers get no Tailwind styles.

Note: `package.json` overrides `bcp-47` to 2.1.1 (`pnpm.overrides`): jsdom 31 asks for `^2.1.2`, which has never been
published. Remove the override once a newer version of one of them is available.

```bash
pnpm install
pnpm dev
```

Then open the URL that Vite prints (by default http://localhost:5173).

## Scripts

| Command                | Description                               |
|------------------------|-------------------------------------------|
| `pnpm dev`             | Start the development server              |
| `pnpm build`           | Type-check and build for production       |
| `pnpm preview`         | Serve the production build locally        |
| `pnpm test`            | Run unit tests in watch mode              |
| `pnpm test --run`      | Run unit tests once                       |
| `pnpm lint`            | Lint the codebase with ESLint             |
| `pnpm storybook`       | Start Storybook on http://localhost:6006  |
| `pnpm build-storybook` | Build a static Storybook                  |
| `pnpm emojis`          | Regenerate the emoji picker data          |

## Project structure

```
src/
├── components/
│   ├── backgrounds/    # One animated SVG scene per theme (+ shared shapes, particles and animations)
│   ├── containers/     # Components with state and logic (Home, Game, Configuration, Statistics, Themes (list, creation, editor), ...)
│   ├── presentational/ # Game-specific components that only render props (Card, GamePanel, TimeCounter, StatCard, ...)
│   └── ui/             # Generic, reusable building blocks (Button, Modal, ConfirmDialog, EmojiPicker, SegmentedControl, charts)
├── configuration/      # Game settings (levels, time limit, flip-back delay), themes (emojis, colours) and statistics display
├── data/               # Emoji picker data (generated by scripts/generate-emoji-data.mjs)
├── database/           # In-memory database (TinyBase): game history and themes repositories
├── hooks/              # Custom hooks (useScreenOrientation, useActiveTheme, useThemeSync, ...)
├── models/             # TypeScript interfaces
├── store/              # Zustand stores: theme settings, device performance
├── stories/            # Storybook stories (atoms, molecules, organisms, pages, themes, scenery = background building blocks)
└── utils/              # Helpers (arrays, dates and Easter, theme selection, colours, device detection)
```

## Configuration

This section is about the settings in the code (for the configuration page of the game, see [Configuration page](#configuration-page)).

Game settings live in [`src/configuration/game.configuration.ts`](src/configuration/game.configuration.ts):

- `levels`: each level's name and board size.
- `gameConfiguration.timeLimit`: game duration, in seconds.
- `gameConfiguration.flipBackTime`: how long mismatched cards stay visible, in milliseconds.

To add a difficulty, add an entry to `levels`.

Themes live in [`src/configuration/themes.configuration.ts`](src/configuration/themes.configuration.ts):

- `emojis`: the set of emojis cards are drawn from (it needs at least as many emojis as the largest level has pairs).
- `colors`: the application colours (hex). They replace the Tailwind theme variables (`--color-primary`, ...) at
  runtime, so Tailwind classes such as `text-primary` or `bg-quaternary/15` follow the active theme. Their default
  values are in the `@theme static` block of `src/index.css`.
- `icon`, `name` and `kind` (`season` or `holiday`; only holidays show the stamp).

The dates are in [`src/utils/theme.utils.ts`](src/utils/theme.utils.ts).

Theme editing limits live in [`src/configuration/customization.configuration.ts`](src/configuration/customization.configuration.ts):
the colours that can be changed (with where they are used), the smallest / biggest board side, the longest theme name,
the starting point of the themes made from zero (colours and emojis), and the accepted background images (types, size).

Statistics display settings live in [`src/configuration/statistics.configuration.ts`](src/configuration/statistics.configuration.ts):
the label, icon and colour of each outcome, the number of days of the activity chart, of wins in the progress chart,
and of games listed before "Show all".

### Customising the backgrounds

Each background is an inline SVG component in `src/components/backgrounds/<Theme>Background/`, with a stylesheet next to it.
Every part of the scene has an id prefixed with the theme (`#christmas-sky`, `#christmas-moon`, `#christmas-village`,
`#christmas-tree-lights`, `#autumn-cabin`, `#autumn-falling-leaves`...), so it can be restyled from CSS. Each stylesheet
starts with the scene's variables (sky colours, window light, bulb colours, blink speed...):

```css
#christmas-background {
  --window-on: #FFD27A;      /* light of the windows */
  --bulb-red: #FF5A5F;       /* Christmas light colours */
  --light-cycle: 2.8s;       /* duration of one blink */
  --light-chase-step: 0.3s;  /* delay between neighbour bulbs */
}
```

Shared animations (falling/rising particles, twinkling, windows switching on and off, swaying, drifting clouds,
chimney smoke, flying creatures...) are in `src/components/backgrounds/shared/background.css`. Only `transform` and
`opacity` are animated, and the pause button freezes everything with `animation-play-state`.

To preview the scenes, open **Themes/Backgrounds** in Storybook, or use the **Theme** menu of the Storybook toolbar
to see any component in any theme. The building blocks of the scenes (trees, clouds, windows, Christmas lights,
particles, flying birds...) each have their own story under **Scenery**, with controls to try their options.

## License

[MIT](LICENSE)

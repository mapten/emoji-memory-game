import { describe, it, expect, beforeEach, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import { blankTheme } from '../../../configuration/customization.configuration';
import { themes } from '../../../configuration/themes.configuration';
import { customizations } from '../../../database/customizations.repository';
import { CustomThemeId } from '../../../models/theme.model';
import { useThemeStore } from '../../../store/theme.store';
import { defaultBackgroundColor, resolveTheme } from '../../../utils/customization.utils';
import { decodeImage } from '../../../utils/image.decoder';
import { Themes } from './Themes';

// jsdom cannot decode images: the browser-only part of the image preparation is replaced.
vi.mock('../../../utils/image.decoder', () => ({ decodeImage: vi.fn() }));

const Location = () => {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
};

const renderUI = (path = '/configuration/themes') => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/configuration/themes/*" element={<Themes />} />
    </Routes>
    <Location />
  </MemoryRouter>,
);

const location = () => screen.getByTestId('location').textContent;

/** Chooses an emoji in a picker the way a player does: searches it, then clicks it (the emoji list loads first). */
const pickEmoji = async (search: string, name: string) => {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search emojis' }), { target: { value: search } });
  fireEvent.click(await screen.findByRole('button', { name }));
};
const chooseIcon = async (search: string, name: string) => {
  fireEvent.click(screen.getByRole('button', { name: 'Change the icon' }));
  await pickEmoji(search, name);
};
const theme = (id: Parameters<typeof resolveTheme>[0]) => resolveTheme(id, customizations.get());
const createUnicorn = (from: Parameters<typeof resolveTheme>[0] = 'spring'): CustomThemeId => {
  const created = customizations.createTheme({ name: 'Unicorn', icon: '🦄', from });
  if (!created.ok) throw new Error(created.error);
  return created.id;
};

describe('Themes', () => {
  beforeEach(() => {
    customizations.resetAll();
    useThemeStore.setState({ selection: 'auto', animationsPaused: false, autoThemeId: 'autumn' });
  });

  it('should remind that themes and changes are kept in memory only', () => {
    renderUI();

    expect(screen.getByTestId('memory-notice')).toHaveTextContent('reloading or closing the page deletes your themes');
  });

  describe('list', () => {
    it('should list the themes by group, with the displayed one', () => {
      renderUI();

      expect(screen.getByRole('region', { name: 'Seasons' }).querySelectorAll('li')).toHaveLength(4);
      expect(screen.getByRole('region', { name: 'Holidays' }).querySelectorAll('li')).toHaveLength(3);
      expect(screen.getByRole('region', { name: 'Your themes' })).toHaveTextContent('No theme of yours yet');
      expect(screen.getByTestId('displayed-theme')).toHaveTextContent('Displayed: 🍂 Autumn (follows the calendar)');
      expect(within(screen.getByTestId('theme-card-autumn')).getByText('Displayed')).toBeInTheDocument();
    });

    it('should show the themes of the player and the changed built-in themes', () => {
      createUnicorn();
      customizations.setColor('winter', 'primary', '#000000');
      renderUI();

      expect(screen.getByRole('region', { name: 'Your themes' })).toHaveTextContent('🦄Unicorn');
      expect(within(screen.getByTestId('theme-card-winter')).getByText('Changed')).toBeInTheDocument();
      expect(within(screen.getByTestId('theme-card-spring')).queryByText('Changed')).not.toBeInTheDocument();
    });

    it('should display a theme, then follow the calendar again', () => {
      renderUI();

      fireEvent.click(screen.getByRole('button', { name: 'Display Halloween' }));
      expect(useThemeStore.getState().selection).toBe('halloween');
      expect(screen.getByTestId('displayed-theme')).toHaveTextContent('Displayed: 🎃 Halloween');

      fireEvent.click(screen.getByRole('button', { name: /Follow the calendar \(today: 🍂 Autumn\)/ }));
      expect(useThemeStore.getState().selection).toBe('auto');
    });

    it('should open the editor of a theme, and the creation form', () => {
      renderUI();
      fireEvent.click(screen.getByRole('link', { name: 'Edit Winter' }));
      expect(location()).toBe('/configuration/themes/winter/general');

      fireEvent.click(screen.getByRole('link', { name: '⬅️ All themes' }));
      fireEvent.click(screen.getByRole('link', { name: '➕ New theme' }));
      expect(location()).toBe('/configuration/themes/new');
    });
  });

  describe('creation', () => {
    const fillName = (name: string) => fireEvent.change(screen.getByLabelText('Name'), { target: { value: name } });

    it('should start from zero, create the theme, display it and open it', async () => {
      renderUI('/configuration/themes/new');
      expect(screen.getByRole('radio', { name: '✨ From zero' })).toBeChecked();
      expect(screen.getByTestId('start-from-hint')).toHaveTextContent('A blank start: the original colours of the game');
      expect(screen.getByTestId('emoji-icon-value')).toHaveTextContent('⭐');

      fillName('Unicorn');
      await chooseIcon('unicorn', 'unicorn');
      expect(screen.getByTestId('emoji-icon-value')).toHaveTextContent('🦄');
      expect(screen.queryByRole('region', { name: 'Choose the icon' })).not.toBeInTheDocument(); // closed once chosen
      fireEvent.click(screen.getByRole('button', { name: '✨ Create the theme' }));

      const [created] = customizations.get().customThemes;
      expect(theme(created.id)).toMatchObject({
        name: 'Unicorn', icon: '🦄', basedOn: 'blank', colors: blankTheme.colors, emojis: blankTheme.emojis,
        background: { kind: 'custom', color: defaultBackgroundColor(blankTheme.colors) },
      });
      expect(useThemeStore.getState().selection).toBe(created.id);
      expect(location()).toBe(`/configuration/themes/${created.id}/general`);
    });

    it('should copy a theme, and tell what is copied', async () => {
      renderUI('/configuration/themes/new');

      fireEvent.click(screen.getByRole('radio', { name: '❄️ Winter' }));

      expect(screen.getByTestId('start-from-hint')).toHaveTextContent(
        'A copy of the colours, emojis and boards of Winter. Your themes have no animated scene: the background is a colour');
      fillName('Snow');
      await chooseIcon('snowman', 'snowman without snow');
      fireEvent.click(screen.getByRole('button', { name: '✨ Create the theme' }));
      expect(theme(customizations.get().customThemes[0].id)).toMatchObject({ basedOn: 'winter', colors: themes.winter.colors, background: { kind: 'custom' } });
    });

    it('should start from the theme given in the address, and not display it when asked', () => {
      renderUI('/configuration/themes/new?from=easter');
      expect(screen.getByRole('radio', { name: '🐣 Easter' })).toBeChecked();
      expect(screen.getByLabelText('Name')).toHaveValue('Easter (copy)');

      fireEvent.click(screen.getByRole('checkbox', { name: 'Display the new theme right away' }));
      fireEvent.click(screen.getByRole('button', { name: '✨ Create the theme' }));

      expect(theme(customizations.get().customThemes[0].id)).toMatchObject({ name: 'Easter (copy)', basedOn: 'easter' });
      expect(useThemeStore.getState().selection).toBe('auto');
    });

    it('should explain why a theme cannot be created, until the form changes', () => {
      renderUI('/configuration/themes/new');

      fillName('Winter');
      fireEvent.click(screen.getByRole('button', { name: '✨ Create the theme' }));
      expect(screen.getByRole('alert')).toHaveTextContent('There is already a theme called "Winter".');
      expect(customizations.get().customThemes).toHaveLength(0);

      fillName('Unicorn');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('should go back to the list on Cancel', () => {
      renderUI('/configuration/themes/new');

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(location()).toBe('/configuration/themes');
    });
  });

  describe('editor', () => {
    it('should open the General tab by default, with the name and kind of the theme', () => {
      renderUI('/configuration/themes/spring');
      expect(location()).toBe('/configuration/themes/spring/general');
      expect(screen.getByRole('link', { name: 'General' })).toHaveAttribute('aria-current', 'page');
      const title = screen.getByRole('heading', { name: 'Spring' });
      expect(title.parentElement).toHaveTextContent('SpringBuilt-in season');
    });

    it.each(['/configuration/themes/custom-deleted/general', '/configuration/themes/carnival'])('should go back to the list for %s', (path) => {
      renderUI(path);

      expect(location()).toBe('/configuration/themes');
    });

    it('should switch tabs', () => {
      renderUI('/configuration/themes/spring/general');

      fireEvent.click(screen.getByRole('link', { name: 'Emojis' }));

      expect(location()).toBe('/configuration/themes/spring/emojis');
      expect(screen.getByTestId('emoji-count')).toBeInTheDocument();
    });

    it('should display the theme', () => {
      renderUI('/configuration/themes/spring/general');

      fireEvent.click(screen.getByRole('button', { name: '👁️ Display it' }));

      expect(useThemeStore.getState().selection).toBe('spring');
      expect(screen.getByText('Displayed')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: '👁️ Display it' })).not.toBeInTheDocument();
    });

    it('should make a copy', () => {
      renderUI('/configuration/themes/spring/general');

      fireEvent.click(screen.getByRole('button', { name: '📑 Make a copy' }));

      expect(location()).toBe('/configuration/themes/new?from=spring');
    });

    it('should undo all the changes of a theme after confirmation', () => {
      customizations.setColor('spring', 'primary', '#000000');
      renderUI('/configuration/themes/spring/general');

      fireEvent.click(screen.getByRole('button', { name: '↺ Undo all changes' }));
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Keep them' }));
      expect(theme('spring')?.isCustomized).toBe(true);

      fireEvent.click(screen.getByRole('button', { name: '↺ Undo all changes' }));
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '↺ Undo them' }));
      expect(theme('spring')?.isCustomized).toBe(false);
      expect(screen.queryByRole('button', { name: '↺ Undo all changes' })).not.toBeInTheDocument();
    });

    it('should only delete the themes of the player, after confirmation, and stop displaying them', () => {
      const id = createUnicorn();
      useThemeStore.setState({ selection: id });
      renderUI(`/configuration/themes/${id}/general`);

      fireEvent.click(screen.getByRole('button', { name: '🗑️ Delete' }));
      expect(screen.getByRole('dialog')).toHaveTextContent('The games played with it stay in the statistics.');
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '🗑️ Delete' }));

      expect(customizations.get().customThemes).toHaveLength(0);
      expect(useThemeStore.getState().selection).toBe('auto');
      expect(location()).toBe('/configuration/themes');
    });

    it('should not offer to delete a built-in theme', () => {
      renderUI('/configuration/themes/spring/general');

      expect(screen.queryByRole('button', { name: '🗑️ Delete' })).not.toBeInTheDocument();
    });
  });

  describe('General tab', () => {
    it('should rename a theme of the player and change its icon, explaining refused values', async () => {
      const id = createUnicorn();
      renderUI(`/configuration/themes/${id}/general`);
      const name = screen.getByLabelText('Name');

      fireEvent.change(name, { target: { value: 'Unicorn dreams' } });
      expect(theme(id)?.name).toBe('Unicorn dreams');
      expect(screen.getByRole('heading', { name: 'Unicorn dreams' })).toBeInTheDocument();

      fireEvent.change(name, { target: { value: 'Summer' } });
      expect(screen.getByRole('alert')).toHaveTextContent('There is already a theme called "Summer".');
      expect(theme(id)?.name).toBe('Unicorn dreams');
      fireEvent.blur(name);
      expect(name).toHaveValue('Unicorn dreams');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();

      await chooseIcon('octopus', 'octopus');
      expect(theme(id)?.icon).toBe('🐙');
      expect(screen.getByTestId('emoji-icon-value')).toHaveTextContent('🐙');
    });

    it('should keep the name and icon of the built-in themes', () => {
      renderUI('/configuration/themes/spring/general');

      expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
      expect(screen.getByText(/Built-in themes keep their name and icon/)).toBeInTheDocument();
    });

    it('should sum the theme up, with a preview', () => {
      const id = createUnicorn('halloween');
      customizations.setBackgroundColor(id, '#123456');
      renderUI(`/configuration/themes/${id}/general`);

      expect(screen.getByText('Your theme, based on 🎃 Halloween')).toBeInTheDocument();
      expect(screen.getByText('🎨 Colour #123456')).toBeInTheDocument();
      expect(screen.getByText('easy 4 × 4, medium 6 × 4, difficult 6 × 5')).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Preview of the Unicorn colours' })).toHaveTextContent('🦄 Unicorn Edition');
    });
  });

  describe('Background tab', () => {
    it('should choose the scene of a built-in theme, its own being the default', () => {
      renderUI('/configuration/themes/autumn/background');
      expect(screen.getByRole('radio', { name: /Autumn scene/ })).toBeChecked();
      expect(screen.getByRole('radio', { name: /Autumn scene/ }).closest('label')).toHaveTextContent('Default');

      fireEvent.click(screen.getByRole('radio', { name: /Winter scene/ }));
      expect(theme('autumn')?.background).toEqual({ kind: 'scene', scene: 'winter' });

      fireEvent.click(screen.getByRole('radio', { name: /Plain/ }));
      expect(theme('autumn')?.background).toEqual({ kind: 'plain' });
      expect(screen.getAllByRole('radio')).toHaveLength(8);
    });

    it('should pause and play the background animation (all themes)', () => {
      renderUI('/configuration/themes/autumn/background');
      const animate = screen.getByRole('checkbox', { name: 'Animate the background (all themes)' });
      expect(animate).toBeChecked();

      fireEvent.click(animate);

      expect(useThemeStore.getState().animationsPaused).toBe(true);
    });
  });

  describe('Background tab of the themes of the player', () => {
    const upload = async (file: File) => {
      fireEvent.change(screen.getByLabelText(/Choose (a|another) background image/), { target: { files: [file] } });
      // Reading the file is asynchronous.
      await waitFor(() => expect(screen.getByRole('status')).not.toHaveTextContent('Loading'));
    };
    const gif = () => new File([new Uint8Array(300)], 'dots.gif', { type: 'image/gif' });

    beforeEach(() => {
      vi.mocked(decodeImage).mockReset().mockResolvedValue({ width: 80, height: 80, still: () => 'data:image/png;base64,STILL' });
    });

    it('should offer a colour and an image instead of the animated scenes', () => {
      const id = createUnicorn();
      renderUI(`/configuration/themes/${id}/background`);

      expect(screen.queryByRole('radio', { name: /scene/ })).not.toBeInTheDocument();
      expect(screen.getByLabelText('Background colour code')).toHaveValue(defaultBackgroundColor(themes.spring.colors));
      expect(screen.getByText('Choose an image')).toBeInTheDocument();
    });

    it('should change the colour, and go back to the default one', () => {
      const id = createUnicorn();
      renderUI(`/configuration/themes/${id}/background`);

      fireEvent.change(screen.getByLabelText('Background colour'), { target: { value: '#fff3e0' } });
      expect(theme(id)?.background).toEqual({ kind: 'custom', color: '#FFF3E0' });
      expect(screen.getByTestId('background-preview')).toHaveStyle({ backgroundColor: '#FFF3E0' });

      fireEvent.click(screen.getByRole('button', { name: /Default/ }));
      expect(theme(id)?.background).toEqual({ kind: 'custom', color: defaultBackgroundColor(themes.spring.colors) });
    });

    it('should upload an image (a GIF here), choose how it covers the screen, and remove it', async () => {
      const id = createUnicorn();
      renderUI(`/configuration/themes/${id}/background`);

      await upload(gif());

      expect(theme(id)?.background).toMatchObject({ kind: 'custom', image: { fit: 'cover' } });
      expect(screen.getByTestId('background-image-details')).toHaveTextContent('dots.gif80 × 80 px · 300 B · GIF: still when the animations are paused');
      expect(screen.getByRole('radio', { name: /Fill/ })).toBeChecked();

      fireEvent.click(screen.getByRole('radio', { name: /Repeat/ }));
      expect(theme(id)?.background).toMatchObject({ image: { fit: 'tile' } });

      fireEvent.click(screen.getByRole('button', { name: '🗑️ Remove the image' }));
      expect(theme(id)?.background).toEqual({ kind: 'custom', color: expect.any(String) });
      expect(screen.queryByTestId('background-image-details')).not.toBeInTheDocument();
    });

    it('should explain why an image is refused', async () => {
      const id = createUnicorn();
      renderUI(`/configuration/themes/${id}/background`);

      await upload(new File(['<svg/>'], 'drawing.svg', { type: 'image/svg+xml' }));
      expect(screen.getByRole('status')).toHaveTextContent('Choose a PNG, JPEG, WebP or GIF image.');

      vi.mocked(decodeImage).mockRejectedValue(new Error('EncodingError'));
      await upload(new File(['not a png'], 'fake.png', { type: 'image/png' }));
      expect(screen.getByRole('status')).toHaveTextContent('This file could not be read as an image.');
      expect(theme(id)?.background).not.toHaveProperty('image');
    });

    it('should accept an image dropped on the zone', async () => {
      const id = createUnicorn();
      renderUI(`/configuration/themes/${id}/background`);

      fireEvent.drop(screen.getByText('Choose an image'), { dataTransfer: { files: [gif()] } });

      await waitFor(() => expect(theme(id)?.background).toMatchObject({ image: { fit: 'cover' } }));
    });

    it('should sum the image up in the General tab', async () => {
      const id = createUnicorn();
      renderUI(`/configuration/themes/${id}/background`);
      await upload(gif());

      fireEvent.click(screen.getByRole('link', { name: 'General' }));

      expect(screen.getByText(/🖼️ dots\.gif \(fill\) on #/)).toBeInTheDocument();
    });
  });

  describe('Colours tab', () => {
    it('should change colours with the picker or a hex code, mark and reset them', () => {
      renderUI('/configuration/themes/autumn/colors');

      fireEvent.change(screen.getByLabelText('Quaternary colour'), { target: { value: '#1e88e5' } });
      expect(theme('autumn')?.colors.quaternary).toBe('#1E88E5');
      expect(within(screen.getByTestId('color-quaternary')).getByText('changed')).toBeInTheDocument();
      expect(screen.getByTestId('theme-preview').style.getPropertyValue('--color-quaternary')).toBe('#1E88E5');

      const code = screen.getByLabelText('Primary colour code');
      fireEvent.change(code, { target: { value: '#12' } });
      expect(code).toHaveAttribute('aria-invalid', 'false'); // being typed
      fireEvent.change(code, { target: { value: '#12345G' } });
      expect(code).toHaveAttribute('aria-invalid', 'true');
      fireEvent.change(code, { target: { value: '#123456' } });
      expect(theme('autumn')?.colors.primary).toBe('#123456');

      fireEvent.click(screen.getByRole('button', { name: 'Reset the primary colour' }));
      expect(theme('autumn')?.colors.primary).toBe(themes.autumn.colors.primary);
      fireEvent.click(screen.getByText('↺ Reset the colours'));
      expect(theme('autumn')?.isCustomized).toBe(false);
    });

    it('should warn when white text becomes hard to read on a button colour', () => {
      renderUI('/configuration/themes/autumn/colors');
      expect(screen.queryByText(/White text is hard to read/)).not.toBeInTheDocument();

      fireEvent.change(screen.getByLabelText('Secondary colour code'), { target: { value: '#F0F0F0' } });

      expect(within(screen.getByTestId('color-secondary')).getByText(/White text is hard to read/)).toBeInTheDocument();
    });

    it('should reset the colours of a theme of the player to those of its base', () => {
      const id = createUnicorn('summer');
      customizations.setColor(id, 'stamp', '#000000');
      renderUI(`/configuration/themes/${id}/colors`);

      fireEvent.click(screen.getByText('↺ Reset the colours'));

      expect(theme(id)?.colors).toEqual(themes.summer.colors);
    });
  });

  describe('Emojis tab', () => {
    const spring = themes.spring.emojis;
    const picker = () => within(screen.getByRole('region', { name: 'Emojis of the cards' }));
    const chips = () => screen.getAllByTestId('selected-emoji').map((chip) => chip.textContent?.replace('✕', ''));
    /** Renders the tab and waits for the emoji list of the picker. */
    const renderTab = async (id = 'spring') => {
      renderUI(`/configuration/themes/${id}/emojis`);
      await screen.findByRole('tab', { name: 'Animals & nature' });
    };

    it('should show the emojis on the cards, and how many are needed', async () => {
      await renderTab();

      expect(chips()).toEqual(spring);
      expect(screen.getByTestId('emoji-count')).toHaveTextContent('24 emojis selected. At least 15 needed: the biggest board (difficult) has 15 pairs.');
    });

    it('should open the picker on the emojis of the theme, all selected', async () => {
      await renderTab();

      expect(picker().getByRole('tab', { name: 'Emojis of the theme' })).toHaveAttribute('aria-selected', 'true');
      expect(picker().getByRole('tabpanel').querySelectorAll('button[aria-pressed="true"]')).toHaveLength(spring.length);
    });

    it('should not offer the card back icon anywhere in the picker', async () => {
      await renderTab();

      fireEvent.change(picker().getByRole('searchbox', { name: 'Search emojis' }), { target: { value: 'cherry blossom' } });

      const icon = await picker().findByRole('button', { name: 'cherry blossom' });
      expect(icon).toBeDisabled();
      expect(icon).toHaveAttribute('title', '🌸 is the card back icon: it cannot be on the cards');
    });

    it('should browse the categories, with their subcategories', async () => {
      await renderTab();

      fireEvent.click(picker().getByRole('tab', { name: 'Animals & nature' }));

      expect(picker().getByRole('tab', { name: 'Animals & nature' })).toHaveAttribute('aria-selected', 'true');
      expect(picker().getByRole('heading', { name: 'Mammals' })).toBeInTheDocument();
      expect(picker().getByRole('heading', { name: 'Birds' })).toBeInTheDocument();
      expect(picker().getByRole('button', { name: 'cat face' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('should add an emoji found with the search, after the theme ones, and remove it from the picker', async () => {
      await renderTab();

      await pickEmoji('cat', 'cat face');
      expect(theme('spring')?.emojis).toEqual([...spring, '🐱']);
      expect(picker().getByRole('button', { name: 'cat face' })).toHaveAttribute('aria-pressed', 'true');

      fireEvent.click(picker().getByRole('button', { name: 'cat face' }));
      expect(theme('spring')?.isCustomized).toBe(false);
    });

    it('should remove an emoji with its ✕, and put it back in its place from the picker', async () => {
      await renderTab();

      fireEvent.click(screen.getByRole('button', { name: `Remove ${spring[3]}` }));
      expect(chips()).toEqual(spring.filter((e) => e !== spring[3]));

      fireEvent.click(picker().getByRole('tabpanel').querySelectorAll('button')[3]);
      expect(chips()).toEqual(spring); // the theme emojis keep their order
    });

    it('should recognise the theme emojis written without their variation selector', async () => {
      await renderTab();

      // Spring has "☔" (U+2614); the picker has "☔️" (U+2614 U+FE0F): the same emoji.
      fireEvent.change(picker().getByRole('searchbox', { name: 'Search emojis' }), { target: { value: 'umbrella rain' } });

      expect(await picker().findByRole('button', { name: 'umbrella with rain drops' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('should not let the selection go below the pairs of the biggest board', async () => {
      await renderTab();

      spring.slice(0, 9).forEach((emoji) => fireEvent.click(screen.getByRole('button', { name: `Remove ${emoji}` }))); // 24 -> 15

      expect(screen.getByText(/The selection is at its minimum/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: `Remove ${spring[9]}` })).toBeDisabled();
      const selectedInPicker = picker().getByRole('tabpanel').querySelector('button[aria-pressed="true"]') as HTMLButtonElement;
      expect(selectedInPicker).toBeDisabled();
      expect(selectedInPicker).toHaveAttribute('title', 'At least 15 emojis are needed: add others before removing this one');
    });

    it('should follow the board sizes of the theme for the minimum', async () => {
      customizations.setBoardSize('spring', 'difficult', { columns: 8, rows: 5 });
      await renderTab();

      expect(screen.getByTestId('emoji-count')).toHaveTextContent('At least 20 needed: the biggest board (difficult) has 20 pairs.');
    });

    it('should add all the theme emojis back, and reset', async () => {
      await renderTab();
      fireEvent.click(screen.getByRole('button', { name: `Remove ${spring[0]}` }));
      await pickEmoji('dog face', 'dog face');

      fireEvent.click(screen.getByText('✅ Add all the emojis of the theme'));
      expect(theme('spring')?.emojis).toEqual([...spring, '🐶']);

      fireEvent.click(screen.getByText('↺ Reset the emojis'));
      expect(theme('spring')?.isCustomized).toBe(false);
    });

    it('should not offer the icon of a theme of the player for the cards', async () => {
      const created = customizations.createTheme({ name: 'Bee', icon: spring[7], from: 'spring' });
      if (!created.ok) throw new Error(created.error);
      await renderTab(created.id);

      const icon = picker().getByRole('button', { name: 'honeybee' });
      expect(icon).toBeDisabled();
      expect(icon).toHaveAttribute('title', `${spring[7]} is the card back icon: it cannot be on the cards`);
      expect(picker().getByRole('tab', { name: 'Emojis of Spring' })).toBeInTheDocument();
    });

    it('should not reset to too few emojis for the boards', async () => {
      customizations.setEmojis('spring', [...spring, '🐱', '🐶', '🦊', '🐻']);
      customizations.setBoardSize('spring', 'difficult', { columns: 7, rows: 8 }); // 28 pairs
      await renderTab();

      expect(screen.getByText('↺ Reset the emojis').closest('button')).toBeDisabled();
      expect(screen.getByText(/make it smaller first to reset/)).toBeInTheDocument();
    });
  });

  describe('Board sizes tab', () => {
    const editor = (level: string) => within(screen.getByTestId(`board-size-${level}`));
    const click = (level: string, label: string, times = 1) => {
      for (let i = 0; i < times; i++) fireEvent.click(editor(level).getByRole('button', { name: label }));
    };

    it('should show the size of every level', () => {
      renderUI('/configuration/themes/spring/boards');

      expect(editor('easy').getByLabelText('Columns')).toHaveTextContent('4');
      expect(editor('difficult').getByLabelText('Rows')).toHaveTextContent('5');
      expect(editor('difficult').getByText('30 cards, 15 pairs')).toBeInTheDocument();
      expect(editor('difficult').getByRole('img')).toHaveAccessibleName('6 columns by 5 rows: 30 cards');
      expect(screen.getByText(/the theme has 24 emojis/)).toBeInTheDocument();
    });

    it('should save valid sizes right away, and show but not save invalid ones', () => {
      renderUI('/configuration/themes/spring/boards');

      click('easy', 'More columns'); // 5 x 4: saved
      click('easy', 'More rows'); // 5 x 5: odd
      expect(editor('easy').getByRole('alert')).toHaveTextContent('the number of cards must be even');
      expect(editor('easy').getByRole('alert')).toHaveTextContent('Not saved: the game keeps 5 × 4.');
      expect(theme('spring')?.boardSizes.easy).toEqual({ columns: 5, rows: 4 });

      click('easy', 'More rows'); // 5 x 6: saved
      expect(editor('easy').queryByRole('alert')).not.toBeInTheDocument();
      expect(theme('spring')?.boardSizes.easy).toEqual({ columns: 5, rows: 6 });
      expect(theme('winter')?.boardSizes.easy).toEqual({ columns: 4, rows: 4 }); // other themes keep theirs
    });

    it('should not allow more pairs than the theme has emojis', () => {
      renderUI('/configuration/themes/spring/boards');

      click('medium', 'More columns', 2); // 8 x 4 = 16 pairs
      click('medium', 'More rows', 3); // 8 x 7 = 28 pairs > 24

      expect(editor('medium').getByRole('alert')).toHaveTextContent('28 pairs needed, but the theme only has 24 emojis.');
      expect(theme('spring')?.boardSizes.medium).toEqual({ columns: 8, rows: 6 });
    });

    it('should go back to the default size of one level, or of all of them', () => {
      customizations.setBoardSize('spring', 'easy', { columns: 2, rows: 2 });
      customizations.setBoardSize('spring', 'medium', { columns: 8, rows: 4 });
      renderUI('/configuration/themes/spring/boards');

      fireEvent.click(editor('easy').getByText('↺ Back to 4 × 4'));
      expect(theme('spring')?.boardSizes.easy).toEqual({ columns: 4, rows: 4 });
      expect(editor('easy').getByLabelText('Columns')).toHaveTextContent('4');

      fireEvent.click(screen.getByText('↺ Reset all board sizes'));
      expect(theme('spring')?.isCustomized).toBe(false);
      expect(editor('medium').getByLabelText('Columns')).toHaveTextContent('6');
    });

    it('should not go back to a default size the emojis cannot fill', () => {
      ['easy', 'medium', 'difficult'].forEach((level) => customizations.setBoardSize('spring', level, { columns: 2, rows: 3 }));
      customizations.setEmojis('spring', ['🐱', '🐶', '🦊']);
      renderUI('/configuration/themes/spring/boards');

      expect(editor('easy').getByText('↺ Back to 4 × 4')).toBeDisabled();
      expect(screen.getByText('↺ Reset all board sizes').closest('button')).toBeDisabled();
    });
  });

  it('should follow changes made elsewhere (e.g. the theme deleted from another tab)', () => {
    const id = createUnicorn();
    renderUI(`/configuration/themes/${id}/colors`);

    act(() => {
      customizations.deleteTheme(id);
    });

    expect(location()).toBe('/configuration/themes');
  });
});

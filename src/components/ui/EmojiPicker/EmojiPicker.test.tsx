import { describe, it, expect, vi, afterEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';

import * as emojiData from '../../../data/emojiData';
import { EmojiPicker } from './EmojiPicker';
import { EmojiIconField } from './EmojiIconField';

const search = (text: string) => fireEvent.change(screen.getByRole('searchbox', { name: 'Search emojis' }), { target: { value: text } });
const loaded = () => screen.findByRole('tab', { name: 'Flags' });

describe('EmojiPicker', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderPicker = (props: Partial<Parameters<typeof EmojiPicker>[0]> = {}) => {
    const onPick = vi.fn();
    render(<EmojiPicker label="Emojis" isSelected={() => false} onPick={onPick} {...props} />);
    return onPick;
  };

  it('should show the categories as tabs, the first one open', async () => {
    renderPicker();
    await loaded();

    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      '😀Smileys & emotion', '👋People & body', '🐻Animals & nature', '🍔Food & drink', '✈️Travel & places',
      '⚽Activities', '💡Objects', '❤️Symbols', '🏁Flags',
    ]);
    expect(screen.getByRole('tab', { name: 'Smileys & emotion' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveAccessibleName('Smileys & emotion');
    expect(within(screen.getByRole('tabpanel')).getByRole('heading', { name: 'Smiling' })).toBeInTheDocument();
  });

  it('should move between tabs with the arrow keys, Home and End', async () => {
    renderPicker();
    await loaded();
    const tablist = screen.getByRole('tablist');

    fireEvent.keyDown(tablist, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'People & body' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'People & body' })).toHaveFocus();

    fireEvent.keyDown(tablist, { key: 'End' });
    expect(screen.getByRole('tab', { name: 'Flags' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(tablist, { key: 'ArrowRight' }); // wraps around
    expect(screen.getByRole('tab', { name: 'Smileys & emotion' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(tablist, { key: 'ArrowLeft' });
    expect(screen.getByRole('tab', { name: 'Flags' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(tablist, { key: 'Home' });
    expect(screen.getByRole('tab', { name: 'Smileys & emotion' })).toHaveAttribute('aria-selected', 'true');
  });

  it('should search names and keywords by the start of their words, across all categories', async () => {
    renderPicker();
    await loaded();

    search('cat face');
    const results = within(screen.getByRole('tabpanel'));
    expect(results.getByText('11 emojis found.')).toBeInTheDocument();
    expect(results.getByRole('button', { name: 'cat face' })).toBeInTheDocument();
    expect(results.getByRole('button', { name: 'grinning cat' })).toBeInTheDocument(); // keyword "face"
    expect(results.queryByRole('button', { name: 'woozy face' })).not.toBeInTheDocument(); // "intoxicated" contains "cat"
    expect(results.getByRole('group', { name: '😀 Smileys & emotion' })).toBeInTheDocument();
    expect(results.getByRole('group', { name: '🐻 Animals & nature' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Smileys & emotion' })).toHaveAttribute('aria-selected', 'false');
  });

  it('should find an emoji typed or pasted in the search, and say when nothing is found', async () => {
    renderPicker();
    await loaded();

    search('🦄');
    expect(within(screen.getByRole('tabpanel')).getAllByRole('button').map((b) => b.textContent)).toEqual(['🦄']);

    search('zzzz');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('No emoji found for "zzzz".');
  });

  it('should go back to a category when a tab is clicked during a search', async () => {
    renderPicker();
    await loaded();
    search('cat');

    fireEvent.click(screen.getByRole('tab', { name: 'Food & drink' }));

    expect(screen.getByRole('searchbox', { name: 'Search emojis' })).toHaveValue('');
    expect(screen.getByRole('tabpanel')).toHaveAccessibleName('Food & drink');
  });

  it('should show the extra groups first, even before the emoji list is loaded, with the names once it is', async () => {
    renderPicker({ extraGroups: [{ key: 'theme', label: 'Theme emojis', icon: '🌸', emojis: ['🐝', '🌷'] }] });

    expect(screen.getByRole('tab', { name: 'Theme emojis' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Loading the emojis…')).toBeInTheDocument();
    expect(within(screen.getByRole('tabpanel')).getAllByRole('button').map((b) => b.textContent)).toEqual(['🐝', '🌷']);

    await loaded();
    expect(screen.getByRole('button', { name: 'honeybee' })).toBeInTheDocument();
    expect(screen.queryByText('Loading the emojis…')).not.toBeInTheDocument();
  });

  it('should show what is selected, what cannot be clicked and why, and tell what was clicked', async () => {
    const onPick = renderPicker({
      isSelected: (emoji) => emoji === '😀',
      disabledReason: (emoji) => (emoji === '😃' ? 'Not this one' : null),
    });
    await loaded();

    expect(screen.getByRole('button', { name: 'grinning face' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'grinning face with big eyes' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'grinning face with big eyes' })).toHaveAttribute('title', 'Not this one');

    fireEvent.click(screen.getByRole('button', { name: 'grinning face' }));
    expect(onPick).toHaveBeenCalledWith('😀');
  });

  it('should say when the emoji list cannot be loaded', async () => {
    vi.spyOn(emojiData, 'loadEmojiGroups').mockRejectedValue(new Error('offline'));
    renderPicker({ extraGroups: [{ key: 'theme', label: 'Theme emojis', icon: '🌸', emojis: ['🐝'] }] });

    expect(await screen.findByText(/The emoji list could not be loaded/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '🐝' })).toBeInTheDocument(); // the extra groups still work
  });
});

describe('EmojiIconField', () => {
  it('should show the emoji, and open the picker to choose another one, closed once chosen', async () => {
    const onChange = vi.fn(() => null);
    render(<EmojiIconField label="Icon" value="⭐" hint="Card backs." onChange={onChange} />);
    expect(screen.getByTestId('emoji-icon-value')).toHaveTextContent('⭐');
    expect(screen.getByRole('button', { name: 'Change the icon' })).toHaveAccessibleDescription('Card backs.');

    fireEvent.click(screen.getByRole('button', { name: 'Change the icon' }));
    expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute('aria-expanded', 'true');
    search('unicorn');
    fireEvent.click(await screen.findByRole('button', { name: 'unicorn' }));

    expect(onChange).toHaveBeenCalledWith('🦄');
    expect(screen.queryByRole('region', { name: 'Choose the icon' })).not.toBeInTheDocument();
  });

  it('should keep the picker open and explain a refused emoji', async () => {
    render(<EmojiIconField label="Icon" value="⭐" onChange={() => 'Not this one.'} />);
    fireEvent.click(screen.getByRole('button', { name: 'Change the icon' }));
    search('unicorn');

    fireEvent.click(await screen.findByRole('button', { name: 'unicorn' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Not this one.');
    expect(screen.getByRole('region', { name: 'Choose the icon' })).toBeInTheDocument();
  });

  it('should mark the current emoji in the picker', async () => {
    render(<EmojiIconField label="Icon" value="🦄" onChange={() => null} />);
    fireEvent.click(screen.getByRole('button', { name: 'Change the icon' }));
    search('unicorn');

    expect(await screen.findByRole('button', { name: 'unicorn' })).toHaveAttribute('aria-pressed', 'true');
  });
});

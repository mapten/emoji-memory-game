import { describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import { gameHistory } from '../../../database/gameHistory.repository';
import { ConfigurationSection } from '../../../models/configurationSection.model';
import { Configuration } from './Configuration';
import { configurationSections } from './configurationSections';

const Location = () => <div data-testid="location">{useLocation().pathname}</div>;

const sections: ConfigurationSection[] = [
  { id: 'first', title: 'First', icon: '1️⃣', description: 'The first section.', component: () => <div>First content</div> },
  { id: 'second', title: 'Second', icon: '2️⃣', description: 'The second section.', component: () => <div>Second content</div> },
];

const renderUI = (path: string, props: { sections?: ConfigurationSection[] } = { sections }) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/" element={<div>Home page</div>} />
      <Route path="/configuration" element={<Configuration {...props} />} />
      <Route path="/configuration/:sectionId/*" element={<Configuration {...props} />} />
    </Routes>
    <Location />
  </MemoryRouter>,
);

describe('Configuration', () => {
  beforeEach(() => {
    gameHistory.clear();
  });

  it('should list every section in the menu', () => {
    renderUI('/configuration/first');

    const menu = screen.getByRole('navigation', { name: 'Configuration sections' });
    expect(menu).toHaveTextContent('1️⃣First2️⃣Second');
  });

  it('should show the selected section and mark it as current in the menu', () => {
    renderUI('/configuration/second');

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Second');
    expect(screen.getByText('The second section.')).toBeInTheDocument();
    expect(screen.getByText('Second content')).toBeInTheDocument();
    expect(screen.queryByText('First content')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Second' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'First' })).not.toHaveAttribute('aria-current');
  });

  it('should switch sections from the menu', () => {
    renderUI('/configuration/first');

    fireEvent.click(screen.getByRole('link', { name: 'Second' }));

    expect(screen.getByText('Second content')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/configuration/second');
  });

  it.each(['/configuration', '/configuration/unknown'])('should open the first section for %s', (path) => {
    renderUI(path);

    expect(screen.getByText('First content')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/configuration/first');
  });

  it('should go back to the home page', () => {
    renderUI('/configuration/first');

    fireEvent.click(screen.getByText('⬅️ Back to home'));

    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('should let a section have its own pages', () => {
    renderUI('/configuration/second/some/page');

    expect(screen.getByText('Second content')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Second' })).toHaveAttribute('aria-current', 'page');
  });

  it('should offer the statistics and the themes in the application', () => {
    expect(configurationSections.map((section) => section.id)).toEqual(['statistics', 'themes']);
    // Ids are used in the address.
    configurationSections.forEach((section) => expect(section.id).toMatch(/^[a-z-]+$/));
  });

  it('should open the statistics by default in the application', () => {
    expect(configurationSections[0].id).toBe('statistics');

    renderUI('/configuration', {});

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('📊 Statistics');
    expect(screen.getByTestId('location')).toHaveTextContent('/configuration/statistics');
  });
});

/**
 * Tests for TodoFilters: renders the three filter buttons with correct counts
 * and reports the selected filter through the change callback.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TodoFilters } from './TodoFilters';
import { FILTERS } from '../../lib/messages';

describe('TodoFilters', () => {
  const counts = { all: 3, active: 2, completed: 1 };

  it('renders each filter label with its count', () => {
    render(
      <TodoFilters filter="all" counts={counts} onFilterChange={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: /^الكل/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^غير مكتملة/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^مكتملة/ })).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('marks the active filter as pressed', () => {
    render(
      <TodoFilters filter="completed" counts={counts} onFilterChange={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: /^مكتملة/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: /^الكل/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('reports the selected filter on click', () => {
    const onFilterChange = vi.fn();
    render(
      <TodoFilters filter="all" counts={counts} onFilterChange={onFilterChange} />,
    );

    fireEvent.click(screen.getByRole('button', { name: /^غير مكتملة/ }));

    expect(onFilterChange).toHaveBeenCalledWith('active');
    expect(FILTERS.active).toBe('غير مكتملة');
  });
});

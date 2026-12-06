/**
 * Pure helpers for filtering and counting to-dos.
 *
 * These are deliberately free of React so they can be unit-tested and reused
 * by any future view (e.g. Gamification badges) without touching state.
 */

import type { Filter, Todo } from '../types/todo';

/** The canonical filter order used by the segmented control. */
export const FILTER_ORDER: Filter[] = ['all', 'active', 'completed'];

/** Return the to-dos that belong to a given filter. */
export function filterTodos(todos: Todo[], filter: Filter): Todo[] {
  switch (filter) {
    case 'active':
      return todos.filter((todo) => !todo.completed);
    case 'completed':
      return todos.filter((todo) => todo.completed);
    default:
      return todos;
  }
}

/** Count to-dos per filter (all / active / completed). */
export function countByFilter(todos: Todo[]): Record<Filter, number> {
  const active = todos.reduce((sum, todo) => sum + (todo.completed ? 0 : 1), 0);
  return {
    all: todos.length,
    active,
    completed: todos.length - active,
  };
}

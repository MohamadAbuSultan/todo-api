/**
 * Domain types shared across the frontend.
 */

/** A single to-do item as returned by the backend. */
export interface Todo {
  id: string;
  title: string;
  completed: boolean;
}

/** The three client-side view filters. */
export type Filter = 'all' | 'active' | 'completed';

/** The fields an update may change; mirrors the backend's PATCH contract. */
export type TodoPatch = Partial<Pick<Todo, 'title' | 'completed'>>;

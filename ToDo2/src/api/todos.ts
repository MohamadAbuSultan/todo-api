/**
 * Typed operations over the To-Do API.
 *
 * Every function targets a relative `/todos` path that the Vite dev proxy
 * forwards to the backend, so the browser never makes a cross-origin request.
 */

import { apiFetch } from './http';
import type { Todo, TodoPatch } from '../types/todo';

/** List all to-dos in creation order. */
export function listTodos(): Promise<Todo[]> {
  return apiFetch<Todo[]>('/todos');
}

/** Create a to-do; the backend assigns the id and starts it as not completed. */
export function createTodo(title: string): Promise<Todo> {
  return apiFetch<Todo>('/todos', {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

/** Update a to-do's title and/or completion state. */
export function updateTodo(id: string, patch: TodoPatch): Promise<Todo> {
  return apiFetch<Todo>(`/todos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

/** Delete a to-do; the backend returns the deleted item. */
export function deleteTodo(id: string): Promise<Todo> {
  return apiFetch<Todo>(`/todos/${id}`, {
    method: 'DELETE',
  });
}

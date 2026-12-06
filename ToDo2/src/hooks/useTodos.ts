/**
 * useTodos: the single source of to-do state and mutations.
 *
 * Responsibilities:
 * - Load the initial list from the API (with `loading` / `error`).
 * - Expose add / toggle / edit / remove actions.
 * - Apply optimistic updates for toggle, edit, and remove, and roll them back
 *   (toast + state) when the corresponding request fails.
 * - Track in-flight per-item ids in `pendingIds` so the UI can disable the
 *   affected row while a mutation is running (prevents double-toggle races).
 * - Reconcile the list on a 404 (the item no longer exists server-side).
 *
 * The server is the source of truth: `create` is not optimistic because the
 * backend assigns the id, so the new item is appended from the response.
 */

import { useCallback, useEffect, useState } from 'react';
import type { Filter, Todo } from '../types/todo';
import { listTodos, createTodo, updateTodo, deleteTodo } from '../api/todos';
import { ApiError } from '../api/http';
import { NETWORK_ERROR_MESSAGE, TOASTS } from '../lib/messages';
import type { ToastApi } from './useToast';

/** Pick a user-facing Arabic message from an error or a fallback. */
function toMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

export interface UseTodosResult {
  todos: Todo[];
  loading: boolean;
  error: string | null;
  pendingIds: ReadonlySet<string>;
  filter: Filter;
  setFilter: (filter: Filter) => void;
  reload: () => Promise<void>;
  add: (title: string) => Promise<boolean>;
  toggle: (id: string) => Promise<void>;
  edit: (id: string, title: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export function useTodos(toast: ToastApi): UseTodosResult {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const [filter, setFilter] = useState<Filter>('all');

  const refresh = useCallback(async () => {
    try {
      setTodos(await listTodos());
    } catch {
      // Silent reconciliation: keep the current list when refresh fails.
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTodos(await listTodos());
    } catch (e) {
      setError(toMessage(e, NETWORK_ERROR_MESSAGE));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const beginPending = useCallback((id: string) => {
    setPendingIds((prev) => new Set(prev).add(id));
  }, []);

  const endPending = useCallback((id: string) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const add = useCallback(
    async (title: string): Promise<boolean> => {
      try {
        const created = await createTodo(title);
        setTodos((prev) => [...prev, created]);
        toast.pushToast('success', TOASTS.added);
        return true;
      } catch (e) {
        toast.pushToast('error', toMessage(e, TOASTS.addFailed));
        return false;
      }
    },
    [toast],
  );

  const toggle = useCallback(
    async (id: string) => {
      const target = todos.find((todo) => todo.id === id);
      if (!target) return;

      const nextCompleted = !target.completed;

      // Optimistic: flip the item immediately, then reconcile with the server.
      setTodos((prev) =>
        prev.map((todo) =>
          todo.id === id ? { ...todo, completed: nextCompleted } : todo,
        ),
      );
      beginPending(id);

      try {
        const updated = await updateTodo(id, { completed: nextCompleted });
        setTodos((prev) => prev.map((todo) => (todo.id === id ? updated : todo)));
      } catch (e) {
        setTodos((prev) => prev.map((todo) => (todo.id === id ? target : todo)));
        if (isNotFound(e)) {
          await refresh();
        } else {
          toast.pushToast('error', toMessage(e, TOASTS.toggleFailed));
        }
      } finally {
        endPending(id);
      }
    },
    [todos, beginPending, endPending, refresh, toast],
  );

  const edit = useCallback(
    async (id: string, title: string) => {
      const trimmed = title.trim();
      const target = todos.find((todo) => todo.id === id);
      if (!target || trimmed === '' || trimmed === target.title) return;

      setTodos((prev) =>
        prev.map((todo) => (todo.id === id ? { ...todo, title: trimmed } : todo)),
      );
      beginPending(id);

      try {
        const updated = await updateTodo(id, { title: trimmed });
        setTodos((prev) => prev.map((todo) => (todo.id === id ? updated : todo)));
        toast.pushToast('success', TOASTS.editSaved);
      } catch (e) {
        setTodos((prev) => prev.map((todo) => (todo.id === id ? target : todo)));
        if (isNotFound(e)) {
          await refresh();
        } else {
          toast.pushToast('error', toMessage(e, TOASTS.editFailed));
        }
      } finally {
        endPending(id);
      }
    },
    [todos, beginPending, endPending, refresh, toast],
  );

  const remove = useCallback(
    async (id: string) => {
      const index = todos.findIndex((todo) => todo.id === id);
      if (index === -1) return;
      const target = todos[index];

      // Optimistic: remove immediately, restoring to the same index on failure.
      setTodos((prev) => prev.filter((todo) => todo.id !== id));
      beginPending(id);

      try {
        await deleteTodo(id);
        toast.pushToast('success', TOASTS.removed);
      } catch (e) {
        setTodos((prev) => {
          const next = [...prev];
          next.splice(Math.min(index, next.length), 0, target);
          return next;
        });
        if (isNotFound(e)) {
          await refresh();
        } else {
          toast.pushToast('error', toMessage(e, TOASTS.deleteFailed));
        }
      } finally {
        endPending(id);
      }
    },
    [todos, beginPending, endPending, refresh, toast],
  );

  return {
    todos,
    loading,
    error,
    pendingIds,
    filter,
    setFilter,
    reload: load,
    add,
    toggle,
    edit,
    remove,
  };
}

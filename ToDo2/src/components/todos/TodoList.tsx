/**
 * TodoList: renders the filtered to-do list, or the loading skeleton, the
 * load-error state, or an empty state. Items animate in/out via AnimatePresence.
 */

import { AnimatePresence } from 'framer-motion';
import type { Filter, Todo } from '../../types/todo';
import { filterTodos } from '../../lib/todos';
import { LOAD_ERROR_TITLE, RETRY } from '../../lib/messages';
import { TodoItem } from './TodoItem';
import { TodoSkeleton } from './TodoSkeleton';
import { EmptyState } from './EmptyState';

export function TodoList({
  todos,
  filter,
  loading,
  error,
  pendingIds,
  onRetry,
  onToggle,
  onEdit,
  onRemove,
}: {
  todos: Todo[];
  filter: Filter;
  loading: boolean;
  error: string | null;
  pendingIds: ReadonlySet<string>;
  onRetry: () => Promise<void>;
  onToggle: (id: string) => Promise<void>;
  onEdit: (id: string, title: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  if (loading) {
    return <TodoSkeleton />;
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/5 px-6 py-14 text-center">
        <p className="text-base font-medium text-rose-300">{LOAD_ERROR_TITLE}</p>
        <p className="mt-1 text-sm text-zinc-400">{error}</p>
        <button
          type="button"
          onClick={() => void onRetry()}
          className="mt-4 rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-400"
        >
          {RETRY}
        </button>
      </div>
    );
  }

  const visible = filterTodos(todos, filter);

  if (visible.length === 0) {
    return <EmptyState filter={filter} />;
  }

  return (
    <ul className="flex flex-col gap-2">
      <AnimatePresence initial={false}>
        {visible.map((todo) => (
          <TodoItem
            key={todo.id}
            todo={todo}
            pending={pendingIds.has(todo.id)}
            onToggle={onToggle}
            onEdit={onEdit}
            onRemove={onRemove}
          />
        ))}
      </AnimatePresence>
    </ul>
  );
}

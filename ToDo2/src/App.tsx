/**
 * App: composes the header, add form, filters, and list, wiring them to the
 * single `useTodos` state hook.
 */

import { useToast } from './hooks/useToast';
import { useTodos } from './hooks/useTodos';
import { countByFilter } from './lib/todos';
import { AppHeader } from './components/layout/AppHeader';
import { AddTodoForm } from './components/todos/AddTodoForm';
import { TodoFilters } from './components/todos/TodoFilters';
import { TodoList } from './components/todos/TodoList';

export function App() {
  const toast = useToast();
  const todos = useTodos(toast);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 py-6 sm:py-10">
      <AppHeader count={todos.todos.length} />
      <AddTodoForm onAdd={todos.add} />
      <TodoFilters
        filter={todos.filter}
        counts={countByFilter(todos.todos)}
        onFilterChange={todos.setFilter}
      />
      <TodoList
        todos={todos.todos}
        filter={todos.filter}
        loading={todos.loading}
        error={todos.error}
        pendingIds={todos.pendingIds}
        onRetry={todos.reload}
        onToggle={todos.toggle}
        onEdit={todos.edit}
        onRemove={todos.remove}
      />
    </div>
  );
}

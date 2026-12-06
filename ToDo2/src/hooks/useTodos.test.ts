/**
 * Tests for useTodos: load, add, optimistic toggle/edit/remove, and rollback.
 *
 * The API module is mocked so these tests exercise state transitions without
 * a network. The toast API is a spy, so rollback messaging can be asserted.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useTodos } from './useTodos';
import { listTodos, createTodo, updateTodo, deleteTodo } from '../api/todos';
import { ApiError } from '../api/http';
import { NETWORK_ERROR_MESSAGE, TOASTS } from '../lib/messages';
import type { Todo } from '../types/todo';
import type { ToastKind } from './useToast';

vi.mock('../api/todos', () => ({
  listTodos: vi.fn(),
  createTodo: vi.fn(),
  updateTodo: vi.fn(),
  deleteTodo: vi.fn(),
}));

const mockedListTodos = vi.mocked(listTodos);
const mockedCreateTodo = vi.mocked(createTodo);
const mockedUpdateTodo = vi.mocked(updateTodo);
const mockedDeleteTodo = vi.mocked(deleteTodo);

function makeTodos(ids: string[]): Todo[] {
  return ids.map((id) => ({ id, title: `مهمة ${id}`, completed: false }));
}

describe('useTodos', () => {
  let toastApi: {
    pushToast: ReturnType<typeof vi.fn<(kind: ToastKind, message: string) => void>>;
    dismissToast: ReturnType<typeof vi.fn<(id: string) => void>>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    toastApi = {
      pushToast: vi.fn<(kind: ToastKind, message: string) => void>(),
      dismissToast: vi.fn<(id: string) => void>(),
    };
  });

  function render() {
    return renderHook(() => useTodos(toastApi));
  }

  it('loads the initial list on mount', async () => {
    mockedListTodos.mockResolvedValue(makeTodos(['1', '2']));
    const { result } = render();

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBeNull();
    expect(result.current.todos.map((t) => t.id)).toEqual(['1', '2']);
  });

  it('surfaces an error when the initial load fails', async () => {
    mockedListTodos.mockRejectedValue(new ApiError(0, NETWORK_ERROR_MESSAGE));
    const { result } = render();

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBe(NETWORK_ERROR_MESSAGE);
    expect(result.current.todos).toEqual([]);
  });

  it('appends the server-created item on add', async () => {
    mockedListTodos.mockResolvedValue([]);
    mockedCreateTodo.mockResolvedValue({ id: '9', title: 'جديد', completed: false });
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.add('جديد');
    });

    expect(ok).toBe(true);
    expect(result.current.todos).toEqual([{ id: '9', title: 'جديد', completed: false }]);
    expect(toastApi.pushToast).toHaveBeenCalledWith('success', TOASTS.added);
  });

  it('applies an optimistic toggle and reconciles with the server', async () => {
    mockedListTodos.mockResolvedValue([{ id: '2', title: 'ب', completed: false }]);
    let resolveUpdate!: (todo: Todo) => void;
    mockedUpdateTodo.mockImplementation(
      () => new Promise<Todo>((resolve) => (resolveUpdate = resolve)),
    );
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));

    let pending!: Promise<void>;
    act(() => {
      pending = result.current.toggle('2');
    });

    // Optimistic flip is visible before the request settles.
    expect(result.current.todos[0].completed).toBe(true);

    await act(async () => {
      resolveUpdate({ id: '2', title: 'ب', completed: true });
      await pending;
    });

    expect(result.current.todos[0].completed).toBe(true);
    expect(result.current.pendingIds.has('2')).toBe(false);
  });

  it('rolls back the toggle and toasts on failure', async () => {
    mockedListTodos.mockResolvedValue([{ id: '2', title: 'ب', completed: false }]);
    mockedUpdateTodo.mockRejectedValue(new ApiError(0, NETWORK_ERROR_MESSAGE));
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.toggle('2');
    });

    expect(result.current.todos[0].completed).toBe(false);
    expect(toastApi.pushToast).toHaveBeenCalledWith('error', NETWORK_ERROR_MESSAGE);
  });

  it('optimistically edits the title and toasts success', async () => {
    mockedListTodos.mockResolvedValue([{ id: '2', title: 'ب', completed: false }]);
    mockedUpdateTodo.mockResolvedValue({ id: '2', title: 'محدث', completed: false });
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.edit('2', 'محدث');
    });

    expect(result.current.todos[0].title).toBe('محدث');
    expect(toastApi.pushToast).toHaveBeenCalledWith('success', TOASTS.editSaved);
  });

  it('rolls back the edit on failure', async () => {
    mockedListTodos.mockResolvedValue([{ id: '2', title: 'ب', completed: false }]);
    mockedUpdateTodo.mockRejectedValue(new ApiError(0, NETWORK_ERROR_MESSAGE));
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.edit('2', 'محدث');
    });

    expect(result.current.todos[0].title).toBe('ب');
    expect(toastApi.pushToast).toHaveBeenCalledWith('error', NETWORK_ERROR_MESSAGE);
  });

  it('keeps the item removed on successful delete', async () => {
    mockedListTodos.mockResolvedValue(makeTodos(['1', '2', '3']));
    mockedDeleteTodo.mockResolvedValue({ id: '2', title: 'مهمة 2', completed: false });
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.remove('2');
    });

    expect(result.current.todos.map((t) => t.id)).toEqual(['1', '3']);
    expect(toastApi.pushToast).toHaveBeenCalledWith('success', TOASTS.removed);
  });

  it('restores the deleted item at its original index on failure', async () => {
    mockedListTodos.mockResolvedValue(makeTodos(['1', '2', '3']));
    mockedDeleteTodo.mockRejectedValue(new ApiError(500, TOASTS.deleteFailed));
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.remove('2');
    });

    expect(result.current.todos.map((t) => t.id)).toEqual(['1', '2', '3']);
    expect(toastApi.pushToast).toHaveBeenCalledWith('error', TOASTS.deleteFailed);
  });
});

/**
 * TodoItem: a single to-do row with a completion checkbox, inline title edit,
 * and a delete control. While this item is pending, its controls are disabled
 * to prevent racing mutations.
 */

import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { Todo } from '../../types/todo';
import { DELETE, EDIT, EDIT_EMPTY_VALIDATION } from '../../lib/messages';
import { CheckIcon, PencilIcon, TrashIcon } from '../ui/icons';

export function TodoItem({
  todo,
  pending,
  onToggle,
  onEdit,
  onRemove,
}: {
  todo: Todo;
  pending: boolean;
  onToggle: (id: string) => Promise<void>;
  onEdit: (id: string, title: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const reduceMotion = useReducedMotion();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(todo.title);
  const [validation, setValidation] = useState<string | null>(null);

  function startEditing() {
    setDraft(todo.title);
    setValidation(null);
    setEditing(true);
  }

  async function commitEdit() {
    const trimmed = draft.trim();
    if (trimmed === '') {
      setValidation(EDIT_EMPTY_VALIDATION);
      return;
    }
    if (trimmed === todo.title) {
      setEditing(false);
      return;
    }
    setEditing(false);
    setValidation(null);
    await onEdit(todo.id, trimmed);
  }

  function cancelEdit() {
    setEditing(false);
    setValidation(null);
    setDraft(todo.title);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      void commitEdit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelEdit();
    }
  }

  return (
    <motion.li
      layout={!reduceMotion}
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
      className={`group flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2.5 transition-colors ${
        pending ? 'opacity-70' : ''
      }`}
    >
      <label className="relative flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center">
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={() => void onToggle(todo.id)}
          disabled={pending}
          aria-label={`إكمال المهمة: ${todo.title}`}
          className="peer sr-only"
        />
        <span className="flex h-5 w-5 items-center justify-center rounded-md border border-zinc-600 bg-zinc-800 transition-colors peer-checked:border-violet-500 peer-checked:bg-violet-500 peer-focus-visible:ring-2 peer-focus-visible:ring-violet-500/60">
          <CheckIcon
            className={`h-3 w-3 text-white transition-opacity ${
              todo.completed ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </span>
      </label>

      {editing ? (
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            aria-label="تعديل عنوان المهمة"
            className="min-w-0 flex-1 rounded-lg border border-violet-500 bg-zinc-950 px-2 py-1 text-sm text-zinc-100 focus:border-violet-400"
          />
          {validation && (
            <span role="alert" className="text-xs text-rose-400">
              {validation}
            </span>
          )}
        </div>
      ) : (
        <span
          className={`min-w-0 flex-1 break-words text-sm ${
            todo.completed
              ? 'text-zinc-500 line-through'
              : 'text-zinc-100'
          }`}
        >
          {todo.title}
        </span>
      )}

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={startEditing}
          disabled={pending}
          aria-label={`${EDIT}: ${todo.title}`}
          className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-100 focus-visible:ring-violet-500 disabled:opacity-40"
        >
          <PencilIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => void onRemove(todo.id)}
          disabled={pending}
          aria-label={`${DELETE}: ${todo.title}`}
          className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-rose-400 focus-visible:ring-violet-500 disabled:opacity-40"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    </motion.li>
  );
}

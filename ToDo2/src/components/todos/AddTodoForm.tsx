/**
 * AddTodoForm: text input + submit button for creating a to-do.
 *
 * Submitting is disabled while the request is in flight to prevent duplicates;
 * empty/whitespace-only input is rejected client-side with an inline message.
 */

import { useState } from 'react';
import type { FormEvent } from 'react';
import { ADD_BUTTON, ADD_EMPTY_VALIDATION, ADD_PLACEHOLDER } from '../../lib/messages';

export function AddTodoForm({
  onAdd,
}: {
  onAdd: (title: string) => Promise<boolean>;
}) {
  const [title, setTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [validation, setValidation] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = title.trim();
    if (trimmed === '') {
      setValidation(ADD_EMPTY_VALIDATION);
      return;
    }
    setValidation(null);
    setSubmitting(true);
    const created = await onAdd(trimmed);
    setSubmitting(false);
    if (created) {
      setTitle('');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mb-4" noValidate>
      <div className="flex gap-2">
        <label htmlFor="new-todo" className="sr-only">
          عنوان المهمة الجديدة
        </label>
        <input
          id="new-todo"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={ADD_PLACEHOLDER}
          disabled={submitting}
          autoComplete="off"
          className="min-w-0 flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 transition-colors focus:border-violet-500 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={submitting}
          className="shrink-0 rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-400 disabled:opacity-60"
        >
          {submitting ? '…' : ADD_BUTTON}
        </button>
      </div>
      {validation && (
        <p role="alert" className="mt-2 text-sm text-rose-400">
          {validation}
        </p>
      )}
    </form>
  );
}

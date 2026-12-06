/**
 * EmptyState: shown when the current filter has no to-dos.
 */

import type { Filter } from '../../types/todo';
import { EMPTY_STATES } from '../../lib/messages';
import { CheckIcon } from '../ui/icons';

export function EmptyState({ filter }: { filter: Filter }) {
  const state = EMPTY_STATES[filter];

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 px-6 py-14 text-center">
      <div
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900 text-violet-400"
        aria-hidden="true"
      >
        <CheckIcon className="h-6 w-6" />
      </div>
      <p className="text-base font-medium text-zinc-200">{state.title}</p>
      <p className="mt-1 text-sm text-zinc-500">{state.body}</p>
    </div>
  );
}

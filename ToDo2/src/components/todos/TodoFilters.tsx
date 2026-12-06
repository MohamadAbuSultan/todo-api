/**
 * TodoFilters: a segmented control for the three view filters, with counts.
 */

import type { Filter } from '../../types/todo';
import { FILTER_ORDER } from '../../lib/todos';
import { FILTERS } from '../../lib/messages';

export function TodoFilters({
  filter,
  counts,
  onFilterChange,
}: {
  filter: Filter;
  counts: Record<Filter, number>;
  onFilterChange: (filter: Filter) => void;
}) {
  return (
    <div
      role="group"
      aria-label="تصفية المهام"
      className="mb-4 flex rounded-xl border border-zinc-800 bg-zinc-900/60 p-1"
    >
      {FILTER_ORDER.map((value) => {
        const active = value === filter;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => onFilterChange(value)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium transition-colors ${
              active
                ? 'bg-violet-500 text-white'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <span>{FILTERS[value]}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-xs leading-none ${
                active ? 'bg-white/20 text-white' : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {counts[value]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

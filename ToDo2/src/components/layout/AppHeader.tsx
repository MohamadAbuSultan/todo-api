/**
 * AppHeader: the page header with the app title, subtitle, and a task count.
 */

import { APP_SUBTITLE, APP_TITLE, taskCountLabel } from '../../lib/messages';

export function AppHeader({ count }: { count: number }) {
  return (
    <header className="relative mb-6 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60 px-5 py-6">
      <div
        className="pointer-events-none absolute -top-16 start-1/4 h-40 w-40 rounded-full bg-violet-500/20 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-50">{APP_TITLE}</h1>
          <p className="mt-1 text-sm text-zinc-400">{APP_SUBTITLE}</p>
        </div>
        <span className="shrink-0 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
          {taskCountLabel(count)}
        </span>
      </div>
    </header>
  );
}

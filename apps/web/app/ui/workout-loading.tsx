// Shown while the workout is generated, which takes several seconds.
// The skeleton cards hold roughly the space of the real workout so the page doesn't jump.
export default function WorkoutLoading({ summary }: { summary?: string }) {
  return (
    <div className="flex flex-col gap-8">
      <div role="status" aria-live="polite" className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="size-8 shrink-0 rounded-full border-4 border-zinc-200 border-t-foreground motion-safe:animate-spin dark:border-zinc-800 dark:border-t-foreground"
        />
        <div>
          <p className="text-lg font-semibold">Building your workout…</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {summary ? `${summary}. ` : ""}This can take several seconds.
          </p>
        </div>
      </div>

      <div aria-hidden="true" className="flex flex-col gap-3 motion-safe:animate-pulse">
        <div className="h-5 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
        ))}
      </div>
    </div>
  );
}

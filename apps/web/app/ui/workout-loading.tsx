// Shown while the workout is generated, which takes several seconds.
// The skeleton cards hold roughly the space of the real workout so the page doesn't jump.
export default function WorkoutLoading({ summary }: { summary?: string }) {
  return (
    <div className="flex flex-col gap-6">
      <div role="status" aria-live="polite" className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="size-8 shrink-0 rounded-full border-4 border-mist border-t-ink motion-safe:animate-spin"
        />
        <div>
          <p className="font-display text-xl font-bold">Building your workout…</p>
          <p className="text-label text-slate">
            {summary ? `${summary}. ` : ""}This can take several seconds.
          </p>
        </div>
      </div>

      <div aria-hidden="true" className="flex flex-col gap-3 motion-safe:animate-pulse">
        <div className="h-5 w-24 rounded bg-mist" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl border border-mist bg-card" />
        ))}
      </div>
    </div>
  );
}

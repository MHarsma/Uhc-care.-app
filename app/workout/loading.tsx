export default function WorkoutLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6 animate-pulse">
      <div className="h-44 w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--glass-border)]" />
      <div className="flex gap-2">
        {[1, 2, 3].map((tab) => (
          <div
            key={tab}
            className="h-10 w-32 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((card) => (
          <div
            key={card}
            className="h-64 rounded-3xl bg-[var(--bg-card)] border border-[var(--glass-border)]"
          />
        ))}
      </div>
    </div>
  );
}

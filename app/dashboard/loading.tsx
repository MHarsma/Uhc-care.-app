export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]" />
          <div className="h-4 w-32 rounded-lg bg-[var(--bg-card)] border border-[var(--glass-border)]" />
        </div>
        <div className="h-10 w-28 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]" />
      </div>

      <div className="h-36 w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--glass-border)]" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-20 w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--glass-border)]"
            />
          ))}
        </div>
        <div className="h-64 w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--glass-border)]" />
      </div>
    </div>
  );
}

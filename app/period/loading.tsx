export default function PeriodLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6 animate-pulse">
      <div className="h-64 w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--glass-border)]" />
      <div className="h-80 w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--glass-border)]" />
      <div className="h-32 w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--glass-border)]" />
    </div>
  );
}

"use client";

import * as React from "react";
import { CheckCircle2, RotateCcw, Timer, Trophy, X } from "lucide-react";
import { EXERCISE_VIDEO_LIBRARY } from "@/lib/data/exercise-videos";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface WorkoutSessionModalProps {
  plan: { title: string; icon: string; exerciseIds: string[] };
  completed: Set<string>;
  onToggleExercise: (id: string) => void;
  onResetCompleted: () => void;
  onComplete: (durationMin: number) => void;
  onClose: () => void;
  onShowTutorial: (id: string) => void;
}

export function WorkoutSessionModal({
  plan,
  completed,
  onToggleExercise,
  onResetCompleted,
  onComplete,
  onClose,
  onShowTutorial,
}: WorkoutSessionModalProps) {
  const [elapsed, setElapsed] = React.useState(0);
  const [isRunning, setIsRunning] = React.useState(true);

  React.useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  const planCompletedCount = plan.exerciseIds.filter((id) =>
    completed.has(id),
  ).length;
  const progress = Math.round(
    (planCompletedCount / plan.exerciseIds.length) * 100,
  );
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4">
      <div className="relative w-full max-w-lg rounded-3xl border border-[var(--glass-border)] bg-[var(--bg-card)] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--glass-border)] p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{plan.icon}</span>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-[var(--text-primary)]">
                {plan.title}
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {planCompletedCount} of {plan.exerciseIds.length} exercises finished
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {planCompletedCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onResetCompleted}
                title="Reset completed exercises"
                className="text-[var(--text-tertiary)] hover:text-rose-500 hover:bg-rose-500/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close session"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Timer & Progress Bar */}
        <div className="flex items-center gap-3.5 px-4 py-3 sm:px-5 sm:py-4 border-b border-[var(--glass-border)] bg-[var(--bg-secondary)]/50">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-mono font-bold text-[var(--text-primary)]">
            <Timer className="h-4 w-4 text-violet-500" />
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </div>
          <div className="flex-1">
            <div className="h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-rose-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <span className="text-xs font-bold text-violet-500">{progress}%</span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setIsRunning(!isRunning)}
            className="px-2.5 py-1 text-xs"
          >
            {isRunning ? "Pause" : "Resume"}
          </Button>
        </div>

        {/* Exercise List */}
        <div className="max-h-[50vh] overflow-y-auto p-3 sm:p-4 space-y-2.5">
          {plan.exerciseIds.map((id) => {
            const exercise = EXERCISE_VIDEO_LIBRARY[id];
            if (!exercise) return null;
            const isDone = completed.has(id);

            return (
              <div
                key={id}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border p-3 transition",
                  isDone
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-[var(--glass-border)] bg-[var(--bg-card)]",
                )}
              >
                <button
                  type="button"
                  onClick={() => onToggleExercise(id)}
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 transition cursor-pointer",
                    isDone
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-[var(--glass-border)] text-transparent hover:border-violet-500/50",
                  )}
                >
                  {isDone && <CheckCircle2 className="h-5 w-5" />}
                </button>

                <div className="relative h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-secondary)]">
                  <img
                    src={exercise.videoPoster}
                    alt={exercise.name}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <p
                    className={cn(
                      "text-xs sm:text-sm font-semibold leading-tight",
                      isDone
                        ? "text-emerald-600 dark:text-emerald-400 line-through"
                        : "text-[var(--text-primary)]",
                    )}
                  >
                    {exercise.name}
                  </p>
                  <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
                    {exercise.reps || `${exercise.durationSec}s`} •{" "}
                    {exercise.targetMuscles.slice(0, 2).join(", ")}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="subtle"
                  size="sm"
                  onClick={() => onShowTutorial(id)}
                  className="shrink-0 text-[11px] font-bold"
                >
                  Form
                </Button>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--glass-border)] p-4">
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={() => {
              setIsRunning(false);
              onComplete(Math.max(1, Math.round(elapsed / 60)));
            }}
            disabled={planCompletedCount === 0}
            className="w-full rounded-2xl bg-gradient-to-r from-violet-600 to-rose-500 font-bold"
          >
            <Trophy className="h-4 w-4" />
            <span>
              Complete & Log Workout ({planCompletedCount}/{plan.exerciseIds.length})
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}

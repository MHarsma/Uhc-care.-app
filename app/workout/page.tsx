"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { AppShell } from "@/components/layout/app-shell";
import { fitnessApi } from "@/lib/api/fitness";
import {
  Activity,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock3,
  Droplets,
  Dumbbell,
  Flame,
  Layers,
  Play,
  Plus,
  Search,
  Sparkles,
  Target,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { EXERCISE_VIDEO_LIBRARY } from "@/lib/data/exercise-videos";
import {
  ActiveTab,
  ALL_EXERCISES,
  CATEGORIES,
  Difficulty,
  WEEKLY_MUSCLE_SPLITS,
  WORKOUT_PLANS,
  WorkoutCategory,
} from "@/lib/data/workouts";
import { cn } from "@/lib/utils";

const ExerciseVideoModal = dynamic(
  () =>
    import("@/components/fitness/exercise-video-modal").then(
      (mod) => mod.ExerciseVideoModal
    ),
  { ssr: false }
);

const WorkoutSessionModal = dynamic(
  () =>
    import("@/components/workout/workout-session-modal").then(
      (mod) => mod.WorkoutSessionModal
    ),
  { ssr: false }
);

/* ================================================================== */
/* MAIN PAGE                                                           */
/* ================================================================== */

export default function WorkoutPage() {
  /* ---------- state ---------- */
  const [activeTab, setActiveTab] = React.useState<ActiveTab>("muscle-focus");
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<WorkoutCategory>("All");

  // Detect current day of week dynamically
  const currentDayIndex = React.useMemo(() => new Date().getDay(), []);
  const [selectedDayNumber, setSelectedDayNumber] =
    React.useState<number>(currentDayIndex);

  // Active workout session & tutorial modal
  const [tutorialExerciseId, setTutorialExerciseId] = React.useState<
    string | null
  >(null);
  const [activeSession, setActiveSession] = React.useState<{
    title: string;
    icon: string;
    exerciseIds: string[];
  } | null>(null);
  const [loggedToast, setLoggedToast] = React.useState(false);

  // Dynamic user data from API
  const [exerciseMinutes, setExerciseMinutes] = React.useState(0);
  const [activeCalories, setActiveCalories] = React.useState(0);
  const [waterGlasses, setWaterGlasses] = React.useState(0);
  const [partnerLog, setPartnerLog] = React.useState<{
    partner_name: string;
    active_calories: number;
    exercise_minutes: number;
    water_glasses: number;
  } | null>(null);
  const [completedSessionsCount, setCompletedSessionsCount] = React.useState(0);

  // Completed exercise IDs persistence (keyed by date so it persists across closes and refreshes)
  const [completedExerciseIds, setCompletedExerciseIds] = React.useState<
    Set<string>
  >(new Set());

  React.useEffect(() => {
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const saved = localStorage.getItem(
        `uhc_completed_workout_exercises_${todayKey}`,
      );
      if (saved) {
        setCompletedExerciseIds(new Set(JSON.parse(saved)));
      }
    } catch {}
  }, []);

  const handleToggleExercise = (id: string) => {
    setCompletedExerciseIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      try {
        const todayKey = new Date().toISOString().slice(0, 10);
        localStorage.setItem(
          `uhc_completed_workout_exercises_${todayKey}`,
          JSON.stringify(Array.from(next)),
        );
      } catch {}
      return next;
    });
  };

  const handleResetCompleted = () => {
    setCompletedExerciseIds(new Set());
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      localStorage.removeItem(`uhc_completed_workout_exercises_${todayKey}`);
    } catch {}
  };

  React.useEffect(() => {
    fitnessApi
      .getData()
      .then((data) => {
        setExerciseMinutes(data.log?.exercise_minutes || 0);
        setActiveCalories(data.log?.active_calories || 0);
        setWaterGlasses(data.log?.water_glasses || 0);
        if (data.partner_log) {
          setPartnerLog(data.partner_log);
        }
      })
      .catch(() => {});
  }, []);

  const handleAddWater = async () => {
    const nextGlasses = waterGlasses + 1;
    setWaterGlasses(nextGlasses);
    try {
      await fitnessApi.updateLog({ water_glasses: nextGlasses });
    } catch {
      /* fallback */
    }
  };

  // Today's specific split
  const activeDaySplit = React.useMemo(() => {
    return (
      WEEKLY_MUSCLE_SPLITS.find((s) => s.dayNumber === selectedDayNumber) ||
      WEEKLY_MUSCLE_SPLITS[0]
    );
  }, [selectedDayNumber]);

  const isTodaySelected = selectedDayNumber === currentDayIndex;

  // Muscle synonym mapping for intelligent search
  const MUSCLE_SYNONYMS: Record<string, string[]> = React.useMemo(
    () => ({
      chest: ["pectorals", "chest", "anterior deltoids", "pushup"],
      pecs: ["pectorals", "chest"],
      abs: ["core", "rectus abdominis", "obliques", "abdominals"],
      core: ["core", "rectus abdominis", "obliques", "abdominals", "plank"],
      glutes: ["gluteus maximus", "gluteus medius", "glutes", "hips", "squat", "butt"],
      butt: ["gluteus maximus", "glutes", "hips"],
      legs: ["quadriceps", "hamstrings", "glutes", "calves", "adductors", "squat", "lunge"],
      quads: ["quadriceps", "legs", "squat"],
      hamstrings: ["hamstrings", "posterior chain", "rdl"],
      back: ["latissimus dorsi", "rhomboids", "trapezius", "lower back", "spine", "wings"],
      lats: ["latissimus dorsi", "back", "wings"],
      shoulders: ["deltoids", "anterior deltoids", "lateral deltoids", "rear delts", "shoulders"],
      delts: ["deltoids", "shoulders"],
      arms: ["triceps", "biceps", "forearms"],
      triceps: ["triceps brachii", "triceps"],
      biceps: ["biceps brachii", "biceps"],
      neck: ["cervical spine", "neck", "trapezius", "trap stretch"],
      hips: ["hips", "adductors", "hip flexors", "glutes", "butterfly", "pigeon"],
      spine: ["spine", "trunk", "lower back", "cat cow"],
    }),
    [],
  );

  // Filtered exercises for Vault with intelligent muscle search
  const filteredExercises = React.useMemo(() => {
    const rawQuery = search.trim().toLowerCase();
    if (!rawQuery) {
      return ALL_EXERCISES.filter(
        (ex) => category === "All" || ex.workoutCategory === category,
      );
    }

    const searchTokens = rawQuery.split(/\s+/).filter(Boolean);
    const expandedTokens = new Set<string>(searchTokens);

    for (const token of searchTokens) {
      if (MUSCLE_SYNONYMS[token]) {
        for (const syn of MUSCLE_SYNONYMS[token]) {
          expandedTokens.add(syn);
        }
      }
    }

    return ALL_EXERCISES.filter((ex) => {
      const matchCat = category === "All" || ex.workoutCategory === category;
      if (!matchCat) return false;

      const searchableText =
        `${ex.name} ${ex.targetMuscles.join(" ")} ${ex.equipment} ${ex.workoutCategory}`.toLowerCase();

      return Array.from(expandedTokens).some((token) =>
        searchableText.includes(token),
      );
    });
  }, [search, category, MUSCLE_SYNONYMS]);

  // Handlers
  const handleCompleteWorkout = async (durationMin: number) => {
    try {
      const calsBurned = durationMin * 7;
      await fitnessApi.updateLog({
        exercise_minutes: exerciseMinutes + durationMin,
        active_calories: activeCalories + calsBurned,
      });
      setExerciseMinutes((m) => m + durationMin);
      setActiveCalories((c) => c + calsBurned);
      setCompletedSessionsCount((c) => c + 1);
      setLoggedToast(true);
      setTimeout(() => setLoggedToast(false), 3500);
    } catch {
      /* fallback */
    }
    setActiveSession(null);
  };

  const difficultyBadge = (d: Difficulty) => {
    if (d === "Beginner")
      return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
    if (d === "Intermediate")
      return "text-amber-500 bg-amber-500/10 border-amber-500/20";
    return "text-rose-500 bg-rose-500/10 border-rose-500/20";
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 pb-24 px-1 sm:px-2">
        {/* ── TOP HERO HEADER & DYNAMIC STATS ───────────────────────── */}
        <section className="relative overflow-hidden rounded-3xl border border-[var(--glass-border)] bg-gradient-to-br from-[var(--bg-card)] via-[var(--bg-card)] to-violet-500/10 p-5 sm:p-7 shadow-xl">
          <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-violet-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -left-12 bottom-0 h-44 w-44 rounded-full bg-rose-500/10 blur-3xl" />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-600 dark:text-violet-300">
                <Dumbbell className="h-3.5 w-3.5" />
                Adaptive Workout Suite
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Daily Workouts & Muscle Focus
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                Personalized 1–2 muscle daily splits, push-up progressions, deep
                stretches, and full exercise tutorials.
              </p>

              {/* Partner Live Activity Pill if paired */}
              {partnerLog && (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-[var(--text-primary)]">
                  <span className="text-rose-400 font-bold">💕 {partnerLog.partner_name}&apos;s Today:</span>
                  <span className="text-[var(--text-secondary)]">
                    {partnerLog.active_calories} kcal • {partnerLog.exercise_minutes}m active • {partnerLog.water_glasses} glasses
                  </span>
                </div>
              )}
            </div>

            {/* Dynamic Activity & Hydration Metrics */}
            <div className="grid grid-cols-3 gap-2 sm:flex sm:gap-3">
              <div className="flex items-center gap-2 sm:gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]/90 backdrop-blur-md px-3 sm:px-4 py-2.5 sm:py-3 shadow-xs">
                <div className="rounded-xl bg-rose-500/15 p-1.5 sm:p-2 text-rose-500 shrink-0">
                  <Flame className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <p className="text-base sm:text-xl font-bold text-[var(--text-primary)]">
                    {activeCalories}{" "}
                    <span className="text-[10px] font-normal text-[var(--text-tertiary)]">
                      kcal
                    </span>
                  </p>
                  <p className="text-[10px] font-medium text-[var(--text-tertiary)]">
                    Burned
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]/90 backdrop-blur-md px-3 sm:px-4 py-2.5 sm:py-3 shadow-xs">
                <div className="rounded-xl bg-emerald-500/15 p-1.5 sm:p-2 text-emerald-500 shrink-0">
                  <Activity className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <p className="text-base sm:text-xl font-bold text-[var(--text-primary)]">
                    {exerciseMinutes}{" "}
                    <span className="text-[10px] font-normal text-[var(--text-tertiary)]">
                      min
                    </span>
                  </p>
                  <p className="text-[10px] font-medium text-[var(--text-tertiary)]">
                    Active
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 sm:gap-2.5 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]/90 backdrop-blur-md px-3 sm:px-4 py-2.5 sm:py-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <div className="rounded-xl bg-sky-500/15 p-1.5 sm:p-2 text-sky-400 shrink-0">
                    <Droplets className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <div>
                    <p className="text-base sm:text-xl font-bold text-[var(--text-primary)]">
                      {waterGlasses}{" "}
                      <span className="text-[10px] font-normal text-[var(--text-tertiary)]">
                        gls
                      </span>
                    </p>
                    <p className="text-[10px] font-medium text-[var(--text-tertiary)]">
                      Water
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAddWater}
                  title="Add 1 glass of water"
                  className="rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 p-1 transition active:scale-95 shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ── 3-SECTION SEGMENTED CONTROL TABS (FIXED UI & SCROLLING) ── */}
        <div className="w-full">
          <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)] p-1.5 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab("muscle-focus")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-1 sm:px-3 text-xs sm:text-sm font-bold transition",
                activeTab === "muscle-focus"
                  ? "bg-violet-600 text-white shadow-md shadow-violet-500/25"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]",
              )}
            >
              <Target className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="truncate">Daily Focus</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("plans")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-1 sm:px-3 text-xs sm:text-sm font-bold transition",
                activeTab === "plans"
                  ? "bg-violet-600 text-white shadow-md shadow-violet-500/25"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]",
              )}
            >
              <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="truncate">Plans ({WORKOUT_PLANS.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("library")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-1 sm:px-3 text-xs sm:text-sm font-bold transition",
                activeTab === "library"
                  ? "bg-violet-600 text-white shadow-md shadow-violet-500/25"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]",
              )}
            >
              <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="truncate">Vault ({ALL_EXERCISES.length})</span>
            </button>
          </div>
        </div>

        {/* ── TAB 1: DAILY MUSCLE FOCUS SPLIT ─────────────────────────── */}
        {activeTab === "muscle-focus" && (
          <div className="space-y-6">
            {/* Day Selector Pills Bar (Mon - Sun) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-violet-500" />
                  Weekly Cadence: Select Day
                </span>
                {isTodaySelected && (
                  <span className="rounded-full bg-violet-500/15 border border-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-400">
                    Showing Today&apos;s Split
                  </span>
                )}
              </div>

              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {[
                  { num: 1, short: "Mon" },
                  { num: 2, short: "Tue" },
                  { num: 3, short: "Wed" },
                  { num: 4, short: "Thu" },
                  { num: 5, short: "Fri" },
                  { num: 6, short: "Sat" },
                  { num: 0, short: "Sun" },
                ].map(({ num, short }) => {
                  const isSelected = selectedDayNumber === num;
                  const isActualToday = currentDayIndex === num;

                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setSelectedDayNumber(num)}
                      className={cn(
                        "relative flex flex-col items-center justify-center py-2 sm:py-2.5 rounded-2xl border transition-all text-center",
                        isSelected
                          ? "border-violet-500 bg-violet-600 text-white shadow-md shadow-violet-500/20"
                          : "border-[var(--glass-border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-violet-500/40 hover:text-[var(--text-primary)]",
                      )}
                    >
                      <span className="text-[11px] sm:text-xs font-bold">
                        {short}
                      </span>
                      {isActualToday && (
                        <span
                          className={cn(
                            "mt-0.5 h-1.5 w-1.5 rounded-full",
                            isSelected ? "bg-white" : "bg-violet-500",
                          )}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Day's Focus Card & Full-Width Exercises */}
            <article className="overflow-hidden rounded-3xl border border-[var(--glass-border)] bg-[var(--bg-card)] shadow-xl transition space-y-5">
              {/* Cover Banner */}
              <div className="relative aspect-[21/9] sm:aspect-[24/8] w-full overflow-hidden bg-[var(--bg-secondary)]">
                <img
                  src={activeDaySplit.coverImage}
                  alt={activeDaySplit.focusTitle}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-card)] via-[var(--bg-card)]/50 to-transparent" />

                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white backdrop-blur-md border border-white/10">
                    {activeDaySplit.dayName}
                  </span>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-md",
                      difficultyBadge(activeDaySplit.difficulty),
                    )}
                  >
                    {activeDaySplit.difficulty}
                  </span>
                </div>

                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                  <div>
                    <span className="text-xl sm:text-2xl mr-2">
                      {activeDaySplit.icon}
                    </span>
                    <h2 className="text-base sm:text-xl font-extrabold text-[var(--text-primary)] inline">
                      {activeDaySplit.focusTitle}
                    </h2>
                  </div>
                  <span className="flex items-center gap-1 rounded-full bg-violet-600/90 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-md">
                    <Clock3 className="h-3.5 w-3.5" />
                    {activeDaySplit.durationMin} min
                  </span>
                </div>
              </div>

              {/* Tagline & Muscle Targets */}
              <div className="px-4 sm:px-6 space-y-3">
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {activeDaySplit.tagline}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {activeDaySplit.muscles.map((muscle) => (
                    <span
                      key={muscle}
                      className="rounded-lg border border-violet-500/20 bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-600 dark:text-violet-300"
                    >
                      {muscle}
                    </span>
                  ))}
                </div>
              </div>

              {/* Full-Width Exercise Rows (NO MORE CUTOFF NAMES!) */}
              <div className="px-4 sm:px-6 space-y-2.5">
                <div className="flex items-center justify-between pb-1 border-b border-[var(--glass-border)]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                    Target Exercises ({activeDaySplit.exerciseIds.length}{" "}
                    Movements)
                  </p>
                  <span className="text-[11px] text-[var(--text-tertiary)]">
                    Tap to preview technique
                  </span>
                </div>

                <div className="space-y-2.5">
                  {activeDaySplit.exerciseIds.map((id, idx) => {
                    const ex = EXERCISE_VIDEO_LIBRARY[id];
                    if (!ex) return null;

                    return (
                      <div
                        key={id}
                        className="group flex items-center gap-3 sm:gap-4 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-secondary)]/50 p-3 sm:p-3.5 transition hover:border-violet-500/40 hover:bg-violet-500/5 shadow-xs"
                      >
                        {/* Step Number */}
                        <span className="text-xs font-mono font-bold text-[var(--text-tertiary)] w-4 text-center shrink-0">
                          {idx + 1}
                        </span>

                        {/* Thumbnail with direct play trigger */}
                        <div
                          onClick={() => setTutorialExerciseId(id)}
                          className="relative h-14 w-16 sm:h-16 sm:w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-card)] cursor-pointer"
                        >
                          <img
                            src={ex.videoPoster}
                            alt={ex.name}
                            className="h-full w-full object-cover transition group-hover:scale-105"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/10 transition">
                            <Play className="h-4 w-4 text-white fill-white opacity-85 group-hover:opacity-100" />
                          </div>
                        </div>

                        {/* Full Exercise Name & Cues (PROPERLY DISPLAYED, NO ELLIPSIS) */}
                        <div className="flex-1 min-w-0 pr-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4
                              onClick={() => setTutorialExerciseId(id)}
                              className="font-bold text-xs sm:text-sm text-[var(--text-primary)] group-hover:text-violet-400 transition cursor-pointer leading-snug break-words"
                            >
                              {ex.name}
                            </h4>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                            <span className="text-[11px] font-semibold text-violet-500">
                              {ex.reps || `${ex.durationSec}s`}
                            </span>
                            <span className="text-[10px] text-[var(--text-tertiary)] hidden xs:inline">
                              • {ex.targetMuscles.slice(0, 2).join(", ")}
                            </span>
                          </div>
                        </div>

                        {/* Direct Toggle Done Action */}
                        <button
                          type="button"
                          onClick={() => handleToggleExercise(id)}
                          title={
                            completedExerciseIds.has(id)
                              ? "Mark incomplete"
                              : "Mark complete"
                          }
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition active:scale-95",
                            completedExerciseIds.has(id)
                              ? "border-emerald-500 bg-emerald-500 text-white shadow-xs"
                              : "border-[var(--glass-border)] bg-[var(--bg-card)] text-[var(--text-tertiary)] hover:border-emerald-500/50 hover:text-emerald-500",
                          )}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>

                        {/* Direct Watch Tutorial Button */}
                        <button
                          type="button"
                          onClick={() => setTutorialExerciseId(id)}
                          className="shrink-0 rounded-xl bg-violet-500/10 hover:bg-violet-600 hover:text-white px-3 py-2 text-xs font-bold text-violet-500 transition"
                        >
                          Form
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Start Day's Guided Workout Button */}
              <div className="p-4 sm:p-6 border-t border-[var(--glass-border)] bg-[var(--bg-card)]">
                <button
                  type="button"
                  onClick={() =>
                    setActiveSession({
                      title: `${activeDaySplit.dayName}: ${activeDaySplit.focusTitle}`,
                      icon: activeDaySplit.icon,
                      exerciseIds: activeDaySplit.exerciseIds,
                    })
                  }
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-rose-500 py-3.5 text-sm sm:text-base font-bold text-white transition hover:opacity-95 shadow-lg shadow-violet-500/25"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Start {activeDaySplit.dayName} Workout Session
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          </div>
        )}

        {/* ── TAB 2: READY-MADE WORKOUT PLANS ──────────────────────────── */}
        {activeTab === "plans" && (
          <div className="space-y-6">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
                Targeted Workout Circuits
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Complete pre-built programs for specific goals, push-up mastery,
                lower body toning, and deep mobility.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {WORKOUT_PLANS.map((plan) => (
                <article
                  key={plan.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-[var(--glass-border)] bg-[var(--bg-card)] shadow-lg transition hover:border-violet-500/40 hover:shadow-xl"
                >
                  {/* Card Visual Banner */}
                  <div className="relative aspect-video w-full overflow-hidden bg-[var(--bg-secondary)]">
                    <img
                      src={plan.coverImage}
                      alt={plan.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-card)] via-transparent to-black/30" />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className="rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                        {plan.category}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[10px] font-semibold backdrop-blur-md",
                          difficultyBadge(plan.difficulty),
                        )}
                      >
                        {plan.difficulty}
                      </span>
                    </div>
                    <div className="absolute bottom-2.5 right-3 flex items-center gap-1 rounded-full bg-violet-600/90 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-md">
                      <Clock3 className="h-3 w-3" />
                      {plan.durationMin} min
                    </div>
                  </div>

                  {/* Plan Content */}
                  <div className="flex flex-1 flex-col p-4 sm:p-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{plan.icon}</span>
                      <h3 className="font-bold text-sm sm:text-base text-[var(--text-primary)]">
                        {plan.title}
                      </h3>
                    </div>

                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {plan.description}
                    </p>

                    {/* Exercises Included */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {plan.exerciseIds.map((id) => {
                        const ex = EXERCISE_VIDEO_LIBRARY[id];
                        if (!ex) return null;
                        const isDone = completedExerciseIds.has(id);
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setTutorialExerciseId(id)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium transition",
                              isDone
                                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400 font-semibold"
                                : "border-[var(--glass-border)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-violet-500/40 hover:text-violet-400",
                            )}
                          >
                            {isDone && (
                              <CheckCircle2 className="h-2.5 w-2.5 text-emerald-400" />
                            )}
                            <span>{ex.name}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Start Action */}
                    <div className="pt-3 mt-auto">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSession({
                            title: plan.title,
                            icon: plan.icon,
                            exerciseIds: plan.exerciseIds,
                          })
                        }
                        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-violet-600 py-3 text-xs sm:text-sm font-bold text-white transition hover:bg-violet-500 shadow-md shadow-violet-500/20"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        Start Plan ({plan.exerciseIds.length} Moves)
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 3: EXERCISE VAULT (ALL 39 MOVEMENTS) ─────────────────── */}
        {activeTab === "library" && (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
                  Exercise Vault ({filteredExercises.length} Movements)
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Every exercise contains verified posture checkpoints and video
                  tutorials.
                </p>
              </div>

              {/* Search Bar */}
              <label className="relative block w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by exercise or muscle (chest, glutes, abs...)"
                  className="w-full rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)] py-2.5 pl-9 pr-3 text-xs sm:text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-tertiary)] focus:border-violet-500/50"
                />
              </label>
            </div>

            {/* Category Filter Pills Bar */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                    category === cat
                      ? "bg-violet-600 text-white shadow-md shadow-violet-500/20"
                      : "border border-[var(--glass-border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Exercise Vault List / Grid with Full Names & Cover Thumbnails */}
            {filteredExercises.length > 0 ? (
              <div className="grid gap-3.5 sm:grid-cols-2">
                {filteredExercises.map((exercise) => (
                  <article
                    key={exercise.id}
                    className="flex items-center gap-3.5 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)] p-3 sm:p-3.5 shadow-sm transition hover:border-violet-500/40 hover:shadow-md"
                  >
                    {/* Visual Cover Thumbnail */}
                    <div
                      onClick={() => setTutorialExerciseId(exercise.id)}
                      className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-secondary)] cursor-pointer"
                    >
                      <img
                        src={exercise.videoPoster}
                        alt={exercise.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                        <Play className="h-4 w-4 text-white fill-white" />
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <span className="inline-block rounded-md bg-violet-500/10 px-2 py-0.5 text-[9px] font-bold text-violet-500 mb-1">
                        {exercise.workoutCategory}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4
                          onClick={() => setTutorialExerciseId(exercise.id)}
                          className="font-bold text-xs sm:text-sm text-[var(--text-primary)] hover:text-violet-400 transition cursor-pointer leading-snug break-words"
                        >
                          {exercise.name}
                        </h4>
                        {completedExerciseIds.has(exercise.id) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[9px] font-bold text-emerald-500">
                            <CheckCircle2 className="h-2.5 w-2.5" /> Done
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5 truncate">
                        {exercise.reps || `${exercise.durationSec}s`} •{" "}
                        {exercise.targetMuscles.slice(0, 2).join(", ")}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleExercise(exercise.id)}
                        title={
                          completedExerciseIds.has(exercise.id)
                            ? "Mark incomplete"
                            : "Mark complete"
                        }
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-xl border transition active:scale-95",
                          completedExerciseIds.has(exercise.id)
                            ? "border-emerald-500 bg-emerald-500 text-white shadow-xs"
                            : "border-[var(--glass-border)] bg-[var(--bg-card)] text-[var(--text-tertiary)] hover:border-emerald-500/50 hover:text-emerald-500",
                        )}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTutorialExerciseId(exercise.id)}
                        className="rounded-xl bg-violet-500/10 hover:bg-violet-600 hover:text-white px-2.5 py-1.5 text-xs font-bold text-violet-500 transition"
                      >
                        Form
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-[var(--glass-border)] bg-[var(--bg-card)] p-10 text-center">
                <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                  No exercises found matching &quot;{search}&quot;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCategory("All");
                  }}
                  className="mt-2 text-xs font-bold text-violet-500 hover:underline"
                >
                  Clear search
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── LOGGED TOAST NOTIFICATION ──────────────────────────────── */}
        {loggedToast && (
          <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/20 px-5 py-2.5 shadow-xl backdrop-blur-xl">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span className="text-xs sm:text-sm font-semibold text-emerald-300">
                Workout session completed & stats updated!
              </span>
            </div>
          </div>
        )}

        {/* ── TUTORIAL VIDEO MODAL ────────────────────────────────────── */}
        {tutorialExerciseId && (
          <ExerciseVideoModal
            key={tutorialExerciseId}
            exerciseId={tutorialExerciseId}
            onClose={() => setTutorialExerciseId(null)}
          />
        )}

        {/* ── ACTIVE WORKOUT SESSION RUNNER ──────────────────────────── */}
        {activeSession && (
          <WorkoutSessionModal
            plan={activeSession}
            completed={completedExerciseIds}
            onToggleExercise={handleToggleExercise}
            onResetCompleted={handleResetCompleted}
            onComplete={handleCompleteWorkout}
            onClose={() => setActiveSession(null)}
            onShowTutorial={(id) => setTutorialExerciseId(id)}
          />
        )}
      </div>
    </AppShell>
  );
}

import type { PeriodEntry } from "@/lib/api/period";

export type PhaseType = "menstrual" | "follicular" | "ovulation" | "luteal";

export interface PhaseInfo {
  type: PhaseType;
  title: string;
  subtitle: string;
  startDay: number;
  endDay: number;
  colorHex: string;
  badgeBg: string;
  badgeText: string;
  gradient: string;
  energyLevel: string;
  fertilityChance: string;
  pregnancyRisk: "Low" | "Medium" | "Peak" | "Very Low";
  icon: string;
  description: string;
  nutritionTip: string;
  exerciseTip: string;
  partnerTip: string;
  comfortRitual: string;
  hydrationGoal: string;
}

export const CYCLE_PHASES: Record<PhaseType, PhaseInfo> = {
  menstrual: {
    type: "menstrual",
    title: "Menstrual Phase",
    subtitle: "Rest, Reset & Gentle Care",
    startDay: 1,
    endDay: 5,
    colorHex: "#F43F5E",
    badgeBg: "bg-rose-500/15 border-rose-500/30",
    badgeText: "text-rose-600 dark:text-rose-400",
    gradient: "from-rose-500 via-pink-600 to-rose-700",
    energyLevel: "Gentle Rest & Recovery",
    fertilityChance: "Very Low",
    pregnancyRisk: "Very Low",
    icon: "🩸",
    description:
      "The body directs energy inward. Prioritize deep rest, warmth, emotional comfort, and gentle hydration.",
    nutritionTip:
      "Rich iron foods, warm broths, ginger tea, dark chocolate, and electrolyte hydration.",
    exerciseTip:
      "Gentle stretching, restorative yoga, relaxed walks, and guilt-free sleep.",
    partnerTip:
      "Offer back massages, prepare warm herbal tea, and handle demanding chores without being asked 💕",
    comfortRitual: "Warm compress, chamomile tea & comfortable loose clothing.",
    hydrationGoal: "2.2L – 2.5L Warm Fluids",
  },
  follicular: {
    type: "follicular",
    title: "Follicular Phase",
    subtitle: "Rising Vitality & Motivation",
    startDay: 6,
    endDay: 13,
    colorHex: "#8B5CF6",
    badgeBg: "bg-violet-500/15 border-violet-500/30",
    badgeText: "text-violet-600 dark:text-violet-400",
    gradient: "from-violet-600 via-indigo-600 to-purple-700",
    energyLevel: "Rising Vitality & Clarity",
    fertilityChance: "Natural Progression",
    pregnancyRisk: "Medium",
    icon: "🌱",
    description:
      "Natural estrogen ascends. Brain energy, mood, optimism, and daily motivation naturally build up.",
    nutritionTip:
      "Fermented foods, sprouted seeds, lean proteins, crisp salads, and citrus fruits.",
    exerciseTip:
      "Cardio, brisk walks, strength building, and starting exciting new habits together.",
    partnerTip:
      "Great time for romantic dates, trying new adventures together, and inspiring conversations ✨",
    comfortRitual: "Morning sunshine, active walks & creative projects.",
    hydrationGoal: "2.0L Fresh Water",
  },
  ovulation: {
    type: "ovulation",
    title: "Vitality Peak Phase",
    subtitle: "Peak Radiance & Connection",
    startDay: 14,
    endDay: 17,
    colorHex: "#F59E0B",
    badgeBg: "bg-amber-500/15 border-amber-500/30",
    badgeText: "text-amber-600 dark:text-amber-400",
    gradient: "from-amber-500 via-orange-500 to-rose-500",
    energyLevel: "Peak Energy & Confidence",
    fertilityChance: "High Vitality Window",
    pregnancyRisk: "Peak",
    icon: "🌸",
    description:
      "Peak hormonal balance. High emotional clarity, social confidence, and bodily stamina.",
    nutritionTip:
      "Antioxidant-rich berries, asparagus, leafy greens, wild salmon, and zinc.",
    exerciseTip:
      "High vitality workouts, active couple walks, dance sessions, and fitness routines.",
    partnerTip:
      "Maximum emotional connection! Compliment her, express love deeply, and plan quality couple time 💖",
    comfortRitual: "Hydrating fruit smoothies & shared joyful moments.",
    hydrationGoal: "2.5L Hydration",
  },
  luteal: {
    type: "luteal",
    title: "Luteal Phase",
    subtitle: "Mindful Harmony & Comfort",
    startDay: 18,
    endDay: 28,
    colorHex: "#06B6D4",
    badgeBg: "bg-cyan-500/15 border-cyan-500/30",
    badgeText: "text-cyan-600 dark:text-cyan-400",
    gradient: "from-cyan-600 via-teal-600 to-indigo-700",
    energyLevel: "Calming & Grounding",
    fertilityChance: "Balanced Baseline",
    pregnancyRisk: "Low",
    icon: "🌙",
    description:
      "Progesterone dominates to bring natural relaxation. Metabolism adjusts and the body appreciates extra peace and comfort.",
    nutritionTip:
      "Magnesium-rich pumpkin seeds, sweet potatoes, complex grains, calming chamomile.",
    exerciseTip:
      "Moderate pilates, nature walks, calming breathwork, and early bedtime.",
    partnerTip:
      "Be extra patient, validate feelings, handle evening chores, and provide comfort foods 🫂",
    comfortRitual: "Warm evening bath, gentle stretches & screen-free bedtime.",
    hydrationGoal: "2.2L Calming Teas & Water",
  },
};

export const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const SYMPTOM_OPTIONS = [
  { id: "cramps", label: "Cramps", icon: "🩸" },
  { id: "headache", label: "Headache", icon: "🤕" },
  { id: "bloating", label: "Bloating", icon: "🎈" },
  { id: "acne", label: "Acne", icon: "💆" },
  { id: "tender_breasts", label: "Tender Breasts", icon: "🌸" },
  { id: "fatigue", label: "Fatigue", icon: "😴" },
  { id: "backache", label: "Backache", icon: "⚡" },
  { id: "insomnia", label: "Insomnia", icon: "🌙" },
];

export const MOOD_OPTIONS = [
  { id: "happy", label: "Happy", icon: "😊" },
  { id: "calm", label: "Calm", icon: "😌" },
  { id: "energetic", label: "Energetic", icon: "⚡" },
  { id: "sensitive", label: "Sensitive", icon: "🥺" },
  { id: "irritable", label: "Irritable", icon: "😤" },
  { id: "tired", label: "Exhausted", icon: "🥱" },
];

export const FLOW_OPTIONS = [
  { id: "none", label: "No Flow", desc: "No discharge", drops: 0 },
  { id: "spotting", label: "Spotting", desc: "A few drops", drops: 1 },
  { id: "light", label: "Light", desc: "Minor flow", drops: 2 },
  { id: "medium", label: "Medium", desc: "Regular flow", drops: 3 },
  { id: "heavy", label: "Heavy", desc: "Heavy flow", drops: 4 },
];

export function getPhaseForCycleDay(cycleDay: number, cycleLength = 28): PhaseInfo {
  const normDay = ((cycleDay - 1) % cycleLength) + 1;
  if (normDay <= 5) return CYCLE_PHASES.menstrual;
  if (normDay <= 13) return CYCLE_PHASES.follicular;
  if (normDay <= 17) return CYCLE_PHASES.ovulation;
  return CYCLE_PHASES.luteal;
}

export function parseUtcDate(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function diffDaysUtc(fromStr: string, toStr: string): number {
  const t1 = parseUtcDate(fromStr);
  const t2 = parseUtcDate(toStr);
  return Math.round((t2 - t1) / 86400000);
}

export function getLocalTodayStr(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface CycleVarianceInfo {
  type: "early" | "late" | "delayed" | "on_time";
  daysDiff: number;
  title: string;
  badge: string;
  badgeClass: string;
  cause: string;
  instruction: string;
}

export function computeCycleVariance(
  periods: PeriodEntry[],
  latestPeriod: PeriodEntry | null,
  isPeriodActive: boolean,
  cycleLength: number = 28,
  todayStr: string
): CycleVarianceInfo | null {
  if (!latestPeriod) return null;

  const sorted = periods
    .slice()
    .sort((a, b) => b.start_date.localeCompare(a.start_date));

  if (sorted.length >= 2) {
    const current = sorted[0];
    const previous = sorted[1];
    const prevStartMs = parseUtcDate(previous.start_date);
    const predictedStartMs = prevStartMs + cycleLength * 86400000;
    const actualStartMs = parseUtcDate(current.start_date);
    const diffDays = Math.round((actualStartMs - predictedStartMs) / 86400000);

    if (diffDays <= -2) {
      return {
        type: "early",
        daysDiff: Math.abs(diffDays),
        title: `Period started ${Math.abs(diffDays)} days earlier than predicted`,
        badge: `${Math.abs(diffDays)} Days Early`,
        badgeClass:
          "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
        cause:
          "Acute stress, intense physical exertion, or shortened follicular phase.",
        instruction:
          "Prioritize 8+ hours of deep rest, taper intense cardio late in cycle, and replenish with warm magnesium-rich foods.",
      };
    } else if (diffDays >= 2) {
      return {
        type: "late",
        daysDiff: diffDays,
        title: `Period started ${diffDays} days later than predicted`,
        badge: `${diffDays} Days Late`,
        badgeClass:
          "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
        cause:
          "Delayed ovulation triggered by cortisol spikes, illness, or travel.",
        instruction:
          "Sip soothing chamomile/spearmint tea, avoid strict fasting in luteal phase, and maintain steady hydration.",
      };
    } else {
      return {
        type: "on_time",
        daysDiff: Math.abs(diffDays),
        title: "Period arrived right on predicted schedule",
        badge: "On Schedule ✨",
        badgeClass:
          "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
        cause: "Hormonal rhythm and daily routine are balanced and synchronized.",
        instruction:
          "Maintain your regular sleep schedule and balanced daily habits to sustain this natural rhythm.",
      };
    }
  }

  if (sorted.length >= 1 && !isPeriodActive) {
    const last = sorted[0];
    const lastStartMs = parseUtcDate(last.start_date);
    const nextPredictedMs = lastStartMs + cycleLength * 86400000;
    const todayMs = parseUtcDate(todayStr);
    const overdueDays = Math.round((todayMs - nextPredictedMs) / 86400000);

    if (overdueDays >= 2) {
      return {
        type: "delayed",
        daysDiff: overdueDays,
        title: `Cycle is ${overdueDays} days past predicted start date`,
        badge: `${overdueDays} Days Past Expected`,
        badgeClass:
          "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
        cause:
          "Temporary delay in ovulation due to stress, travel, or physical fatigue.",
        instruction:
          "Take warm baths, reduce caffeine, stay well hydrated, and give yourself extra space to rest.",
      };
    }
  }

  return null;
}

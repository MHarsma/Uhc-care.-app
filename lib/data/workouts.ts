import {
  DetailedExerciseVideo,
  EXERCISE_VIDEO_LIBRARY,
} from "@/lib/data/exercise-videos";

export type ActiveTab = "muscle-focus" | "plans" | "library";

export type WorkoutCategory =
  | "All"
  | "Mobility & Stretch"
  | "Bodyweight"
  | "Strength"
  | "Core"
  | "Cardio";

export type Difficulty = "Beginner" | "Intermediate" | "Advanced";

export interface MuscleFocusDay {
  id: string;
  dayNumber: number; // 0 = Sun, 1 = Mon, 2 = Tue, 3 = Wed, 4 = Thu, 5 = Fri, 6 = Sat
  dayName: string;
  dayShort: string;
  focusTitle: string;
  tagline: string;
  durationMin: number;
  estCalories: number;
  difficulty: Difficulty;
  muscles: string[];
  coverImage: string;
  exerciseIds: string[];
  icon: string;
}

export interface WorkoutPlan {
  id: string;
  title: string;
  description: string;
  durationMin: number;
  difficulty: Difficulty;
  category: Exclude<WorkoutCategory, "All">;
  exerciseIds: string[];
  icon: string;
  coverImage: string;
}

const MOBILITY_STRETCH_IDS = new Set([
  "childs_pose",
  "cat_cow",
  "butterfly",
  "legs_wall",
  "chin_tuck",
  "trap_stretch",
  "pigeon_pose",
  "cobra_stretch",
  "downward_dog",
  "forward_fold",
  "side_lunge",
]);

const CORE_IDS = new Set([
  "pilates_100",
  "bird_dog",
  "deadbug",
  "bicycle_crunches",
  "forearm_plank",
  "reverse_crunches",
  "superman",
]);

const CARDIO_IDS = new Set([
  "jumping_jacks",
  "mountain_climbers",
  "jump_squat",
]);

const STRENGTH_IDS = new Set([
  "rdl",
  "db_chest_press",
  "lateral_raise",
  "db_row",
]);

export function getWorkoutCategory(
  exercise: DetailedExerciseVideo,
): Exclude<WorkoutCategory, "All"> {
  if (MOBILITY_STRETCH_IDS.has(exercise.id)) return "Mobility & Stretch";
  if (CORE_IDS.has(exercise.id)) return "Core";
  if (CARDIO_IDS.has(exercise.id)) return "Cardio";
  if (STRENGTH_IDS.has(exercise.id)) return "Strength";
  return "Bodyweight";
}

export const ALL_EXERCISES = Object.values(EXERCISE_VIDEO_LIBRARY).map((ex) => ({
  ...ex,
  workoutCategory: getWorkoutCategory(ex),
}));

export const CATEGORIES: WorkoutCategory[] = [
  "All",
  "Mobility & Stretch",
  "Bodyweight",
  "Strength",
  "Core",
  "Cardio",
];

export const WEEKLY_MUSCLE_SPLITS: MuscleFocusDay[] = [
  {
    id: "monday-push",
    dayNumber: 1,
    dayName: "Monday",
    dayShort: "Mon",
    focusTitle: "Chest, Triceps & Push Power",
    tagline:
      "All push-up variations, joint-friendly incline, and light dumbbell presses for upper body definition.",
    durationMin: 20,
    estCalories: 140,
    difficulty: "Intermediate",
    muscles: ["Pectorals", "Triceps Brachii", "Anterior Deltoids", "Core"],
    coverImage:
      "https://images.unsplash.com/photo-1598971639058-fab3c3109a00?auto=format&fit=crop&w=800&q=80",
    exerciseIds: [
      "incline_pushup",
      "knee_pushup",
      "standard_pushup",
      "wide_pushup",
      "diamond_pushup",
      "db_chest_press",
    ],
    icon: "💪",
  },
  {
    id: "tuesday-pull",
    dayNumber: 2,
    dayName: "Tuesday",
    dayShort: "Tue",
    focusTitle: "Back, Wings, Rear Delts & Posture",
    tagline:
      "Reverse desk slump, sculpt the posterior chain, and strengthen upper back & rhomboids.",
    durationMin: 22,
    estCalories: 155,
    difficulty: "Intermediate",
    muscles: ["Latissimus Dorsi", "Rhomboids", "Erector Spinae", "Rear Delts"],
    coverImage:
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80",
    exerciseIds: ["db_row", "lateral_raise", "superman", "bird_dog", "rdl"],
    icon: "🦅",
  },
  {
    id: "wednesday-legs",
    dayNumber: 3,
    dayName: "Wednesday",
    dayShort: "Wed",
    focusTitle: "Glutes, Squats & Lower Body Power",
    tagline:
      "Targeted air squats, Bulgarian split squats, jump squats, and glute bridges for lower body firmness.",
    durationMin: 25,
    estCalories: 190,
    difficulty: "Advanced",
    muscles: ["Gluteus Maximus", "Quadriceps", "Hamstrings", "Adductors"],
    coverImage:
      "https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=800&q=80",
    exerciseIds: [
      "squat",
      "sumo_squat",
      "jump_squat",
      "bulgarian_split_squat",
      "walking_lunges",
      "hip_thrust",
      "glute_kickback",
      "wall_sit",
    ],
    icon: "🔥",
  },
  {
    id: "thursday-core",
    dayNumber: 4,
    dayName: "Thursday",
    dayShort: "Thu",
    focusTitle: "Deep Core, Abs & Waistline Alignment",
    tagline:
      "Transverse abdominal recruitment, pelvic floor activation, and safe spinal stabilization.",
    durationMin: 18,
    estCalories: 130,
    difficulty: "Intermediate",
    muscles: [
      "Transverse Abdominis",
      "Rectus Abdominis",
      "Obliques",
      "Pelvic Floor",
    ],
    coverImage:
      "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=800&q=80",
    exerciseIds: [
      "forearm_plank",
      "deadbug",
      "bicycle_crunches",
      "pilates_100",
      "reverse_crunches",
      "bridge",
    ],
    icon: "🎯",
  },
  {
    id: "friday-arms",
    dayNumber: 5,
    dayName: "Friday",
    dayShort: "Fri",
    focusTitle: "Shoulders, Arms & Metabolic Sculpt",
    tagline:
      "Full upper body toning combining lateral raises, chest press, and light cardio stamina.",
    durationMin: 20,
    estCalories: 160,
    difficulty: "Intermediate",
    muscles: ["Deltoids", "Biceps", "Triceps", "Cardiovascular"],
    coverImage:
      "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=800&q=80",
    exerciseIds: [
      "lateral_raise",
      "diamond_pushup",
      "db_row",
      "jumping_jacks",
      "mountain_climbers",
    ],
    icon: "⚡",
  },
  {
    id: "saturday-stretch",
    dayNumber: 6,
    dayName: "Saturday",
    dayShort: "Sat",
    focusTitle: "Deep Hip & Pelvic Release Flow",
    tagline:
      "Soothing hip openers and restorative stretches to release tension and improve lower mobility.",
    durationMin: 18,
    estCalories: 90,
    difficulty: "Beginner",
    muscles: ["Hip Flexors", "Piriformis", "Adductors", "Lower Back"],
    coverImage:
      "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80",
    exerciseIds: [
      "pigeon_pose",
      "side_lunge",
      "butterfly",
      "childs_pose",
      "legs_wall",
    ],
    icon: "🧘",
  },
  {
    id: "sunday-recovery",
    dayNumber: 0,
    dayName: "Sunday",
    dayShort: "Sun",
    focusTitle: "Full-Body Spine & Mobility Flow",
    tagline:
      "Gentle spinal decompression, neck tension release, and restorative yoga for the upcoming week.",
    durationMin: 20,
    estCalories: 85,
    difficulty: "Beginner",
    muscles: ["Spine", "Hamstrings", "Trapezius", "Diaphragm"],
    coverImage:
      "https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=800&q=80",
    exerciseIds: [
      "cat_cow",
      "cobra_stretch",
      "downward_dog",
      "forward_fold",
      "chin_tuck",
      "trap_stretch",
      "childs_pose",
    ],
    icon: "🌿",
  },
];

export const WORKOUT_PLANS: WorkoutPlan[] = [
  {
    id: "pushup-progression",
    title: "Push-Up Mastery Lab",
    description:
      "From elevated beginners to diamond precision. Build chest, triceps, and upper posture.",
    durationMin: 16,
    difficulty: "Intermediate",
    category: "Bodyweight",
    exerciseIds: [
      "incline_pushup",
      "knee_pushup",
      "standard_pushup",
      "wide_pushup",
      "diamond_pushup",
    ],
    icon: "💪",
    coverImage:
      "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "squat-sculptor",
    title: "Complete Squat & Glute Circuit",
    description:
      "Compound squats and single-leg movements targeting every angle of your legs.",
    durationMin: 20,
    difficulty: "Intermediate",
    category: "Bodyweight",
    exerciseIds: [
      "squat",
      "sumo_squat",
      "bulgarian_split_squat",
      "jump_squat",
      "hip_thrust",
    ],
    icon: "⚡",
    coverImage:
      "https://images.unsplash.com/photo-1434608519344-49d77a699e1d?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "stretch-deep-release",
    title: "Deep Full-Body Stretch & Release",
    description:
      "Reclined and gentle yoga postures to relieve back tightness, tight hips, and fatigue.",
    durationMin: 18,
    difficulty: "Beginner",
    category: "Mobility & Stretch",
    exerciseIds: [
      "childs_pose",
      "cat_cow",
      "pigeon_pose",
      "cobra_stretch",
      "downward_dog",
      "forward_fold",
      "legs_wall",
    ],
    icon: "🧘",
    coverImage:
      "https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "full-body-beginner",
    title: "Full Body Foundation",
    description:
      "Gentle bodyweight moves to establish safe technique and joint stability.",
    durationMin: 15,
    difficulty: "Beginner",
    category: "Bodyweight",
    exerciseIds: ["squat", "knee_pushup", "bridge", "bird_dog", "cat_cow"],
    icon: "🌱",
    coverImage:
      "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "light-strength-circuit",
    title: "Dumbbell Sculpt & Strength",
    description:
      "Balanced weights circuit for upper body definition and posterior chain strength.",
    durationMin: 22,
    difficulty: "Intermediate",
    category: "Strength",
    exerciseIds: ["rdl", "db_row", "db_chest_press", "lateral_raise", "superman"],
    icon: "🏋️",
    coverImage:
      "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "core-pilates-pro",
    title: "Pilates Core & Alignment",
    description:
      "Steady spinal stability, pelvic floor recruitment, and waist control.",
    durationMin: 14,
    difficulty: "Beginner",
    category: "Core",
    exerciseIds: [
      "deadbug",
      "bird_dog",
      "forearm_plank",
      "pilates_100",
      "reverse_crunches",
    ],
    icon: "🎯",
    coverImage:
      "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "cardio-burst",
    title: "Metabolic HIIT & Cardio",
    description:
      "High energy bodyweight intervals to elevate heart rate and maximize calorie burn.",
    durationMin: 12,
    difficulty: "Advanced",
    category: "Cardio",
    exerciseIds: [
      "jumping_jacks",
      "jump_squat",
      "mountain_climbers",
      "bicycle_crunches",
    ],
    icon: "🔥",
    coverImage:
      "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "neck-shoulder-desk",
    title: "Neck, Trap & Upper Back Relief",
    description:
      "Designed specifically for desk posture, tension headaches, and neck stiffness.",
    durationMin: 10,
    difficulty: "Beginner",
    category: "Mobility & Stretch",
    exerciseIds: ["chin_tuck", "trap_stretch", "cat_cow", "childs_pose"],
    icon: "🌿",
    coverImage:
      "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80",
  },
];

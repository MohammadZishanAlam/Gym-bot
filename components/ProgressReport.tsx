"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BiometricStats,
  ProgressSummary,
  UserProfile,
} from "../types/fitness";
import { curateDailyMeals, CuratedMeal } from "../lib/curatedMeals";
import {
  ALL_INDIAN_FOODS,
  calculateFoodNutrition,
  IndianFoodItem,
  searchIndianFoods,
} from "../lib/indianFoods";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import {
  Activity,
  Bike,
  Check,
  CheckSquare,
  Clock,
  Droplet,
  Dumbbell,
  Flame,
  Footprints,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Utensils,
  Waves,
} from "lucide-react";

interface ProgressReportProps {
  profile: UserProfile;
  stats: BiometricStats;
  summary: ProgressSummary;
  streakDays: number;
  onAskAI: (prompt: string) => void;
}

type ExerciseStatus = "completed" | "in_progress" | "upcoming";
type HabitKey = "workout" | "hydration" | "nutrition" | "sleep";

interface WorkoutExerciseItem {
  id: string;
  name: string;
  prescription: string;
  status: ExerciseStatus;
}

interface DailyGoalItem {
  id: string;
  text: string;
  meta: string;
  done: boolean;
}

interface CardioDistances {
  running: number;
  swimming: number;
  cycling: number;
}

interface DailyHabitsState {
  workout: boolean;
  hydration: boolean;
  nutrition: boolean;
  sleep: boolean;
}

interface LoggedMeal {
  id: string;
  slot: string;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber?: number;
}

const DEFAULT_EXERCISES: WorkoutExerciseItem[] = [
  {
    id: "ex-1",
    name: "Incline Dumbbell Press",
    prescription: "4 sets x 8-10 reps",
    status: "upcoming",
  },
  {
    id: "ex-2",
    name: "Overhead Shoulder Press",
    prescription: "3 sets x 10 reps",
    status: "upcoming",
  },
  {
    id: "ex-3",
    name: "Dumbbell Lateral Raises",
    prescription: "3 sets x 12 reps",
    status: "upcoming",
  },
  {
    id: "ex-4",
    name: "Tricep Dips",
    prescription: "3 sets x failure",
    status: "upcoming",
  },
];

function MacroDonut({
  proteinPct,
  carbsPct,
  fatsPct,
  totalCalories,
}: {
  proteinPct: number;
  carbsPct: number;
  fatsPct: number;
  totalCalories: number;
}) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const pLen = (proteinPct / 100) * circumference;
  const cLen = (carbsPct / 100) * circumference;
  const fLen = Math.max(0, circumference - pLen - cLen);

  return (
    <div className="relative w-36 h-36 flex-shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 128 128" className="w-36 h-36 -rotate-90">
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="16"
          className="text-zinc-200 dark:text-zinc-800"
        />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="#f43f5e"
          strokeWidth="16"
          strokeDasharray={`${pLen} ${circumference}`}
          strokeDashoffset={0}
        />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="16"
          strokeDasharray={`${cLen} ${circumference}`}
          strokeDashoffset={-pLen}
        />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="#06b6d4"
          strokeWidth="16"
          strokeDasharray={`${fLen} ${circumference}`}
          strokeDashoffset={-(pLen + cLen)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center tabular-nums">
        <span className="text-base font-bold text-zinc-900 dark:text-white">
          {totalCalories}
        </span>
        <span className="text-[11px] text-zinc-600 dark:text-zinc-400">
          Daily Target
        </span>
      </div>
    </div>
  );
}

export default function ProgressReport({
  profile,
  stats,
  summary,
  streakDays,
  onAskAI,
}: ProgressReportProps) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const waterStorageKey = `gymbot_water_${profile.userId}_${todayKey}`;
  const workoutStorageKey = `gymbot_workout_${profile.userId}_${todayKey}`;
  const goalsStorageKey = `gymbot_daily_goals_${profile.userId}_${todayKey}`;
  const cardioStorageKey = `gymbot_cardio_${profile.userId}_${todayKey}`;
  const habitsStorageKey = `gymbot_habits_${profile.userId}_${todayKey}`;
  const mealsStorageKey = `gymbot_meals_v2_${profile.userId}_${todayKey}`;

  const defaultGoals: DailyGoalItem[] = useMemo(
    () => [
      {
        id: "g-water",
        text: `Drink ${stats.waterLiters}L Water`,
        meta: `${stats.waterLiters}L target`,
        done: false,
      },
      {
        id: "g-protein",
        text: `Hit ${stats.macros.proteinGrams}g Protein`,
        meta: `${stats.macros.proteinGrams}g target`,
        done: false,
      },
      {
        id: "g-workout",
        text: "Complete Workout Session",
        meta: "45-60 mins",
        done: false,
      },
      {
        id: "g-steps",
        text: "8,000+ Daily Steps",
        meta: "Active movement",
        done: false,
      },
      {
        id: "g-sleep",
        text: "7.5 Hours Sleep",
        meta: "Tonight's recovery",
        done: false,
      },
    ],
    [stats.waterLiters, stats.macros.proteinGrams]
  );

  const [glassesLogged, setGlassesLogged] = useState(0);
  const [exercises, setExercises] =
    useState<WorkoutExerciseItem[]>(DEFAULT_EXERCISES);
  const [goals, setGoals] = useState<DailyGoalItem[]>(defaultGoals);
  const [newGoalText, setNewGoalText] = useState("");
  const [cardio, setCardio] = useState<CardioDistances>({
    running: 0,
    swimming: 0,
    cycling: 0,
  });
  const [habits, setHabits] = useState<DailyHabitsState>({
    workout: false,
    hydration: false,
    nutrition: false,
    sleep: false,
  });
  const [showCardioInput, setShowCardioInput] = useState(false);
  const [cardioSport, setCardioSport] =
    useState<keyof CardioDistances>("running");
  const [cardioKmInput, setCardioKmInput] = useState("");
  const [loggedMeals, setLoggedMeals] = useState<LoggedMeal[]>([]);
  const [showMealForm, setShowMealForm] = useState(false);
  const [showFoodFinder, setShowFoodFinder] = useState(true);
  const [foodQuery, setFoodQuery] = useState("");
  const [selectedFood, setSelectedFood] = useState<IndianFoodItem>(
    ALL_INDIAN_FOODS[0]
  );
  const [foodGrams, setFoodGrams] = useState(
    String(ALL_INDIAN_FOODS[0].defaultServingGrams)
  );
  const [foodSlot, setFoodSlot] = useState("Lunch");
  const [customSlot, setCustomSlot] = useState("Snack");
  const [customName, setCustomName] = useState("");
  const [customKcal, setCustomKcal] = useState("");
  const [customProtein, setCustomProtein] = useState("");

  useEffect(() => {
    try {
      const w = localStorage.getItem(waterStorageKey);
      setGlassesLogged(w ? Math.max(0, Number(w) || 0) : 0);

      const wk = localStorage.getItem(workoutStorageKey);
      setExercises(wk ? JSON.parse(wk) : DEFAULT_EXERCISES);

      const gl = localStorage.getItem(goalsStorageKey);
      setGoals(gl ? JSON.parse(gl) : defaultGoals);

      const cd = localStorage.getItem(cardioStorageKey);
      if (cd) {
        const parsed = JSON.parse(cd);
        if (parsed.distances) setCardio(parsed.distances);
      }

      const hb = localStorage.getItem(habitsStorageKey);
      if (hb) setHabits(JSON.parse(hb));

      const ml = localStorage.getItem(mealsStorageKey);
      setLoggedMeals(ml ? JSON.parse(ml) : []);
    } catch {
      // Ignore storage error
    }
  }, [
    waterStorageKey,
    workoutStorageKey,
    goalsStorageKey,
    cardioStorageKey,
    habitsStorageKey,
    mealsStorageKey,
    defaultGoals,
  ]);

  const handleAddGlass = (delta: number) => {
    const next = Math.max(0, Math.min(30, glassesLogged + delta));
    setGlassesLogged(next);
    try {
      localStorage.setItem(waterStorageKey, String(next));
    } catch {
      // Ignore
    }

    // Auto-sync water goal completion when daily hydration target met
    const liters = Math.round(next * 0.25 * 100) / 100;
    if (liters >= stats.waterLiters) {
      setGoals((prev) => {
        const updated = prev.map((g) =>
          g.id === "g-water" ? { ...g, done: true } : g
        );
        try {
          localStorage.setItem(goalsStorageKey, JSON.stringify(updated));
        } catch {
          // Ignore
        }
        return updated;
      });
    }
  };

  const cycleExercise = (id: string) => {
    setExercises((prev) => {
      const next = prev.map((ex): WorkoutExerciseItem => {
        if (ex.id !== id) return ex;
        const order: Record<ExerciseStatus, ExerciseStatus> = {
          upcoming: "in_progress",
          in_progress: "completed",
          completed: "upcoming",
        };
        return { ...ex, status: order[ex.status] };
      });
      try {
        localStorage.setItem(workoutStorageKey, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const advanceNextExercise = () => {
    setExercises((prev) => {
      const target =
        prev.find((e) => e.status === "in_progress") ??
        prev.find((e) => e.status === "upcoming");
      if (!target) return prev;
      const next = prev.map((ex): WorkoutExerciseItem => {
        if (ex.id !== target.id) return ex;
        return {
          ...ex,
          status: ex.status === "upcoming" ? "in_progress" : "completed",
        };
      });
      try {
        localStorage.setItem(workoutStorageKey, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const toggleHabit = (key: HabitKey) => {
    setHabits((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(habitsStorageKey, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const toggleGoal = (id: string) => {
    setGoals((prev) => {
      const next = prev.map((g) => (g.id === id ? { ...g, done: !g.done } : g));
      try {
        localStorage.setItem(goalsStorageKey, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleAddDailyGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newGoalText.trim();
    if (!trimmed) return;
    setGoals((prev) => {
      const next = [
        ...prev,
        { id: `custom-${Date.now()}`, text: trimmed, meta: "Custom", done: false },
      ];
      try {
        localStorage.setItem(goalsStorageKey, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    setNewGoalText("");
  };

  const handleAddCardio = (e: React.FormEvent) => {
    e.preventDefault();
    const km = parseFloat(cardioKmInput);
    if (isNaN(km) || km <= 0 || km > 300) return;
    setCardio((prev) => {
      const next = {
        ...prev,
        [cardioSport]: Math.round((prev[cardioSport] + km) * 10) / 10,
      };
      try {
        localStorage.setItem(
          cardioStorageKey,
          JSON.stringify({ distances: next })
        );
      } catch {
        // Ignore
      }
      return next;
    });
    setCardioKmInput("");
    setShowCardioInput(false);
  };

  const saveLoggedMeals = (next: LoggedMeal[]) => {
    setLoggedMeals(next);
    try {
      localStorage.setItem(mealsStorageKey, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const handleLogCuratedMeal = (meal: CuratedMeal) => {
    saveLoggedMeals([
      ...loggedMeals,
      {
        id: `${meal.id}-${Date.now()}`,
        slot: meal.slot,
        name: meal.name,
        kcal: meal.kcal,
        protein: meal.protein,
        carbs: meal.carbs,
        fats: meal.fats,
        fiber: meal.fiber,
      },
    ]);
  };

  const foodMatches = useMemo(
    () => searchIndianFoods(foodQuery, profile.dietaryPreference, 8),
    [foodQuery, profile.dietaryPreference]
  );

  const calculatedIndianNutrients = useMemo(
    () => calculateFoodNutrition(selectedFood, Number(foodGrams) || 100),
    [selectedFood, foodGrams]
  );

  const handleSelectIndianFood = (food: IndianFoodItem) => {
    setSelectedFood(food);
    setFoodGrams(String(food.defaultServingGrams));
  };

  const handleLogIndianFood = (e: React.FormEvent) => {
    e.preventDefault();
    const calc = calculatedIndianNutrients;
    saveLoggedMeals([
      ...loggedMeals,
      {
        id: `ifct-${selectedFood.code}-${Date.now()}`,
        slot: foodSlot,
        name: `${selectedFood.name} (${calc.grams}g)`,
        kcal: calc.kcal,
        protein: calc.protein,
        carbs: calc.carbs,
        fats: calc.fats,
        fiber: calc.fiber,
      },
    ]);
  };

  const handleAddCustomMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customName.trim();
    const kcal = Math.max(1, Math.round(Number(customKcal) || 0));
    const protein = Math.max(0, Math.round(Number(customProtein) || 0));
    if (!name || !kcal) return;
    saveLoggedMeals([
      ...loggedMeals,
      {
        id: `custom-meal-${Date.now()}`,
        slot: customSlot,
        name,
        kcal,
        protein,
        carbs: Math.round((kcal * 0.4) / 4),
        fats: Math.round((kcal * 0.25) / 9),
      },
    ]);
    setCustomName("");
    setCustomKcal("");
    setCustomProtein("");
    setShowMealForm(false);
  };

  const handleRemoveMeal = (id: string) => {
    saveLoggedMeals(loggedMeals.filter((m) => m.id !== id));
  };

  const consumedKcal = loggedMeals.reduce((sum, m) => sum + m.kcal, 0);
  const consumedProtein =
    Math.round(loggedMeals.reduce((sum, m) => sum + m.protein, 0) * 10) / 10;
  const consumedCarbs =
    Math.round(loggedMeals.reduce((sum, m) => sum + m.carbs, 0) * 10) / 10;
  const consumedFats =
    Math.round(loggedMeals.reduce((sum, m) => sum + m.fats, 0) * 10) / 10;
  const consumedFiber =
    Math.round(loggedMeals.reduce((sum, m) => sum + (m.fiber ?? 0), 0) * 10) /
    10;

  const remainingKcal = Math.max(0, stats.targetCalories - consumedKcal);
  const remainingProtein = Math.max(
    0,
    stats.macros.proteinGrams - consumedProtein
  );

  const curatedMeals = useMemo(
    () => curateDailyMeals(profile, stats, consumedKcal),
    [profile, stats, consumedKcal]
  );

  const proteinPct = Math.round(
    (stats.macros.proteinKcal / stats.targetCalories) * 100
  );
  const carbsPct = Math.round(
    (stats.macros.carbsKcal / stats.targetCalories) * 100
  );
  const fatsPct = Math.max(0, 100 - proteinPct - carbsPct);

  const energyDelta = stats.targetCalories - stats.tdee;
  const targetGlasses = Math.max(1, Math.round(stats.waterLiters * 4));
  const waterLoggedLiters = Math.round(glassesLogged * 0.25 * 100) / 100;
  const waterPct = Math.min(
    100,
    Math.round((waterLoggedLiters / stats.waterLiters) * 100)
  );
  const hydrationText =
    waterLoggedLiters >= stats.waterLiters
      ? "Daily hydration goal met!"
      : glassesLogged >= Math.max(1, targetGlasses - 2)
      ? "Almost at today's goal!"
      : `${stats.waterLiters} L daily target`;

  const completedExercises = exercises.filter(
    (e) => e.status === "completed"
  ).length;
  const workoutPct = Math.round(
    (completedExercises / Math.max(1, exercises.length)) * 100
  );

  const completedGoals = goals.filter((g) => g.done).length;
  const goalsPct =
    goals.length > 0 ? Math.round((completedGoals / goals.length) * 100) : 0;

  const estimatedCardioKcal = Math.round(
    cardio.running * 62 + cardio.swimming * 85 + cardio.cycling * 32
  );

  const habitItems: { key: HabitKey; label: string; icon: typeof Activity }[] = [
    { key: "workout", label: "Workout", icon: Activity },
    { key: "hydration", label: "Hydration", icon: Droplet },
    { key: "nutrition", label: "Nutrition", icon: Utensils },
    { key: "sleep", label: "Sleep", icon: Moon },
  ];

  return (
    <div className="space-y-4 max-w-7xl mx-auto w-full pb-4">
      {/* Hero Banner with Meal Prep & Hydration Imagery */}
      <Card
        padding="none"
        className="relative overflow-hidden border-emerald-300/70 dark:border-emerald-800/60"
      >
        <img
          src="/images/hero-daily.jpg"
          alt=""
          className="absolute inset-y-0 right-0 w-full md:w-1/2 h-full object-cover opacity-55 dark:opacity-65"
        />
        <div className="relative z-10 p-5 sm:p-6 bg-gradient-to-r from-white via-white/95 to-emerald-50/75 dark:from-zinc-900 dark:via-zinc-900/94 dark:to-emerald-950/60">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-medium">
                  {stats.adaptivePhase} ·{" "}
                  {energyDelta > 0 ? `+${energyDelta}` : energyDelta} kcal calibration
                </span>
                <span className="text-zinc-600 dark:text-zinc-400 tabular-nums">
                  {Math.abs(summary.remainingToGoalKg)} kg from {profile.targetWeightKg}{" "}
                  kg target
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
                <span>Today&apos;s Daily Progress &amp; Targets, {profile.name}</span>
                <Sparkles className="w-5 h-5 text-amber-500 flex-shrink-0" />
              </h2>

              <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                {stats.adaptiveReason}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="px-3.5 py-2 rounded-xl bg-white/90 dark:bg-[#09090b]/85 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white tabular-nums">
                {completedGoals} / {goals.length} Daily Goals Done ({goalsPct}%)
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  onAskAI(
                    `Adjust today's remaining meals and workout: I have consumed ${consumedKcal} kcal and ${consumedProtein}g protein out of ${stats.targetCalories} kcal (${stats.macros.proteinGrams}g protein) on a ${profile.dietaryPreference} diet.`
                  )
                }
              >
                <MessageSquare className="w-3.5 h-3.5" /> Chat with Coach
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Top Row: Macronutrients + Energy Balance (7/12) & Hydration Tracker (5/12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card padding="md" className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
              <Utensils className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Daily Macronutrients &amp; Energy Balance</span>
            </div>
            <span className="text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
              Remaining today:{" "}
              <strong className="text-zinc-900 dark:text-white">
                {remainingKcal} kcal
              </strong>{" "}
              · {remainingProtein}g protein
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <MacroDonut
              proteinPct={proteinPct}
              carbsPct={carbsPct}
              fatsPct={fatsPct}
              totalCalories={stats.targetCalories}
            />

            <div className="flex-1 w-full space-y-3 tabular-nums">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    Protein: {consumedProtein} / {stats.macros.proteinGrams} g
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-400">
                    {Math.min(
                      100,
                      Math.round(
                        (consumedProtein / Math.max(1, stats.macros.proteinGrams)) *
                          100
                      )
                    )}
                    % ({proteinPct}% split)
                  </span>
                </div>
                <div className="h-2 bg-zinc-100 dark:bg-[#09090b] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800">
                  <div
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (consumedProtein /
                            Math.max(1, stats.macros.proteinGrams)) *
                            100
                        )
                      )}%`,
                    }}
                    className="h-full bg-rose-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    Carbs: {consumedCarbs} / {stats.macros.carbsGrams} g
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-400">
                    {Math.min(
                      100,
                      Math.round(
                        (consumedCarbs / Math.max(1, stats.macros.carbsGrams)) *
                          100
                      )
                    )}
                    % ({carbsPct}% split)
                  </span>
                </div>
                <div className="h-2 bg-zinc-100 dark:bg-[#09090b] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800">
                  <div
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (consumedCarbs / Math.max(1, stats.macros.carbsGrams)) *
                            100
                        )
                      )}%`,
                    }}
                    className="h-full bg-amber-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                    Fats: {consumedFats} / {stats.macros.fatsGrams} g
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-400">
                    {Math.min(
                      100,
                      Math.round(
                        (consumedFats / Math.max(1, stats.macros.fatsGrams)) *
                          100
                      )
                    )}
                    % ({fatsPct}% split)
                  </span>
                </div>
                <div className="h-2 bg-zinc-100 dark:bg-[#09090b] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800">
                  <div
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (consumedFats / Math.max(1, stats.macros.fatsGrams)) *
                            100
                        )
                      )}%`,
                    }}
                    className="h-full bg-cyan-500 transition-all"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-700 dark:text-zinc-300">
                <span>
                  Daily Target:{" "}
                  <strong className="text-zinc-900 dark:text-white">
                    {stats.targetCalories} kcal
                  </strong>
                </span>
                <span>Maintenance TDEE: {stats.tdee} kcal</span>
                <span className="font-semibold text-amber-700 dark:text-amber-300">
                  {energyDelta > 0 ? `+${energyDelta}` : energyDelta} kcal{" "}
                  {energyDelta < 0
                    ? "deficit"
                    : energyDelta > 0
                    ? "surplus"
                    : "maintenance"}
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* Hydration Tracker with Dual Layered SVG Wave */}
        <Card
          padding="md"
          className="lg:col-span-5 relative overflow-hidden flex flex-col justify-between space-y-5"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 600 120"
            preserveAspectRatio="none"
            className="absolute bottom-0 inset-x-0 w-full h-28 pointer-events-none"
          >
            <path
              fill="currentColor"
              className="text-sky-500/15 dark:text-sky-500/20"
              d="M0,45 C120,85 240,12 360,48 C460,78 540,28 600,40 L600,120 L0,120 Z"
            />
            <path
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="text-sky-500/60 dark:text-cyan-400/70"
              d="M0,45 C120,85 240,12 360,48 C460,78 540,28 600,40"
            />
            <path
              fill="currentColor"
              className="text-cyan-500/10 dark:text-cyan-400/15"
              d="M0,68 C150,28 300,90 450,55 C530,38 570,58 600,52 L600,120 L0,120 Z"
            />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
              <Droplet className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Hydration Tracker</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleAddGlass(-1)}
                disabled={glassesLogged === 0}
                aria-label="Remove one glass of water"
              >
                -1
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleAddGlass(1)}
              >
                <Plus className="w-3.5 h-3.5" /> Add glass
              </Button>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-4 tabular-nums py-2">
            <div className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 flex-shrink-0">
              <Droplet className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-2xl font-bold text-zinc-900 dark:text-white">
                {waterLoggedLiters} L{" "}
                <span className="text-sm font-normal text-zinc-600 dark:text-zinc-400">
                  / {stats.waterLiters} L
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                {glassesLogged} / {targetGlasses} glasses (250 ml) · {waterPct}% ·{" "}
                {hydrationText}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Bottom 3-Column Execution Bento: Workout & Habits, Daily Goals & Cardio, Curated Meals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Column 1: Today's Workout Plan & Habits */}
        <Card padding="md" className="flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                  <Dumbbell className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    Today&apos;s Workout Plan
                  </h3>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    45-60 min · {exercises.length} Exercises
                  </p>
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={advanceNextExercise}
                disabled={completedExercises === exercises.length}
              >
                {completedExercises === exercises.length ? "Done" : "Advance"}
              </Button>
            </div>

            <div className="space-y-2">
              {exercises.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => cycleExercise(ex.id)}
                  className="w-full flex items-center justify-between gap-2 text-left text-xs p-2 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {ex.name}
                    </div>
                    <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
                      {ex.prescription}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium border flex-shrink-0 ${
                      ex.status === "completed"
                        ? "bg-emerald-100 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                        : ex.status === "in_progress"
                        ? "bg-amber-100 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-300"
                        : "bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                    }`}
                  >
                    {ex.status === "completed"
                      ? "Completed"
                      : ex.status === "in_progress"
                      ? "In Progress"
                      : "Upcoming"}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-1 tabular-nums">
              <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  style={{ width: `${workoutPct}%` }}
                  className="h-full bg-emerald-500 transition-all"
                />
              </div>
              <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
                {workoutPct}% Complete · Click exercise to cycle status
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
              Daily Habits Check
            </div>
            <div className="grid grid-cols-2 gap-2">
              {habitItems.map(({ key, label, icon: Icon }) => {
                const done = habits[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleHabit(key)}
                    aria-pressed={done}
                    className={`px-2.5 py-2 rounded-xl border flex items-center justify-between text-xs transition cursor-pointer ${
                      done
                        ? "bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800/70 text-zinc-900 dark:text-white"
                        : "bg-zinc-50 dark:bg-[#09090b] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Icon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      {label}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center border ${
                        done
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : "border-zinc-300 dark:border-zinc-700 text-transparent"
                      }`}
                    >
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Column 2: Daily Goals & Cardio */}
        <Card padding="md" className="flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm font-semibold text-zinc-900 dark:text-white">
              <span className="inline-flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Daily Goals Checklist
              </span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">
                {goalsPct}%
              </span>
            </div>

            <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                style={{ width: `${goalsPct}%` }}
                className="h-full bg-emerald-500 transition-all"
              />
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {goals.map((goal) => (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => toggleGoal(goal.id)}
                  className="w-full flex items-center justify-between gap-2 text-left text-xs py-1.5 px-2 rounded-lg hover:bg-zinc-50 dark:hover:bg-[#09090b] transition cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border flex-shrink-0 ${
                        goal.done
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : "border-zinc-300 dark:border-zinc-700 text-transparent"
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                    <span
                      className={`truncate ${
                        goal.done
                          ? "text-zinc-900 dark:text-white font-medium"
                          : "text-zinc-700 dark:text-zinc-300"
                      }`}
                    >
                      {goal.text}
                    </span>
                  </span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 flex-shrink-0 tabular-nums">
                    {goal.meta}
                  </span>
                </button>
              ))}
            </div>

            <form onSubmit={handleAddDailyGoal} className="flex gap-2">
              <input
                aria-label="Add custom daily goal"
                type="text"
                value={newGoalText}
                onChange={(e) => setNewGoalText(e.target.value)}
                placeholder="+ Add custom daily goal"
                className="flex-1 h-9 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              />
              {newGoalText.trim() && (
                <Button type="submit" variant="secondary" size="sm">
                  Add
                </Button>
              )}
            </form>
          </div>

          {/* Cardio Distances */}
          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900 dark:text-white inline-flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                Cardio &amp; Distances (~{estimatedCardioKcal} kcal)
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowCardioInput(!showCardioInput)}
              >
                <Plus className="w-3 h-3" /> Add km
              </Button>
            </div>

            {showCardioInput && (
              <form onSubmit={handleAddCardio} className="flex items-center gap-1.5">
                <select
                  aria-label="Cardio type"
                  value={cardioSport}
                  onChange={(e) =>
                    setCardioSport(e.target.value as keyof CardioDistances)
                  }
                  className="h-8 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 text-xs"
                >
                  <option value="running">Running</option>
                  <option value="swimming">Swimming</option>
                  <option value="cycling">Cycling</option>
                </select>
                <input
                  aria-label="Distance in km"
                  type="number"
                  step="0.1"
                  min={0.1}
                  placeholder="km"
                  value={cardioKmInput}
                  onChange={(e) => setCardioKmInput(e.target.value)}
                  className="w-20 h-8 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 text-xs tabular-nums"
                />
                <Button type="submit" variant="secondary" size="sm">
                  Save
                </Button>
              </form>
            )}

            <div className="flex flex-wrap gap-1.5 tabular-nums text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
                <Footprints className="w-3 h-3 text-emerald-500" />
                Run: {cardio.running} km
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
                <Waves className="w-3 h-3 text-sky-500" />
                Swim: {cardio.swimming} km
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
                <Bike className="w-3 h-3 text-amber-500" />
                Cycle: {cardio.cycling} km
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300">
                <Flame className="w-3 h-3" /> {streakDays}d streak
              </span>
            </div>
          </div>
        </Card>

        {/* Column 3: Indian Food Nutrient Calculator, Curated Meals & Diet Log */}
        <Card padding="md" className="flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Indian Food Calc &amp; Diet Log
                </h3>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 tabular-nums mt-0.5">
                  {remainingKcal} kcal left · {Math.round(remainingProtein * 10) / 10}g protein left
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant={showFoodFinder ? "primary" : "secondary"}
                  size="sm"
                  onClick={() => setShowFoodFinder(!showFoodFinder)}
                >
                  <Search className="w-3 h-3" /> IFCT ({ALL_INDIAN_FOODS.length})
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowMealForm(!showMealForm)}
                >
                  <Plus className="w-3 h-3" /> Custom
                </Button>
              </div>
            </div>

            {showFoodFinder && (
              <form
                onSubmit={handleLogIndianFood}
                className="p-3 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-emerald-500/30 space-y-2.5"
              >
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    aria-label="Search Indian foods"
                    type="text"
                    value={foodQuery}
                    onChange={(e) => setFoodQuery(e.target.value)}
                    placeholder="Search roti, dal, paneer, idli, chawal, chicken..."
                    className="w-full h-8 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg pl-8 pr-2.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  />
                </div>

                {/* Matching foods selector list */}
                <div className="max-h-28 overflow-y-auto space-y-1 pr-0.5">
                  {foodMatches.map((food) => {
                    const active = selectedFood.code === food.code;
                    return (
                      <button
                        key={food.code}
                        type="button"
                        onClick={() => handleSelectIndianFood(food)}
                        className={`w-full px-2 py-1.5 rounded-lg text-left text-[11px] flex items-center justify-between gap-2 transition cursor-pointer ${
                          active
                            ? "bg-emerald-500/15 border border-emerald-500/40 text-zinc-900 dark:text-white font-semibold"
                            : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400"
                        }`}
                      >
                        <span className="truncate">{food.name}</span>
                        <span className="flex-shrink-0 tabular-nums text-zinc-500 dark:text-zinc-400">
                          {food.kcal} kcal · {food.protein}g P/100g
                        </span>
                      </button>
                    );
                  })}
                  {foodMatches.length === 0 && (
                    <p className="text-[11px] text-zinc-500 py-2 text-center">
                      No matching IFCT / cooked dish found for &ldquo;{foodQuery}&rdquo;.
                    </p>
                  )}
                </div>

                {/* Selected Item Portion Calculator */}
                <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2 tabular-nums">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-zinc-900 dark:text-white truncate">
                      {selectedFood.name}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 flex-shrink-0">
                      {selectedFood.defaultServingLabel}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[0.5, 1, 1.5, 2].map((mult) => (
                      <button
                        key={mult}
                        type="button"
                        onClick={() =>
                          setFoodGrams(
                            String(Math.round(selectedFood.defaultServingGrams * mult))
                          )
                        }
                        className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-emerald-500 cursor-pointer"
                      >
                        {mult}x
                      </button>
                    ))}
                    <div className="flex items-center gap-1 ml-auto">
                      <input
                        aria-label="Portion in grams"
                        type="number"
                        min={1}
                        max={2000}
                        value={foodGrams}
                        onChange={(e) => setFoodGrams(e.target.value)}
                        className="w-16 h-7 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-zinc-700 rounded px-2 text-xs text-right tabular-nums"
                      />
                      <span className="text-[11px] text-zinc-500">g</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1 text-center text-[11px] pt-1 border-t border-zinc-200 dark:border-zinc-800">
                    <div>
                      <strong className="text-zinc-900 dark:text-white block">
                        {calculatedIndianNutrients.kcal}
                      </strong>
                      <span className="text-zinc-500">kcal</span>
                    </div>
                    <div>
                      <strong className="text-rose-600 dark:text-rose-400 block">
                        {calculatedIndianNutrients.protein}g
                      </strong>
                      <span className="text-zinc-500">Protein</span>
                    </div>
                    <div>
                      <strong className="text-amber-600 dark:text-amber-400 block">
                        {calculatedIndianNutrients.carbs}g
                      </strong>
                      <span className="text-zinc-500">Carbs</span>
                    </div>
                    <div>
                      <strong className="text-cyan-600 dark:text-cyan-400 block">
                        {calculatedIndianNutrients.fats}g
                      </strong>
                      <span className="text-zinc-500">Fats</span>
                    </div>
                  </div>

                  <div className="text-[10px] text-zinc-600 dark:text-zinc-400 flex flex-wrap justify-between gap-1 pt-0.5">
                    <span>Fiber: {calculatedIndianNutrients.fiber}g</span>
                    <span>Ca: {calculatedIndianNutrients.calciumMg}mg</span>
                    <span>Iron: {calculatedIndianNutrients.ironMg}mg</span>
                    <span>Vit C: {calculatedIndianNutrients.vitCMg}mg</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Meal slot for Indian food"
                    value={foodSlot}
                    onChange={(e) => setFoodSlot(e.target.value)}
                    className="h-8 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 text-xs"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Snack">Snack</option>
                    <option value="Dinner">Dinner</option>
                  </select>
                  <Button type="submit" variant="primary" size="sm" className="flex-1">
                    <Plus className="w-3.5 h-3.5" /> Log to {foodSlot}
                  </Button>
                </div>
              </form>
            )}

            {showMealForm && (
              <form
                onSubmit={handleAddCustomMeal}
                className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-2"
              >
                <div className="grid grid-cols-3 gap-1.5">
                  <select
                    aria-label="Meal slot"
                    value={customSlot}
                    onChange={(e) => setCustomSlot(e.target.value)}
                    className="h-8 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 text-xs"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Snack">Snack</option>
                    <option value="Dinner">Dinner</option>
                  </select>
                  <input
                    aria-label="Calories"
                    type="number"
                    min={1}
                    placeholder="kcal"
                    value={customKcal}
                    onChange={(e) => setCustomKcal(e.target.value)}
                    className="h-8 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 text-xs tabular-nums"
                  />
                  <input
                    aria-label="Protein grams"
                    type="number"
                    min={0}
                    placeholder="P (g)"
                    value={customProtein}
                    onChange={(e) => setCustomProtein(e.target.value)}
                    className="h-8 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 text-xs tabular-nums"
                  />
                </div>
                <div className="flex gap-1.5">
                  <input
                    aria-label="Food description"
                    type="text"
                    placeholder="e.g., Paneer wrap"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="flex-1 h-8 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2.5 text-xs"
                  />
                  <Button type="submit" variant="secondary" size="sm">
                    Add
                  </Button>
                </div>
              </form>
            )}

            {/* Curated Recommendations */}
            <div className="space-y-1.5">
              {curatedMeals.map((meal) => {
                const alreadyLogged = loggedMeals.some(
                  (m) => m.name === meal.name
                );
                return (
                  <div
                    key={meal.id}
                    className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-zinc-900 dark:text-white truncate">
                          {meal.slot}: {meal.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-600 dark:text-zinc-400 flex flex-wrap items-center gap-2 mt-0.5 tabular-nums">
                        <span>
                          {meal.kcal} kcal · {meal.protein}g P · {meal.carbs}g C
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="w-3 h-3" /> {meal.prepTime}
                        </span>
                      </div>
                    </div>
                    <Button
                      variant={alreadyLogged ? "ghost" : "secondary"}
                      size="sm"
                      disabled={alreadyLogged}
                      onClick={() => handleLogCuratedMeal(meal)}
                    >
                      {alreadyLogged ? (
                        <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                          <Check className="w-3 h-3" /> Logged
                        </span>
                      ) : (
                        <>
                          <Plus className="w-3 h-3" /> Log
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>

            {/* Today's Logged Foods */}
            {loggedMeals.length > 0 && (
              <div className="space-y-1 pt-1 max-h-28 overflow-y-auto text-[11px] tabular-nums">
                {loggedMeals.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50"
                  >
                    <span className="truncate text-zinc-800 dark:text-zinc-200">
                      <strong>{m.slot}:</strong> {m.name} ({m.kcal} kcal ·{" "}
                      {m.protein}g P)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMeal(m.id)}
                      aria-label={`Remove ${m.name}`}
                      className="text-zinc-500 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
            Today: {consumedKcal} / {stats.targetCalories} kcal ·{" "}
            {consumedProtein}g P · {consumedFiber}g fiber
          </div>
        </Card>
      </div>
    </div>
  );
}

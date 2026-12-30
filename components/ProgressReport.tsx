"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BiometricStats,
  ProgressEntry,
  ProgressSummary,
  UserProfile,
} from "../types/fitness";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Tabs } from "./ui/Tabs";
import { useTheme } from "./ThemeProvider";
import {
  Activity,
  Bike,
  Calendar,
  Check,
  CheckSquare,
  Download,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  MessageSquare,
  Plus,
  Printer,
  Sparkles,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Utensils,
  Waves,
} from "lucide-react";

interface ProgressReportProps {
  profile: UserProfile;
  stats: BiometricStats;
  entries: ProgressEntry[];
  summary: ProgressSummary;
  streakDays: number;
  initialOpenLogForm?: boolean;
  onLogCheckIn: (payload: {
    weightKg: number;
    recordedAt?: string;
    neckCm?: number | null;
    waistCm?: number | null;
    hipCm?: number | null;
    caloriesLogged?: number | null;
    workoutDone: boolean;
    notes?: string;
  }) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
  onAskAIProgress: () => void;
}

type ChartMetric = "weightKg" | "bodyFatPct" | "bmi" | "targetCalories";
type Timeframe = "1W" | "1M" | "3M" | "ALL";
type ExerciseStatus = "completed" | "in_progress" | "upcoming";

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

interface ConditioningTask {
  id: string;
  text: string;
  done: boolean;
}

interface MealEntry {
  id: string;
  meal: string;
  name: string;
  kcal: number;
  protein: number;
}

const CHART_TABS = [
  { id: "weightKg" as const, label: "Weight" },
  { id: "bodyFatPct" as const, label: "Body Fat" },
  { id: "bmi" as const, label: "BMI" },
  { id: "targetCalories" as const, label: "Calories" },
];

const TIMEFRAME_TABS = [
  { id: "1W" as const, label: "1W" },
  { id: "1M" as const, label: "1M" },
  { id: "3M" as const, label: "3M" },
  { id: "ALL" as const, label: "All" },
];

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

const DEFAULT_CONDITIONING: ConditioningTask[] = [
  { id: "cond-1", text: "10-min mobility warm-up", done: false },
  { id: "cond-2", text: "8,000+ daily steps", done: false },
  { id: "cond-3", text: "15-min Zone 2 cooldown", done: false },
];

function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1
    ? `${count} ${singular}`
    : `${count} ${plural ?? `${singular}s`}`;
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function CircularGoalRing({ pct }: { pct: number }) {
  const r = 15;
  const circ = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, pct));
  const filled = (clamped / 100) * circ;
  return (
    <svg viewBox="0 0 38 38" className="w-9 h-9 -rotate-90 flex-shrink-0">
      <circle
        cx="19"
        cy="19"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        className="text-zinc-200 dark:text-zinc-800"
      />
      <circle
        cx="19"
        cy="19"
        r={r}
        fill="none"
        stroke="#10b981"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circ}`}
      />
    </svg>
  );
}

function TrendChart({
  entries,
  metric,
  targetWeightKg,
}: {
  entries: ProgressEntry[];
  metric: ChartMetric;
  targetWeightKg: number;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const containerRef = useRef<HTMLDivElement>(null);
  const [chartWidth, setChartWidth] = useState(360);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.max(260, Math.round(el.clientWidth));
      setChartWidth(next);
    };
    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const sorted = [...entries].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
  );

  if (sorted.length < 2) {
    return (
      <div
        ref={containerRef}
        className="w-full h-52 flex items-center justify-center text-xs text-zinc-600 dark:text-zinc-400 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-xl px-4 text-center"
      >
        Log one more check-in to see your trend.
      </div>
    );
  }

  const values = sorted.map((e) => Number(e[metric]));
  const allVals = metric === "weightKg" ? [...values, targetWeightKg] : values;
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const pad = Math.max(0.5, (rawMax - rawMin) * 0.18);
  const minVal = rawMin - pad;
  const maxVal = rawMax + pad;
  const span = maxVal - minVal || 1;

  const width = chartWidth;
  const height = 210;
  const leftPad = 40;
  const rightPad = 12;
  const topPad = 20;
  const bottomPad = 30;
  const plotW = Math.max(100, width - leftPad - rightPad);
  const plotH = height - topPad - bottomPad;

  const getX = (idx: number) =>
    leftPad + (idx / (sorted.length - 1)) * plotW;
  const getY = (val: number) =>
    topPad + plotH - ((val - minVal) / span) * plotH;

  const points = sorted
    .map((e, i) => `${getX(i).toFixed(1)},${getY(Number(e[metric])).toFixed(1)}`)
    .join(" ");

  const areaPoints = `${getX(0).toFixed(1)},${(topPad + plotH).toFixed(
    1
  )} ${points} ${getX(sorted.length - 1).toFixed(1)},${(
    topPad + plotH
  ).toFixed(1)}`;

  const unitLabel =
    metric === "weightKg"
      ? "kg"
      : metric === "bodyFatPct"
      ? "%"
      : metric === "targetCalories"
      ? "kcal"
      : "";

  const yTicks = [0, 0.5, 1].map((t) => {
    const val = minVal + t * span;
    return {
      y: getY(val),
      label:
        metric === "targetCalories"
          ? Math.round(val).toString()
          : val.toFixed(1),
    };
  });

  const targetY = metric === "weightKg" ? getY(targetWeightKg) : null;
  const gridColor = isDark ? "#27272a" : "#e4e4e7";
  const axisTextColor = isDark ? "#a1a1aa" : "#52525b";
  const pointFill = isDark ? "#09090b" : "#ffffff";
  const targetLabelColor = isDark ? "#6ee7b7" : "#047857";

  return (
    <div ref={containerRef} className="w-full">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[210px] block select-none"
        role="img"
        aria-label="Progress trend chart"
      >
        <defs>
          <linearGradient id="progressAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={leftPad}
              y1={tick.y}
              x2={width - rightPad}
              y2={tick.y}
              stroke={gridColor}
              strokeDasharray="4 4"
            />
            <text
              x={leftPad - 8}
              y={tick.y + 4}
              textAnchor="end"
              fill={axisTextColor}
              fontSize="11"
            >
              {tick.label}
            </text>
          </g>
        ))}

        {targetY !== null && (
          <g>
            <line
              x1={leftPad}
              y1={targetY}
              x2={width - rightPad}
              y2={targetY}
              stroke="#10b981"
              strokeWidth="1.25"
              strokeDasharray="5 4"
            />
            <text
              x={width - rightPad}
              y={Math.max(12, targetY - 6)}
              textAnchor="end"
              fill={targetLabelColor}
              fontSize="11"
              fontWeight="500"
            >
              Goal: {targetWeightKg} kg
            </text>
          </g>
        )}

        <polygon points={areaPoints} fill="url(#progressAreaGrad)" />
        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.25"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
        />

        {sorted.map((entry, idx) => {
          const cx = getX(idx);
          const cy = getY(Number(entry[metric]));
          const val = entry[metric];
          const showLabel =
            sorted.length <= 5 ||
            idx === 0 ||
            idx === sorted.length - 1 ||
            idx === Math.floor(sorted.length / 2);

          return (
            <g key={entry.id}>
              <circle
                cx={cx}
                cy={cy}
                r="4"
                fill={pointFill}
                stroke="#10b981"
                strokeWidth="2.25"
              >
                <title>
                  {`${formatShortDate(entry.recordedAt)}: ${val} ${unitLabel}`}
                </title>
              </circle>
              {showLabel && (
                <text
                  x={cx}
                  y={height - 8}
                  textAnchor={
                    idx === 0
                      ? "start"
                      : idx === sorted.length - 1
                      ? "end"
                      : "middle"
                  }
                  fill={axisTextColor}
                  fontSize="11"
                >
                  {formatShortDate(entry.recordedAt)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function ProgressReport({
  profile,
  stats,
  entries,
  summary,
  streakDays,
  initialOpenLogForm = false,
  onLogCheckIn,
  onDeleteEntry,
  onAskAIProgress,
}: ProgressReportProps) {
  const [showLogForm, setShowLogForm] = useState(initialOpenLogForm);
  const [chartMetric, setChartMetric] = useState<ChartMetric>("weightKg");
  const [timeframe, setTimeframe] = useState<Timeframe>("ALL");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [recordedDate, setRecordedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [waistCm, setWaistCm] = useState(
    profile.waistCm ? String(profile.waistCm) : ""
  );
  const [neckCm, setNeckCm] = useState(
    profile.neckCm ? String(profile.neckCm) : ""
  );
  const [hipCm, setHipCm] = useState(
    profile.hipCm ? String(profile.hipCm) : ""
  );
  const [caloriesLogged, setCaloriesLogged] = useState("");
  const [workoutDone, setWorkoutDone] = useState(true);
  const [notes, setNotes] = useState("");

  // Daily interactive planners persisted per user & date
  const todayKey = new Date().toISOString().slice(0, 10);
  const workoutStorageKey = `gymbot_workout_${profile.userId}_${todayKey}`;
  const goalsStorageKey = `gymbot_daily_goals_${profile.userId}_${todayKey}`;
  const cardioStorageKey = `gymbot_cardio_${profile.userId}_${todayKey}`;
  const mealsStorageKey = `gymbot_meals_${profile.userId}_${todayKey}`;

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
        id: "g-checkin",
        text: "Log Daily Check-in",
        meta: `${profile.weightKg} kg`,
        done: false,
      },
      {
        id: "g-workout",
        text: "Complete Workout Session",
        meta: "30-60 mins",
        done: false,
      },
      {
        id: "g-sleep",
        text: "7.5 Hours Sleep",
        meta: "Tonight's goal",
        done: false,
      },
    ],
    [stats.waterLiters, stats.macros.proteinGrams, profile.weightKg]
  );

  const [exercises, setExercises] =
    useState<WorkoutExerciseItem[]>(DEFAULT_EXERCISES);
  const [goals, setGoals] = useState<DailyGoalItem[]>(defaultGoals);
  const [newGoalText, setNewGoalText] = useState("");
  const [cardio, setCardio] = useState<CardioDistances>({
    running: 0,
    swimming: 0,
    cycling: 0,
  });
  const [condTasks, setCondTasks] =
    useState<ConditioningTask[]>(DEFAULT_CONDITIONING);
  const [showCardioInput, setShowCardioInput] = useState(false);
  const [cardioSport, setCardioSport] =
    useState<keyof CardioDistances>("running");
  const [cardioKmInput, setCardioKmInput] = useState("");
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [showMealInput, setShowMealInput] = useState(false);
  const [mealLabel, setMealLabel] = useState("Meal");
  const [mealName, setMealName] = useState("");
  const [mealKcal, setMealKcal] = useState("");
  const [mealProtein, setMealProtein] = useState("");

  useEffect(() => {
    setShowLogForm(initialOpenLogForm);
  }, [initialOpenLogForm]);

  useEffect(() => {
    try {
      const savedWorkout = localStorage.getItem(workoutStorageKey);
      if (savedWorkout) setExercises(JSON.parse(savedWorkout));

      const savedGoals = localStorage.getItem(goalsStorageKey);
      if (savedGoals) {
        setGoals(JSON.parse(savedGoals));
      } else {
        setGoals(defaultGoals);
      }

      const savedCardio = localStorage.getItem(cardioStorageKey);
      if (savedCardio) {
        const parsed = JSON.parse(savedCardio);
        if (parsed.distances) setCardio(parsed.distances);
        if (parsed.tasks) setCondTasks(parsed.tasks);
      }

      const savedMeals = localStorage.getItem(mealsStorageKey);
      if (savedMeals) setMeals(JSON.parse(savedMeals));
    } catch {
      // Ignore storage errors
    }
  }, [
    workoutStorageKey,
    goalsStorageKey,
    cardioStorageKey,
    mealsStorageKey,
    defaultGoals,
  ]);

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

  const toggleDailyGoal = (id: string) => {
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

  const toggleCondTask = (id: string) => {
    setCondTasks((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
      try {
        localStorage.setItem(
          cardioStorageKey,
          JSON.stringify({ distances: cardio, tasks: next })
        );
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleAddCardioDistance = (e: React.FormEvent) => {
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
          JSON.stringify({ distances: next, tasks: condTasks })
        );
      } catch {
        // Ignore
      }
      return next;
    });
    setCardioKmInput("");
    setShowCardioInput(false);
  };

  const handleAddMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const name = mealName.trim();
    const kcal = Math.max(0, Math.round(Number(mealKcal) || 0));
    const protein = Math.max(0, Math.round(Number(mealProtein) || 0));
    if (!name || kcal <= 0) return;
    setMeals((prev) => {
      const next = [
        ...prev,
        { id: `meal-${Date.now()}`, meal: mealLabel, name, kcal, protein },
      ];
      try {
        localStorage.setItem(mealsStorageKey, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    setMealName("");
    setMealKcal("");
    setMealProtein("");
    setShowMealInput(false);
  };

  const handleRemoveMeal = (id: string) => {
    setMeals((prev) => {
      const next = prev.filter((m) => m.id !== id);
      try {
        localStorage.setItem(mealsStorageKey, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const hasTrend = summary.totalCheckIns >= 2;

  const filteredEntries = useMemo(() => {
    if (timeframe === "ALL") return entries;
    const days = timeframe === "1W" ? 7 : timeframe === "1M" ? 30 : 90;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const subset = entries.filter(
      (e) => new Date(e.recordedAt).getTime() >= cutoff
    );
    return subset;
  }, [entries, timeframe]);

  const chartEntries =
    filteredEntries.length >= 2 ? filteredEntries : entries;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const todayIsoDate = new Date().toISOString().slice(0, 10);
      const recordedAt =
        recordedDate === todayIsoDate
          ? new Date().toISOString()
          : new Date(`${recordedDate}T12:00:00Z`).toISOString();

      await onLogCheckIn({
        weightKg: Number(weightKg),
        recordedAt,
        waistCm: waistCm ? Number(waistCm) : null,
        neckCm: neckCm ? Number(neckCm) : null,
        hipCm: hipCm ? Number(hipCm) : null,
        caloriesLogged: caloriesLogged ? Number(caloriesLogged) : null,
        workoutDone,
        notes: notes.trim() || undefined,
      });
      setNotes("");
      setCaloriesLogged("");
      setShowLogForm(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save check-in."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadCsv = () => {
    const headers = [
      "Date",
      "Weight (kg)",
      "BMI",
      "Body Fat (%)",
      "BMR (kcal)",
      "TDEE (kcal)",
      "Target Calories (kcal)",
      "Calories Logged",
      "Workout Done",
      "Waist (cm)",
      "Neck (cm)",
      "Hip (cm)",
      "Notes",
    ];
    const sorted = [...entries].sort(
      (a, b) =>
        new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
    );
    const rows = sorted.map((e) => [
      e.recordedAt.slice(0, 10),
      e.weightKg,
      e.bmi,
      e.bodyFatPct,
      e.bmr,
      e.tdee,
      e.targetCalories,
      e.caloriesLogged ?? "",
      e.workoutDone ? "Yes" : "No",
      e.waistCm ?? "",
      e.neckCm ?? "",
      e.hipCm ?? "",
      `"${(e.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${profile.name
      .toLowerCase()
      .replace(/\s+/g, "_")}_progress.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const completedExercises = exercises.filter(
    (e) => e.status === "completed"
  ).length;
  const workoutProgressPct = Math.round(
    (completedExercises / exercises.length) * 100
  );

  const completedGoalsCount = goals.filter((g) => g.done).length;
  const dailyGoalsPct =
    goals.length > 0
      ? Math.round((completedGoalsCount / goals.length) * 100)
      : 0;

  const consistencyPct =
    summary.totalCheckIns > 0
      ? Math.min(
          100,
          Math.round((summary.workoutsCompleted / summary.totalCheckIns) * 100)
        )
      : 0;

  const totalMealsKcal = meals.reduce((acc, m) => acc + m.kcal, 0);
  const totalMealsProtein = meals.reduce((acc, m) => acc + m.protein, 0);
  const dietProgressPct = Math.min(
    100,
    Math.round((totalMealsKcal / Math.max(1, stats.targetCalories)) * 100)
  );

  return (
    <div className="space-y-4 max-w-7xl mx-auto w-full pb-4">
      {/* Summary Header Card matching Progress mockup */}
      <Card
        padding="md"
        className="border-emerald-300/70 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-50/90 via-white to-emerald-50/50 dark:from-emerald-950/45 dark:via-zinc-900 dark:to-emerald-950/25"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>Your Journey so far, {profile.name}</span>
              <Sparkles className="w-5 h-5 text-amber-500 flex-shrink-0" />
            </h2>
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
              You&apos;re taking intentional steps towards your{" "}
              {profile.targetWeightKg} kg goal ·{" "}
              {pluralize(summary.totalCheckIns, "check-in")} recorded.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowLogForm(!showLogForm)}
            >
              <Plus className="w-3.5 h-3.5" />{" "}
              {showLogForm ? "Close form" : "Log check-in"}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleDownloadCsv}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> Print
            </Button>
            <Button variant="ghost" size="sm" onClick={onAskAIProgress}>
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />{" "}
              Coach review
            </Button>
          </div>
        </div>
      </Card>

      {/* Log Check-In Form */}
      {showLogForm && (
        <Card padding="md" className="border-emerald-500/40 print:hidden">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Log check-in
            </h3>

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/40 text-xs text-red-700 dark:text-red-200"
              >
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input
                id="checkin-weight"
                label="Weight (kg)"
                type="number"
                step="0.1"
                required
                min={25}
                max={350}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="tabular-nums"
              />

              <Input
                id="checkin-date"
                label="Date"
                type="date"
                required
                max={new Date().toISOString().slice(0, 10)}
                value={recordedDate}
                onChange={(e) => setRecordedDate(e.target.value)}
                className="[color-scheme:light] dark:[color-scheme:dark]"
              />

              <Input
                id="checkin-calories"
                label="Calories (optional)"
                type="number"
                min={300}
                max={12000}
                placeholder={`${stats.targetCalories}`}
                value={caloriesLogged}
                onChange={(e) => setCaloriesLogged(e.target.value)}
                className="tabular-nums"
              />

              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs text-zinc-800 dark:text-zinc-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={workoutDone}
                    onChange={(e) => setWorkoutDone(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  />
                  Workout completed
                </label>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              <Input
                id="checkin-waist"
                label="Waist (cm, opt.)"
                type="number"
                step="0.1"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                placeholder="82"
                className="tabular-nums"
              />
              <Input
                id="checkin-neck"
                label="Neck (cm, opt.)"
                type="number"
                step="0.1"
                value={neckCm}
                onChange={(e) => setNeckCm(e.target.value)}
                placeholder="38"
                className="tabular-nums"
              />
              <Input
                id="checkin-hip"
                label="Hip (cm, opt.)"
                type="number"
                step="0.1"
                value={hipCm}
                onChange={(e) => setHipCm(e.target.value)}
                placeholder="95"
                className="tabular-nums"
              />
            </div>

            <Input
              id="checkin-notes"
              label="Notes"
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Sleep, energy, training notes..."
            />

            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowLogForm(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                disabled={submitting}
              >
                <Check className="w-3.5 h-3.5" />
                {submitting ? "Saving..." : "Save check-in"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <Card padding="sm" className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Weight Progress
            </span>
            {hasTrend && (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium inline-flex items-center gap-0.5">
                {summary.weightDeltaKg > 0 ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                {summary.weightDeltaKg >= 0 ? "+" : ""}
                {summary.weightDeltaKg} kg
              </span>
            )}
          </div>
          <div className="text-lg font-bold text-zinc-900 dark:text-white">
            {summary.currentWeightKg} kg → Goal {summary.targetWeightKg} kg
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {hasTrend
              ? `Start ${summary.startWeightKg} kg`
              : "Log one more check-in to see your trend"}
          </p>
        </Card>

        <Card padding="sm" className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Goal Progress
          </div>
          <div className="flex items-center gap-3">
            <CircularGoalRing
              pct={hasTrend ? summary.goalCompletionPct : 0}
            />
            <div>
              <div className="text-base font-bold text-zinc-900 dark:text-white">
                {hasTrend ? `${summary.goalCompletionPct}% of target` : "—"}
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                {hasTrend
                  ? `${Math.abs(summary.remainingToGoalKg)} kg remaining`
                  : "Log one more check-in to see your trend"}
              </p>
            </div>
          </div>
        </Card>

        <Card padding="sm" className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <HeartPulse className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Body Fat &amp; Composition
            </span>
            {hasTrend && (
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {summary.bodyFatDelta >= 0 ? "+" : ""}
                {summary.bodyFatDelta}%
              </span>
            )}
          </div>
          <div className="text-lg font-bold text-zinc-900 dark:text-white">
            {stats.bodyFatPct}% Body Fat
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {hasTrend
              ? `Lean ${stats.leanBodyMassKg} kg · BMI ${stats.bmi}`
              : "Log one more check-in to see your trend"}
          </p>
        </Card>

        <Card padding="sm" className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Weekly Consistency
          </div>
          <div className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
            <span>
              {consistencyPct}% · {streakDays}-day streak
            </span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {summary.workoutsCompleted} /{" "}
            {pluralize(summary.totalCheckIns, "entry", "entries")} with workouts
          </p>
        </Card>
      </div>

      {/* Middle 3-Column Bento Row: Workout Plan, Daily Goals Checklist, Cardio & Conditioning */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Card 1: Today's Workout Plan */}
        <Card
          padding="md"
          className="border-emerald-300/60 dark:border-emerald-900/50 flex flex-col justify-between space-y-4"
        >
          <div className="space-y-3">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                <Dumbbell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Today&apos;s Workout Plan
                </h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  Target: 45-60 min · {exercises.length} Exercises
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {exercises.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => cycleExercise(ex.id)}
                  className="w-full flex items-center justify-between gap-2 text-left text-xs p-2 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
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
          </div>

          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
            <div className="flex-1 space-y-1 tabular-nums">
              <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  style={{ width: `${workoutProgressPct}%` }}
                  className="h-full bg-emerald-500 transition-all"
                />
              </div>
              <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
                {workoutProgressPct}% Complete · Click exercise to update
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={advanceNextExercise}
              disabled={completedExercises === exercises.length}
            >
              {completedExercises === exercises.length
                ? "All Done"
                : "Start / Resume"}
            </Button>
          </div>
        </Card>

        {/* Card 2: Daily Goals Checklist */}
        <Card padding="md" className="flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm font-semibold text-zinc-900 dark:text-white">
              <span className="inline-flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Daily Goals Checklist
              </span>
            </div>

            <div className="space-y-1.5 tabular-nums">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-900 dark:text-white">
                  {completedGoalsCount} / {goals.length} Done
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  {dailyGoalsPct}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  style={{ width: `${dailyGoalsPct}%` }}
                  className="h-full bg-emerald-500 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {goals.map((goal) => (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => toggleDailyGoal(goal.id)}
                  className="w-full flex items-center justify-between gap-2 text-left text-xs py-1.5 px-2 rounded-lg hover:bg-zinc-50 dark:hover:bg-[#09090b] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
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
        </Card>

        {/* Card 3: Cardio & Conditioning Log */}
        <Card padding="md" className="flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-500" />
                  Cardio &amp; Conditioning
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Endurance &amp; daily movement
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowCardioInput(!showCardioInput)}
              >
                <Plus className="w-3.5 h-3.5" /> Add km
              </Button>
            </div>

            {showCardioInput && (
              <form
                onSubmit={handleAddCardioDistance}
                className="flex items-center gap-2"
              >
                <select
                  aria-label="Cardio modality"
                  value={cardioSport}
                  onChange={(e) =>
                    setCardioSport(e.target.value as keyof CardioDistances)
                  }
                  className="h-8 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 text-xs text-zinc-900 dark:text-zinc-100"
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
                  max={300}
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

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                Cardio &amp; Distances (km)
              </div>
              <div className="flex flex-wrap gap-1.5 tabular-nums text-[11px]">
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200">
                  <Footprints className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  Run: {cardio.running} km
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200">
                  <Waves className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                  Swim: {cardio.swimming} km
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200">
                  <Bike className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                  Cycle: {cardio.cycling} km
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                Conditioning Habits
              </div>
              {condTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleCondTask(task.id)}
                  className="w-full flex items-center gap-2 text-left text-xs py-1 rounded-lg hover:bg-zinc-50 dark:hover:bg-[#09090b] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border flex-shrink-0 ${
                      task.done
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "border-zinc-300 dark:border-zinc-700 text-transparent"
                    }`}
                  >
                    <Check className="w-3 h-3" />
                  </span>
                  <span className="text-zinc-800 dark:text-zinc-200">
                    {task.text}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5 tabular-nums">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>
              Check-in Streak: <strong className="text-zinc-900 dark:text-white">{streakDays} {streakDays === 1 ? "Day" : "Days"}</strong>
            </span>
          </div>
        </Card>
      </div>

      {/* Bottom 3-Column Bento Row: Trend Chart, Check-in History, Diet Today */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Trend Chart (4 / 12) */}
        <Card padding="md" className="lg:col-span-4 space-y-3">
          <div className="space-y-2">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Trend &amp; Recorded Changes
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                {hasTrend
                  ? "Recorded changes over time"
                  : "Log one more check-in to see your trend"}
              </p>
            </div>
            <div className="print:hidden overflow-x-auto">
              <Tabs
                options={CHART_TABS}
                value={chartMetric}
                onChange={setChartMetric}
                ariaLabel="Trend metric"
              />
            </div>
          </div>

          <TrendChart
            entries={chartEntries}
            metric={chartMetric}
            targetWeightKg={profile.targetWeightKg}
          />
        </Card>

        {/* Check-in History Table (4 / 12) */}
        <Card padding="md" className="lg:col-span-4 space-y-3 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Check-in History ({pluralize(filteredEntries.length, "entry", "entries")})
            </h3>
            <div className="print:hidden">
              <Tabs
                options={TIMEFRAME_TABS}
                value={timeframe}
                onChange={setTimeframe}
                ariaLabel="Chart timeframe"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs tabular-nums">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 font-medium">
                  <th className="py-2 pr-2">Date</th>
                  <th className="py-2 pr-2">Weight</th>
                  <th className="py-2 pr-2">BMI</th>
                  <th className="py-2 pr-2">Status</th>
                  <th className="py-2 text-right print:hidden"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {filteredEntries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-zinc-50 dark:hover:bg-[#09090b]/60"
                  >
                    <td className="py-2.5 pr-2 text-zinc-800 dark:text-zinc-200 whitespace-nowrap font-medium">
                      {formatShortDate(entry.recordedAt)}
                    </td>
                    <td className="py-2.5 pr-2 text-zinc-900 dark:text-white font-semibold whitespace-nowrap">
                      {entry.weightKg} kg
                    </td>
                    <td className="py-2.5 pr-2 text-zinc-700 dark:text-zinc-300">
                      {entry.bmi}
                    </td>
                    <td className="py-2.5 pr-2">
                      {entry.workoutDone ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 text-[11px] font-medium">
                          Trained
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 text-[11px]">
                          Baseline
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-right print:hidden">
                      {entries.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          title="Delete entry"
                          aria-label={`Delete check-in from ${formatShortDate(
                            entry.recordedAt
                          )}`}
                          className="p-1 text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-300 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/60 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredEntries.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 text-center text-xs text-zinc-600 dark:text-zinc-400"
                    >
                      No check-ins in this timeframe.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Diet · What You Ate Today (4 / 12) */}
        <Card padding="md" className="lg:col-span-4 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                <Utensils className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Diet · What You Ate Today
              </h3>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowMealInput(!showMealInput)}
              >
                <Plus className="w-3.5 h-3.5" /> Add food
              </Button>
            </div>

            <div className="space-y-1.5 tabular-nums">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-900 dark:text-white">
                  {totalMealsKcal} / {stats.targetCalories} kcal
                </span>
                <span className="text-zinc-600 dark:text-zinc-400">
                  {totalMealsProtein}g / {stats.macros.proteinGrams}g Protein
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  style={{ width: `${dietProgressPct}%` }}
                  className="h-full bg-emerald-500 transition-all"
                />
              </div>
            </div>

            {showMealInput && (
              <form
                onSubmit={handleAddMeal}
                className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-2"
              >
                <div className="grid grid-cols-3 gap-1.5">
                  <select
                    aria-label="Meal type"
                    value={mealLabel}
                    onChange={(e) => setMealLabel(e.target.value)}
                    className="h-8 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 text-xs text-zinc-900 dark:text-zinc-100"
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
                    value={mealKcal}
                    onChange={(e) => setMealKcal(e.target.value)}
                    className="h-8 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 text-xs tabular-nums"
                  />
                  <input
                    aria-label="Protein grams"
                    type="number"
                    min={0}
                    placeholder="Protein g"
                    value={mealProtein}
                    onChange={(e) => setMealProtein(e.target.value)}
                    className="h-8 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 text-xs tabular-nums"
                  />
                </div>
                <div className="flex gap-1.5">
                  <input
                    aria-label="Food description"
                    type="text"
                    placeholder="e.g., Grilled chicken & rice"
                    value={mealName}
                    onChange={(e) => setMealName(e.target.value)}
                    className="flex-1 h-8 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2.5 text-xs"
                  />
                  <Button type="submit" variant="secondary" size="sm">
                    Add
                  </Button>
                </div>
              </form>
            )}

            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 text-xs tabular-nums">
              {meals.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-semibold text-zinc-900 dark:text-white">
                      {m.meal}:
                    </span>{" "}
                    <span className="text-zinc-700 dark:text-zinc-300">
                      {m.name}
                    </span>{" "}
                    <span className="text-zinc-500 dark:text-zinc-400">
                      — {m.kcal} kcal · {m.protein}g
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveMeal(m.id)}
                    aria-label={`Remove ${m.name}`}
                    className="text-zinc-500 hover:text-red-500 p-0.5 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {meals.length === 0 && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400 py-4 text-center border border-dashed border-zinc-300 dark:border-zinc-800 rounded-xl">
                  Log what you ate today with &ldquo;+ Add food&rdquo;.
                </p>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
            Total logged: {totalMealsKcal} kcal · {totalMealsProtein}g protein
          </div>
        </Card>
      </div>
    </div>
  );
}

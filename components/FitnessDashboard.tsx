"use client";

import { useEffect, useState } from "react";
import { BiometricStats, UserProfile } from "../types/fitness";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import {
  Activity,
  Bot,
  Calendar,
  Check,
  Droplet,
  Edit3,
  Flame,
  HeartPulse,
  MessageSquare,
  Moon,
  Mountain,
  Plus,
  Sparkles,
  Utensils,
  Zap,
} from "lucide-react";

interface FitnessDashboardProps {
  profile: UserProfile;
  stats: BiometricStats;
  onEditProfile: () => void;
  onQuickWeightUpdate: (newWeightKg: number, note?: string) => Promise<void>;
  onAskAI: (prompt: string) => void;
  onOpenReport: (openForm?: boolean) => void;
}

type HabitKey = "workout" | "nutrition" | "hydration" | "sleep";

interface DailyHabitsState {
  workout: boolean;
  nutrition: boolean;
  hydration: boolean;
  sleep: boolean;
}

const GOAL_LABELS: Record<UserProfile["fitnessGoal"], string> = {
  fat_loss: "Fat loss",
  muscle_gain: "Muscle gain",
  maintenance: "Maintenance",
  endurance: "Endurance",
};

const MOOD_PRESETS = [
  "😊 Feeling energized",
  "💪 Strong session",
  "🔥 Locked in",
  "😴 Need recovery",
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
        <span className="text-base font-semibold text-zinc-900 dark:text-white">
          {totalCalories}
        </span>
        <span className="text-[11px] text-zinc-600 dark:text-zinc-400">
          kcal
        </span>
      </div>
    </div>
  );
}

export default function FitnessDashboard({
  profile,
  stats,
  onEditProfile,
  onQuickWeightUpdate,
  onAskAI,
  onOpenReport,
}: FitnessDashboardProps) {
  const [quickWeight, setQuickWeight] = useState(profile.weightKg.toString());
  const [selectedMood, setSelectedMood] = useState(MOOD_PRESETS[0]);
  const [savingWeight, setSavingWeight] = useState(false);
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);
  const [weightError, setWeightError] = useState<string | null>(null);

  const dateStr = new Date().toISOString().slice(0, 10);
  const todayWaterKey = `gymbot_water_${profile.userId}_${dateStr}`;
  const todayHabitsKey = `gymbot_habits_${profile.userId}_${dateStr}`;

  const [glassesLogged, setGlassesLogged] = useState(0);
  const [habits, setHabits] = useState<DailyHabitsState>({
    workout: false,
    nutrition: false,
    hydration: false,
    sleep: false,
  });

  useEffect(() => {
    setQuickWeight(profile.weightKg.toString());
  }, [profile.weightKg]);

  useEffect(() => {
    try {
      const savedWater = localStorage.getItem(todayWaterKey);
      setGlassesLogged(savedWater ? Math.max(0, Number(savedWater) || 0) : 0);
      const savedHabits = localStorage.getItem(todayHabitsKey);
      if (savedHabits) {
        const parsed = JSON.parse(savedHabits) as Partial<DailyHabitsState>;
        setHabits({
          workout: Boolean(parsed.workout),
          nutrition: Boolean(parsed.nutrition),
          hydration: Boolean(parsed.hydration),
          sleep: Boolean(parsed.sleep),
        });
      } else {
        setHabits({
          workout: false,
          nutrition: false,
          hydration: false,
          sleep: false,
        });
      }
    } catch {
      setGlassesLogged(0);
    }
  }, [todayWaterKey, todayHabitsKey]);

  const handleAddGlass = (delta: number) => {
    const next = Math.max(0, Math.min(30, glassesLogged + delta));
    setGlassesLogged(next);
    try {
      localStorage.setItem(todayWaterKey, String(next));
    } catch {
      // Ignore storage error
    }
  };

  const toggleHabit = (key: HabitKey) => {
    setHabits((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(todayHabitsKey, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const handleQuickWeightSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWeightError(null);
    const val = parseFloat(quickWeight);
    if (isNaN(val) || val < 25 || val > 350) {
      setWeightError("Enter a weight between 25 and 350 kg.");
      return;
    }
    if (savingWeight) return;
    setSavingWeight(true);
    try {
      await onQuickWeightUpdate(val, selectedMood);
      setShowSavedFeedback(true);
      setTimeout(() => setShowSavedFeedback(false), 2200);
    } catch (err) {
      setWeightError(
        err instanceof Error ? err.message : "Unable to save weight."
      );
    } finally {
      setSavingWeight(false);
    }
  };

  const getBmiBadgeClass = (category: BiometricStats["bmiCategory"]) => {
    switch (category) {
      case "Underweight":
        return "text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40";
      case "Normal weight":
        return "text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/40";
      case "Overweight":
        return "text-orange-700 dark:text-orange-300 bg-orange-100 dark:bg-orange-500/15 border-orange-300 dark:border-orange-500/40";
      case "Obesity":
        return "text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-500/15 border-red-300 dark:border-red-500/40";
    }
  };

  const proteinPct = Math.round(
    (stats.macros.proteinKcal / stats.targetCalories) * 100
  );
  const carbsPct = Math.round(
    (stats.macros.carbsKcal / stats.targetCalories) * 100
  );
  const fatsPct = Math.max(0, 100 - proteinPct - carbsPct);

  const bodyFatSourceLabel =
    stats.bodyFatMethod === "navy" ? "U.S. Navy" : "Estimated from BMI";

  const remainingKg =
    Math.round(Math.abs(profile.targetWeightKg - profile.weightKg) * 10) / 10;
  const energyDelta = stats.targetCalories - stats.tdee;
  const targetGlasses = Math.max(1, Math.round(stats.waterLiters * 4));
  const waterLoggedLiters = Math.round(glassesLogged * 0.25 * 10) / 10;
  const hydrationStatusText =
    waterLoggedLiters >= stats.waterLiters
      ? "Daily hydration goal met!"
      : glassesLogged >= Math.max(1, targetGlasses - 2)
      ? "Almost at today's goal!"
      : `${stats.waterLiters} L daily target`;

  const coachQuote =
    remainingKg > 0
      ? `"You're doing great, ${profile.name}! Hit ${stats.macros.proteinGrams}g protein and stay consistent toward ${profile.targetWeightKg} kg. Let's make today count."`
      : `"Strong discipline, ${profile.name}! You're maintaining ${profile.targetWeightKg} kg right on target. Stay hydrated and fuel your sessions."`;

  const habitRows: { key: HabitKey; label: string; icon: typeof Activity }[] = [
    { key: "workout", label: "Workout", icon: Activity },
    { key: "hydration", label: "Hydration", icon: Droplet },
    { key: "nutrition", label: "Nutrition", icon: Utensils },
    { key: "sleep", label: "Sleep", icon: Moon },
  ];

  return (
    <div className="space-y-4 max-w-7xl mx-auto w-full pb-4">
      {/* Hero Motivation Banner */}
      <Card
        padding="md"
        className="border-emerald-300/70 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-50/90 via-white to-emerald-50/50 dark:from-emerald-950/45 dark:via-zinc-900 dark:to-emerald-950/25"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>Keep moving forward, {profile.name}</span>
              <Sparkles className="w-5 h-5 text-amber-500 flex-shrink-0" />
            </h2>
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 tabular-nums">
              {remainingKg > 0
                ? `You're just ${remainingKg} kg from your ${profile.targetWeightKg} kg goal — consistency is your superpower.`
                : `You're maintaining your ${profile.targetWeightKg} kg target — consistency is your superpower.`}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 tabular-nums pt-0.5">
              <span>
                Today&apos;s target:{" "}
                <strong className="text-zinc-900 dark:text-white">
                  {stats.targetCalories} kcal
                </strong>{" "}
                ·{" "}
                <strong className="text-zinc-900 dark:text-white">
                  {stats.macros.proteinGrams}g protein
                </strong>
              </span>
              <span className="text-zinc-400">·</span>
              <button
                type="button"
                onClick={onEditProfile}
                className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
              >
                <Edit3 className="w-3 h-3" /> Edit profile
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-emerald-200 dark:border-emerald-900/60 pt-3 lg:pt-0 lg:pl-5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-200">
              <Bot className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Gymbot AI:
            </div>
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {coachQuote}
            </p>
          </div>

          <div className="lg:col-span-3 flex flex-wrap lg:justify-end items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => onOpenReport(true)}
            >
              Log Check-in
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                onAskAI(
                  `Give me a quick action plan for today based on ${stats.targetCalories} kcal and ${stats.macros.proteinGrams}g protein.`
                )
              }
            >
              <MessageSquare className="w-3.5 h-3.5" /> Chat with Coach
            </Button>
          </div>
        </div>
      </Card>

      {/* Main 2-Column Bento Grid matching Overview mockup */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column (5 / 12) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Quick Weight Check-in */}
          <Card padding="md" className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
              <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Quick Weight Check-in</span>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              How&apos;s your weight today?
            </p>

            <form onSubmit={handleQuickWeightSubmit} className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Input
                    id="quick-weight-input"
                    aria-label="Today's weight in kg"
                    type="number"
                    step="0.1"
                    min={25}
                    max={350}
                    value={quickWeight}
                    onChange={(e) => setQuickWeight(e.target.value)}
                    className="pr-9 tabular-nums"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500 dark:text-zinc-400 pointer-events-none">
                    kg
                  </span>
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={savingWeight}
                >
                  {showSavedFeedback ? (
                    <>
                      <Check className="w-4 h-4" /> Saved
                    </>
                  ) : savingWeight ? (
                    "Saving..."
                  ) : (
                    "Save"
                  )}
                </Button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {MOOD_PRESETS.map((mood) => {
                  const active = selectedMood === mood;
                  return (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => setSelectedMood(mood)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        active
                          ? "bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200"
                          : "bg-zinc-50 dark:bg-[#09090b] border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                      }`}
                    >
                      {mood}
                    </button>
                  );
                })}
              </div>

              {weightError && (
                <p
                  role="alert"
                  className="text-xs text-red-600 dark:text-red-300"
                >
                  {weightError}
                </p>
              )}
            </form>
          </Card>

          {/* Body Composition & Health */}
          <Card padding="md" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
                <HeartPulse className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Body Composition &amp; Health</span>
              </div>
              <span className="text-[11px] text-zinc-600 dark:text-zinc-400">
                {bodyFatSourceLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-2">
                <div>
                  <div className="text-2xl font-bold text-zinc-900 dark:text-white">
                    {stats.bodyFatPct}%
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    Body Fat
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    style={{
                      width: `${Math.min(100, Math.max(8, stats.bodyFatPct * 2))}%`,
                    }}
                    className="h-full bg-emerald-500 rounded-full"
                  />
                </div>
                <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
                  Lean: {stats.leanBodyMassKg} kg · Fat: {stats.fatMassKg} kg
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-2">
                <div>
                  <div className="text-2xl font-bold text-zinc-900 dark:text-white">
                    {stats.bmi}
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    BMI
                  </div>
                </div>
                <div>
                  <span
                    className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded-full border ${getBmiBadgeClass(
                      stats.bmiCategory
                    )}`}
                  >
                    {stats.bmiCategory} (18.5–24.9)
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Today's Motivation */}
          <Card padding="md">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <span>Today&apos;s Motivation</span>
                </div>
                <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed tabular-nums">
                  {remainingKg > 0
                    ? `Your goal is within reach, ${profile.name}. Just ${remainingKg} kg to ${profile.targetWeightKg} kg.`
                    : `You're right on target at ${profile.targetWeightKg} kg, ${profile.name}.`}
                  <br />
                  You&apos;ve got this!
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0">
                <Mountain className="w-6 h-6" />
              </div>
            </div>
          </Card>

          {/* Daily Activity & Habits Summary */}
          <Card padding="md" className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
              <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Daily Activity &amp; Habits Summary</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {habitRows.map(({ key, label, icon: Icon }) => {
                const done = habits[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleHabit(key)}
                    aria-pressed={done}
                    className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      done
                        ? "bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800/70 text-zinc-900 dark:text-white"
                        : "bg-zinc-50 dark:bg-[#09090b] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 font-medium">
                      <Icon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      {label}
                    </span>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                        done
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : "border-zinc-300 dark:border-zinc-700 text-transparent"
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right Column (7 / 12) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Daily Macronutrients */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
              <Utensils className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Daily Macronutrients</span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <MacroDonut
                proteinPct={proteinPct}
                carbsPct={carbsPct}
                fatsPct={fatsPct}
                totalCalories={stats.targetCalories}
              />

              <div className="flex-1 w-full space-y-3.5 tabular-nums">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      Protein: {stats.macros.proteinGrams} g
                    </span>
                    <span className="text-zinc-700 dark:text-zinc-300 font-medium">
                      {proteinPct}%
                    </span>
                  </div>
                  <div className="h-2 bg-zinc-100 dark:bg-[#09090b] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800">
                    <div
                      style={{ width: `${proteinPct}%` }}
                      className="h-full bg-rose-500 rounded-full"
                    />
                  </div>
                  <div className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
                    {stats.macros.proteinKcal} kcal
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      Carbs: {stats.macros.carbsGrams} g
                    </span>
                    <span className="text-zinc-700 dark:text-zinc-300 font-medium">
                      {carbsPct}%
                    </span>
                  </div>
                  <div className="h-2 bg-zinc-100 dark:bg-[#09090b] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800">
                    <div
                      style={{ width: `${carbsPct}%` }}
                      className="h-full bg-amber-500 rounded-full"
                    />
                  </div>
                  <div className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
                    {stats.macros.carbsKcal} kcal
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                      Fats: {stats.macros.fatsGrams} g
                    </span>
                    <span className="text-zinc-700 dark:text-zinc-300 font-medium">
                      {fatsPct}%
                    </span>
                  </div>
                  <div className="h-2 bg-zinc-100 dark:bg-[#09090b] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800">
                    <div
                      style={{ width: `${fatsPct}%` }}
                      className="h-full bg-cyan-500 rounded-full"
                    />
                  </div>
                  <div className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
                    {stats.macros.fatsKcal} kcal
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400">
              Calculated for {profile.weightKg} kg bodyweight ·{" "}
              {GOAL_LABELS[profile.fitnessGoal]} goal
            </div>
          </Card>

          {/* Hydration Tracker with Layered SVG Wave */}
          <Card padding="md" className="relative overflow-hidden space-y-5">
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
                className="text-sky-500/50 dark:text-cyan-400/60"
                d="M0,45 C120,85 240,12 360,48 C460,78 540,28 600,40"
              />
              <path
                fill="currentColor"
                className="text-cyan-500/10 dark:text-cyan-400/15"
                d="M0,65 C150,25 300,90 450,55 C530,38 570,58 600,52 L600,120 L0,120 Z"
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
                  variant="secondary"
                  size="sm"
                  onClick={() => handleAddGlass(1)}
                >
                  <Plus className="w-3.5 h-3.5" /> Add glass
                </Button>
              </div>
            </div>

            <div className="relative z-10 flex items-end justify-between gap-4 pt-2 tabular-nums">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 flex-shrink-0">
                  <Droplet className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-zinc-900 dark:text-white">
                    {waterLoggedLiters} L{" "}
                    <span className="text-sm font-normal text-zinc-600 dark:text-zinc-400">
                      / {stats.waterLiters} L
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                    {glassesLogged} / {targetGlasses} glasses ·{" "}
                    {hydrationStatusText}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleAddGlass(1)}
                title="Add 250 ml glass"
                aria-label="Quick add one glass of water"
                className="flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:scale-105 transition cursor-pointer rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <Droplet className="w-4 h-4 fill-current" />
                <Droplet className="w-3 h-3 fill-current opacity-80" />
              </button>
            </div>
          </Card>

          {/* Daily Energy Balance */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
              <Zap className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Daily Energy Balance</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 tabular-nums">
              <div className="grid grid-cols-2 gap-6 flex-1">
                <div>
                  <div className="text-2xl font-bold text-zinc-900 dark:text-white">
                    {stats.targetCalories}{" "}
                    <span className="text-xs font-normal text-zinc-600 dark:text-zinc-400">
                      kcal / day
                    </span>
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                    Daily Target
                  </div>
                </div>

                <div>
                  <div className="text-2xl font-bold text-zinc-900 dark:text-white">
                    {stats.tdee}{" "}
                    <span className="text-xs font-normal text-zinc-600 dark:text-zinc-400">
                      kcal
                    </span>
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                    Maintenance TDEE (BMR {stats.bmr})
                  </div>
                </div>
              </div>

              <div
                className={`px-4 py-2.5 rounded-xl border text-center flex-shrink-0 ${
                  energyDelta < 0
                    ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/60 text-amber-800 dark:text-amber-300"
                    : energyDelta > 0
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300"
                    : "bg-zinc-50 dark:bg-[#09090b] border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"
                }`}
              >
                <div className="text-base font-bold flex items-center justify-center gap-1">
                  <Flame className="w-4 h-4" />
                  {energyDelta > 0 ? `+${energyDelta}` : energyDelta} kcal
                </div>
                <div className="text-[11px] opacity-90">
                  {energyDelta < 0
                    ? "daily deficit"
                    : energyDelta > 0
                    ? "daily surplus"
                    : "maintenance"}
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

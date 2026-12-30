"use client";

import { useEffect, useState } from "react";
import { UserProfile, BiometricStats } from "../types/fitness";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { StatTile } from "./ui/StatTile";
import {
  Activity,
  ArrowUpRight,
  Check,
  Droplet,
  Edit3,
  Flame,
  MessageSquare,
  Percent,
  Plus,
  Scale,
  Zap,
} from "lucide-react";

interface FitnessDashboardProps {
  profile: UserProfile;
  stats: BiometricStats;
  onEditProfile: () => void;
  onQuickWeightUpdate: (newWeightKg: number) => Promise<void>;
  onAskAI: (prompt: string) => void;
  onOpenReport: () => void;
}

const GOAL_LABELS: Record<UserProfile["fitnessGoal"], string> = {
  fat_loss: "Fat loss",
  muscle_gain: "Muscle gain",
  maintenance: "Maintenance",
  endurance: "Endurance",
};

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
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const pLen = (proteinPct / 100) * circumference;
  const cLen = (carbsPct / 100) * circumference;
  const fLen = Math.max(0, circumference - pLen - cLen);

  return (
    <div className="relative w-32 h-32 flex-shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 112 112" className="w-32 h-32 -rotate-90">
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="12"
          className="text-zinc-200 dark:text-zinc-800"
        />
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="#f43f5e"
          strokeWidth="12"
          strokeDasharray={`${pLen} ${circumference}`}
          strokeDashoffset={0}
        />
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="12"
          strokeDasharray={`${cLen} ${circumference}`}
          strokeDashoffset={-pLen}
        />
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="#10b981"
          strokeWidth="12"
          strokeDasharray={`${fLen} ${circumference}`}
          strokeDashoffset={-(pLen + cLen)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center tabular-nums">
        <span className="text-sm font-semibold text-zinc-900 dark:text-white">
          {totalCalories}
        </span>
        <span className="text-[10px] text-zinc-600 dark:text-zinc-400">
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
  const [savingWeight, setSavingWeight] = useState(false);
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);
  const [weightError, setWeightError] = useState<string | null>(null);

  // Daily hydration glass counter (client convenience state per user & date)
  const todayKey = `gymbot_water_${profile.userId}_${new Date()
    .toISOString()
    .slice(0, 10)}`;
  const [glassesLogged, setGlassesLogged] = useState(0);

  useEffect(() => {
    setQuickWeight(profile.weightKg.toString());
  }, [profile.weightKg]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(todayKey);
      setGlassesLogged(saved ? Math.max(0, Number(saved) || 0) : 0);
    } catch {
      setGlassesLogged(0);
    }
  }, [todayKey]);

  const handleAddGlass = (delta: number) => {
    const next = Math.max(0, Math.min(30, glassesLogged + delta));
    setGlassesLogged(next);
    try {
      localStorage.setItem(todayKey, String(next));
    } catch {
      // Ignore storage error
    }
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
      await onQuickWeightUpdate(val);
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
        return "text-amber-700 dark:text-amber-200 bg-amber-100 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40";
      case "Normal weight":
        return "text-emerald-700 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/40";
      case "Overweight":
        return "text-orange-700 dark:text-orange-200 bg-orange-100 dark:bg-orange-500/15 border-orange-300 dark:border-orange-500/40";
      case "Obesity":
        return "text-red-700 dark:text-red-200 bg-red-100 dark:bg-red-500/15 border-red-300 dark:border-red-500/40";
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

  const remainingKg = Math.round(Math.abs(profile.targetWeightKg - profile.weightKg) * 10) / 10;
  const energyDelta = stats.targetCalories - stats.tdee;
  const targetGlasses = Math.max(1, Math.round(stats.waterLiters * 4));
  const waterLoggedLiters = Math.round(glassesLogged * 0.25 * 10) / 10;

  return (
    <div className="space-y-6 max-w-5xl mx-auto w-full pb-4">
      {/* Hero Motivation Banner */}
      <Card
        padding="md"
        className="border-emerald-300/70 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/20"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-medium">
                {GOAL_LABELS[profile.fitnessGoal]}
              </span>
              <span className="text-zinc-700 dark:text-zinc-300">
                {profile.gender === "male" ? "Male" : "Female"} · {profile.age}{" "}
                yrs · {profile.heightCm} cm
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-white tracking-tight">
              Keep moving forward, {profile.name}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 tabular-nums">
              {remainingKg > 0
                ? `${remainingKg} kg from your ${profile.targetWeightKg} kg goal`
                : `Maintaining your ${profile.targetWeightKg} kg target`}{" "}
              · Today&apos;s target:{" "}
              <span className="font-semibold text-zinc-900 dark:text-white">
                {stats.targetCalories} kcal
              </span>{" "}
              ·{" "}
              <span className="font-semibold text-zinc-900 dark:text-white">
                {stats.macros.proteinGrams} g protein
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" size="sm" onClick={onOpenReport}>
              Progress report <ArrowUpRight className="w-3.5 h-3.5" />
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
            <Button variant="ghost" size="sm" onClick={onEditProfile}>
              <Edit3 className="w-3.5 h-3.5" /> Edit
            </Button>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-emerald-200 dark:border-emerald-900/50 grid grid-cols-3 gap-4 text-xs tabular-nums">
          <div>
            <span className="text-zinc-600 dark:text-zinc-400 block">
              Current weight
            </span>
            <span className="text-sm font-semibold text-zinc-900 dark:text-white mt-1 block">
              {profile.weightKg} kg
            </span>
          </div>
          <div>
            <span className="text-zinc-600 dark:text-zinc-400 block">
              Target weight
            </span>
            <span className="text-sm font-semibold text-zinc-900 dark:text-white mt-1 block">
              {profile.targetWeightKg} kg
            </span>
          </div>
          <div>
            <span className="text-zinc-600 dark:text-zinc-400 block">
              Healthy weight range
            </span>
            <span className="text-sm font-semibold text-zinc-900 dark:text-white mt-1 block">
              {stats.idealWeightRange.min} – {stats.idealWeightRange.max} kg
            </span>
          </div>
        </div>
      </Card>

      {/* Dedicated Quick Weight Check-In Card near the top */}
      <Card padding="sm">
        <form
          onSubmit={handleQuickWeightSubmit}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Quick weight check-in
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                Saves a timestamped check-in to your Progress report and recalculates your targets.
              </p>
            </div>
          </div>

          <div className="flex items-end gap-2 w-full sm:w-auto">
            <div className="flex-1 sm:w-36">
              <Input
                id="quick-weight-input"
                label="Weight (kg)"
                type="number"
                step="0.1"
                min={25}
                max={350}
                value={quickWeight}
                onChange={(e) => setQuickWeight(e.target.value)}
                className="tabular-nums"
              />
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
                "Save weight"
              )}
            </Button>
          </div>
        </form>
        {weightError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-300 mt-2">
            {weightError}
          </p>
        )}
      </Card>

      {/* 4 Core KPI StatTiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Daily target"
          value={stats.targetCalories}
          unit="kcal/day"
          icon={<Flame className="w-4 h-4" />}
          badge={
            energyDelta !== 0 ? (
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                  energyDelta < 0
                    ? "text-amber-700 dark:text-amber-200 bg-amber-100 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/30"
                    : "text-emerald-700 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/30"
                }`}
              >
                {energyDelta > 0 ? `+${energyDelta}` : energyDelta} kcal
              </span>
            ) : undefined
          }
          subtext={`Maintenance: ${stats.tdee} kcal`}
        />

        <StatTile
          label="Maintenance (TDEE)"
          value={stats.tdee}
          unit="kcal/day"
          icon={<Zap className="w-4 h-4" />}
          subtext={`Resting BMR: ${stats.bmr} kcal`}
        />

        <StatTile
          label="BMI"
          value={stats.bmi}
          icon={<Activity className="w-4 h-4" />}
          badge={
            <span
              className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${getBmiBadgeClass(
                stats.bmiCategory
              )}`}
            >
              {stats.bmiCategory}
            </span>
          }
          subtext="Standard range: 18.5 – 24.9"
        />

        <StatTile
          label="Body fat"
          value={`${stats.bodyFatPct}%`}
          icon={<Percent className="w-4 h-4" />}
          badge={
            <span className="text-xs text-zinc-600 dark:text-zinc-300">
              {bodyFatSourceLabel}
            </span>
          }
          subtext={`Lean ${stats.leanBodyMassKg} kg · Fat ${stats.fatMassKg} kg`}
        />
      </div>

      {/* Macros Donut Card & Standalone Hydration Wave Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card padding="md" className="lg:col-span-2">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Daily macronutrients
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Calculated for {profile.weightKg} kg bodyweight (
              {GOAL_LABELS[profile.fitnessGoal].toLowerCase()})
            </p>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-center gap-6">
            <MacroDonut
              proteinPct={proteinPct}
              carbsPct={carbsPct}
              fatsPct={fatsPct}
              totalCalories={stats.targetCalories}
            />

            <div className="flex-1 w-full space-y-3 tabular-nums">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    Protein: {stats.macros.proteinGrams} g
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-400">
                    {stats.macros.proteinKcal} kcal ({proteinPct}%)
                  </span>
                </div>
                <div className="h-2 bg-zinc-100 dark:bg-[#09090b] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800">
                  <div style={{ width: `${proteinPct}%` }} className="h-full bg-rose-500" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Carbs: {stats.macros.carbsGrams} g
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-400">
                    {stats.macros.carbsKcal} kcal ({carbsPct}%)
                  </span>
                </div>
                <div className="h-2 bg-zinc-100 dark:bg-[#09090b] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800">
                  <div style={{ width: `${carbsPct}%` }} className="h-full bg-amber-500" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Fats: {stats.macros.fatsGrams} g
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-400">
                    {stats.macros.fatsKcal} kcal ({fatsPct}%)
                  </span>
                </div>
                <div className="h-2 bg-zinc-100 dark:bg-[#09090b] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800">
                  <div style={{ width: `${fatsPct}%` }} className="h-full bg-emerald-500" />
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Standalone Hydration Card with Subtle SVG Wave */}
        <Card padding="md" className="relative overflow-hidden flex flex-col justify-between gap-4">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 90"
            preserveAspectRatio="none"
            className="absolute bottom-0 inset-x-0 w-full h-20 opacity-20 dark:opacity-25 pointer-events-none text-sky-500"
          >
            <path
              fill="currentColor"
              d="M0,36 C80,68 160,8 240,38 C320,68 360,24 400,32 L400,90 L0,90 Z"
            />
          </svg>

          <div className="relative z-10 flex items-center justify-between text-zinc-600 dark:text-zinc-400">
            <span className="text-xs font-medium">Daily hydration</span>
            <Droplet className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>

          <div className="relative z-10 tabular-nums">
            <div className="text-2xl font-semibold text-zinc-900 dark:text-white">
              {waterLoggedLiters} L{" "}
              <span className="text-sm font-normal text-zinc-600 dark:text-zinc-400">
                / {stats.waterLiters} L
              </span>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              {glassesLogged} / {targetGlasses} glasses (250 ml each) today
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-2 pt-2">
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
              className="flex-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add glass
            </Button>
          </div>
        </Card>
      </div>

      {/* Quick Coach Prompts */}
      <Card padding="md">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-white mb-4">
          Ask your coach
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() =>
              onAskAI(
                `Based on my weight (${profile.weightKg}kg), height (${profile.heightCm}cm), body fat (${stats.bodyFatPct}%), and goal (${profile.fitnessGoal}), build a structured 4-day workout split with sets, reps, and progression.`
              )
            }
            className="p-4 bg-zinc-50 dark:bg-[#09090b] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-xl text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <div className="font-medium text-xs text-zinc-900 dark:text-white">
              4-day training split
            </div>
            <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Matched to your goal and activity level
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              onAskAI(
                `Using my daily target of ${stats.targetCalories} kcal and ${stats.macros.proteinGrams}g protein (${profile.dietaryPreference} diet), plan a realistic 1-day menu.`
              )
            }
            className="p-4 bg-zinc-50 dark:bg-[#09090b] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-xl text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <div className="font-medium text-xs text-zinc-900 dark:text-white">
              Daily meal plan ({stats.targetCalories} kcal)
            </div>
            <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Hits {stats.macros.proteinGrams} g protein target
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              onAskAI(
                `My current BMI is ${stats.bmi} and body fat is ${stats.bodyFatPct}% at ${profile.weightKg}kg. What is a realistic pace and plan to reach ${profile.targetWeightKg}kg?`
              )
            }
            className="p-4 bg-zinc-50 dark:bg-[#09090b] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-xl text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <div className="font-medium text-xs text-zinc-900 dark:text-white">
              Timeline to {profile.targetWeightKg} kg
            </div>
            <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Weekly rate and calorie adjustments
            </div>
          </button>
        </div>
      </Card>
    </div>
  );
}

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
  Percent,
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

  useEffect(() => {
    setQuickWeight(profile.weightKg.toString());
  }, [profile.weightKg]);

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
        return "text-amber-200 bg-amber-500/15 border-amber-500/40";
      case "Normal weight":
        return "text-emerald-200 bg-emerald-500/15 border-emerald-500/40";
      case "Overweight":
        return "text-orange-200 bg-orange-500/15 border-orange-500/40";
      case "Obesity":
        return "text-red-200 bg-red-500/15 border-red-500/40";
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

  return (
    <div className="space-y-6 max-w-5xl mx-auto w-full pb-4">
      {/* Header Summary Card */}
      <Card padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium">
                {GOAL_LABELS[profile.fitnessGoal]}
              </span>
              <span className="text-zinc-300">
                {profile.gender === "male" ? "Male" : "Female"} · {profile.age}{" "}
                yrs · {profile.heightCm} cm
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
              {profile.name}&apos;s Overview
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 tabular-nums">
              Daily target:{" "}
              <span className="text-zinc-100 font-medium">
                {stats.targetCalories} kcal
              </span>{" "}
              · Protein:{" "}
              <span className="text-zinc-100 font-medium">
                {stats.macros.proteinGrams} g
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onOpenReport}>
              Progress report <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
            </Button>
            <Button variant="ghost" size="sm" onClick={onEditProfile}>
              <Edit3 className="w-3.5 h-3.5" /> Edit profile
            </Button>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-zinc-800 grid grid-cols-3 gap-4 text-xs tabular-nums">
          <div>
            <span className="text-zinc-400 block">Current weight</span>
            <span className="text-sm font-semibold text-white mt-1 block">
              {profile.weightKg} kg
            </span>
          </div>
          <div>
            <span className="text-zinc-400 block">Target weight</span>
            <span className="text-sm font-semibold text-white mt-1 block">
              {profile.targetWeightKg} kg
            </span>
          </div>
          <div>
            <span className="text-zinc-400 block">Healthy weight range</span>
            <span className="text-sm font-semibold text-white mt-1 block">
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
            <div className="w-9 h-9 rounded-xl bg-[#09090b] border border-zinc-800 flex items-center justify-center text-emerald-400 flex-shrink-0 mt-0.5">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Quick weight check-in
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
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
          <p role="alert" className="text-xs text-red-300 mt-2">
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
          subtext={
            <>
              {profile.fitnessGoal === "fat_loss" && "450 kcal daily deficit"}
              {profile.fitnessGoal === "muscle_gain" && "300 kcal lean surplus"}
              {profile.fitnessGoal === "maintenance" && "Matches maintenance"}
              {profile.fitnessGoal === "endurance" && "150 kcal endurance fueling"}
            </>
          }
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
            <span className="text-xs text-zinc-300">{bodyFatSourceLabel}</span>
          }
          subtext={`Lean ${stats.leanBodyMassKg} kg · Fat ${stats.fatMassKg} kg`}
        />
      </div>

      {/* Macros & Separate Hydration Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card padding="md" className="lg:col-span-2">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Daily macronutrients
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Calculated for {profile.weightKg} kg bodyweight (
              {GOAL_LABELS[profile.fitnessGoal].toLowerCase()})
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-4 mt-4 tabular-nums">
            <div className="bg-[#09090b] border border-zinc-800 rounded-xl p-4">
              <span className="text-xs font-medium text-rose-300">Protein</span>
              <div className="text-xl font-semibold text-white mt-1">
                {stats.macros.proteinGrams} g
              </div>
              <span className="text-xs text-zinc-400">
                {stats.macros.proteinKcal} kcal ({proteinPct}%)
              </span>
            </div>

            <div className="bg-[#09090b] border border-zinc-800 rounded-xl p-4">
              <span className="text-xs font-medium text-amber-300">Carbs</span>
              <div className="text-xl font-semibold text-white mt-1">
                {stats.macros.carbsGrams} g
              </div>
              <span className="text-xs text-zinc-400">
                {stats.macros.carbsKcal} kcal ({carbsPct}%)
              </span>
            </div>

            <div className="bg-[#09090b] border border-zinc-800 rounded-xl p-4">
              <span className="text-xs font-medium text-emerald-300">Fats</span>
              <div className="text-xl font-semibold text-white mt-1">
                {stats.macros.fatsGrams} g
              </div>
              <span className="text-xs text-zinc-400">
                {stats.macros.fatsKcal} kcal ({fatsPct}%)
              </span>
            </div>
          </div>

          <div className="w-full bg-[#09090b] h-2 rounded-full overflow-hidden flex mt-4 border border-zinc-800">
            <div style={{ width: `${proteinPct}%` }} className="bg-rose-500 h-full" />
            <div style={{ width: `${carbsPct}%` }} className="bg-amber-500 h-full" />
            <div style={{ width: `${fatsPct}%` }} className="bg-emerald-500 h-full" />
          </div>
        </Card>

        {/* Standalone Hydration Card */}
        <Card padding="md" className="flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-medium">Daily hydration</span>
            <Droplet className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="text-3xl font-semibold text-white tabular-nums">
              {stats.waterLiters}{" "}
              <span className="text-sm font-normal text-zinc-400">L / day</span>
            </div>
            <p className="text-xs text-zinc-400 mt-2">
              Approximately {Math.round(stats.waterLiters * 4)} glasses of water per day based on your weight and activity level.
            </p>
          </div>
          <div className="pt-4 border-t border-zinc-800 text-xs text-zinc-400 tabular-nums">
            Activity multiplier target synced with {stats.tdee} kcal TDEE.
          </div>
        </Card>
      </div>

      {/* Quick Coach Prompts */}
      <Card padding="md">
        <h3 className="text-sm font-semibold text-white mb-4">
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
            className="p-4 bg-[#09090b] hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-xl text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <div className="font-medium text-xs text-white">
              4-day training split
            </div>
            <div className="text-xs text-zinc-400 mt-1">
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
            className="p-4 bg-[#09090b] hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-xl text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <div className="font-medium text-xs text-white">
              Daily meal plan ({stats.targetCalories} kcal)
            </div>
            <div className="text-xs text-zinc-400 mt-1">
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
            className="p-4 bg-[#09090b] hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-xl text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <div className="font-medium text-xs text-white">
              Timeline to {profile.targetWeightKg} kg
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              Weekly rate and calorie adjustments
            </div>
          </button>
        </div>
      </Card>
    </div>
  );
}

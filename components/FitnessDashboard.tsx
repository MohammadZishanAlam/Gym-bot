"use client";

import { useEffect, useState } from "react";
import { UserProfile, BiometricStats } from "../types/fitness";
import {
  Activity,
  ArrowUpRight,
  Check,
  Droplet,
  Edit3,
  Flame,
  Percent,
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

  useEffect(() => {
    setQuickWeight(profile.weightKg.toString());
  }, [profile.weightKg]);

  const handleQuickWeightSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(quickWeight);
    if (!isNaN(val) && val >= 25 && val <= 350 && !savingWeight) {
      setSavingWeight(true);
      try {
        await onQuickWeightUpdate(val);
        setShowSavedFeedback(true);
        setTimeout(() => setShowSavedFeedback(false), 2200);
      } finally {
        setSavingWeight(false);
      }
    }
  };

  const getBmiBadgeClass = (category: BiometricStats["bmiCategory"]) => {
    switch (category) {
      case "Underweight":
        return "text-amber-300 bg-amber-500/10 border-amber-500/25";
      case "Normal weight":
        return "text-emerald-300 bg-emerald-500/10 border-emerald-500/25";
      case "Overweight":
        return "text-orange-300 bg-orange-500/10 border-orange-500/25";
      case "Obesity":
        return "text-red-300 bg-red-500/10 border-red-500/25";
    }
  };

  const proteinPct = Math.round(
    (stats.macros.proteinKcal / stats.targetCalories) * 100
  );
  const carbsPct = Math.round(
    (stats.macros.carbsKcal / stats.targetCalories) * 100
  );
  const fatsPct = Math.max(0, 100 - proteinPct - carbsPct);

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-10">
      {/* Header Summary Card */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 font-medium">
                {GOAL_LABELS[profile.fitnessGoal]}
              </span>
              <span className="text-zinc-400">
                {profile.gender === "male" ? "Male" : "Female"} · {profile.age} yrs · {profile.heightCm} cm
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight mt-2">
              {profile.name}&apos;s Overview
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5 tabular-nums">
              Daily target: <span className="text-zinc-200 font-medium">{stats.targetCalories} kcal</span> · Protein: <span className="text-zinc-200 font-medium">{stats.macros.proteinGrams} g</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenReport}
              className="h-9 px-3.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-xl text-xs font-medium border border-zinc-700 transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              Progress report <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
            </button>
            <button
              onClick={onEditProfile}
              className="h-9 px-3.5 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-xl text-xs font-medium border border-zinc-800 transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit profile
            </button>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-zinc-800/80 grid grid-cols-3 gap-4 text-xs tabular-nums">
          <div>
            <span className="text-zinc-500 block">Current weight</span>
            <span className="text-sm font-semibold text-white mt-0.5 block">
              {profile.weightKg} kg
            </span>
          </div>
          <div>
            <span className="text-zinc-500 block">Target weight</span>
            <span className="text-sm font-semibold text-white mt-0.5 block">
              {profile.targetWeightKg} kg
            </span>
          </div>
          <div>
            <span className="text-zinc-500 block">Healthy weight range</span>
            <span className="text-sm font-semibold text-white mt-0.5 block">
              {stats.idealWeightRange.min} – {stats.idealWeightRange.max} kg
            </span>
          </div>
        </div>
      </div>

      {/* 4 Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-medium">Daily target</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2.5 text-2xl font-semibold text-white tabular-nums">
            {stats.targetCalories}{" "}
            <span className="text-xs font-normal text-zinc-400">kcal/day</span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">
            {profile.fitnessGoal === "fat_loss" && "450 kcal daily deficit"}
            {profile.fitnessGoal === "muscle_gain" && "300 kcal lean surplus"}
            {profile.fitnessGoal === "maintenance" && "Matches maintenance"}
            {profile.fitnessGoal === "endurance" && "150 kcal endurance fueling"}
          </p>
        </div>

        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-medium">Maintenance (TDEE)</span>
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2.5 text-2xl font-semibold text-white tabular-nums">
            {stats.tdee}{" "}
            <span className="text-xs font-normal text-zinc-400">kcal/day</span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1 tabular-nums">
            Resting BMR: {stats.bmr} kcal
          </p>
        </div>

        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-medium">BMI</span>
            <Activity className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-white tabular-nums">
              {stats.bmi}
            </span>
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${getBmiBadgeClass(
                stats.bmiCategory
              )}`}
            >
              {stats.bmiCategory}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">
            Standard range: 18.5 – 24.9
          </p>
        </div>

        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-medium">Body fat</span>
            <Percent className="w-4 h-4 text-teal-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-white tabular-nums">
              {stats.bodyFatPct}%
            </span>
            <span className="text-[11px] text-zinc-400">
              {stats.bodyFatMethod === "navy" ? "U.S. Navy" : "BMI estimate"}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1 tabular-nums">
            Lean {stats.leanBodyMassKg} kg · Fat {stats.fatMassKg} kg
          </p>
        </div>
      </div>

      {/* Macros & Quick Check-In */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Daily macronutrients
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Calculated for {profile.weightKg} kg bodyweight ({GOAL_LABELS[profile.fitnessGoal].toLowerCase()})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-4 tabular-nums">
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5">
              <span className="text-xs font-medium text-rose-400">Protein</span>
              <div className="text-xl font-semibold text-white mt-1">
                {stats.macros.proteinGrams} g
              </div>
              <span className="text-[11px] text-zinc-400">
                {stats.macros.proteinKcal} kcal ({proteinPct}%)
              </span>
            </div>

            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5">
              <span className="text-xs font-medium text-amber-400">Carbs</span>
              <div className="text-xl font-semibold text-white mt-1">
                {stats.macros.carbsGrams} g
              </div>
              <span className="text-[11px] text-zinc-400">
                {stats.macros.carbsKcal} kcal ({carbsPct}%)
              </span>
            </div>

            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5">
              <span className="text-xs font-medium text-emerald-400">Fats</span>
              <div className="text-xl font-semibold text-white mt-1">
                {stats.macros.fatsGrams} g
              </div>
              <span className="text-[11px] text-zinc-400">
                {stats.macros.fatsKcal} kcal ({fatsPct}%)
              </span>
            </div>
          </div>

          <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden flex mt-4 border border-zinc-800">
            <div style={{ width: `${proteinPct}%` }} className="bg-rose-500 h-full" />
            <div style={{ width: `${carbsPct}%` }} className="bg-amber-500 h-full" />
            <div style={{ width: `${fatsPct}%` }} className="bg-emerald-500 h-full" />
          </div>
        </div>

        {/* Hydration & Quick Weight Check-In */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs font-medium">Daily hydration</span>
              <Droplet className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-2xl font-semibold text-white mt-2 tabular-nums">
              {stats.waterLiters}{" "}
              <span className="text-xs font-normal text-zinc-400">L / day</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              Approx. {Math.round(stats.waterLiters * 4)} glasses
            </p>
          </div>

          <div className="pt-4 border-t border-zinc-800">
            <label
              htmlFor="quick-weight-input"
              className="text-xs font-medium text-zinc-300 block mb-1.5"
            >
              Quick weight check-in (kg)
            </label>
            <form onSubmit={handleQuickWeightSubmit} className="flex gap-2">
              <input
                id="quick-weight-input"
                type="number"
                step="0.1"
                min={25}
                max={350}
                value={quickWeight}
                onChange={(e) => setQuickWeight(e.target.value)}
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs text-white tabular-nums focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={savingWeight}
                className="h-9 px-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-medium transition inline-flex items-center gap-1 cursor-pointer flex-shrink-0"
              >
                {showSavedFeedback ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Saved
                  </>
                ) : savingWeight ? (
                  "Saving..."
                ) : (
                  "Save"
                )}
              </button>
            </form>
            <p className="text-[11px] text-zinc-500 mt-1.5">
              Adds a new timestamped entry to your Progress report.
            </p>
          </div>
        </div>
      </div>

      {/* Quick Coach Prompts */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white mb-3">
          Ask your coach
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={() =>
              onAskAI(
                `Based on my weight (${profile.weightKg}kg), height (${profile.heightCm}cm), body fat (${stats.bodyFatPct}%), and goal (${profile.fitnessGoal}), build a structured 4-day workout split with sets, reps, and progression.`
              )
            }
            className="p-3.5 bg-zinc-950 hover:bg-zinc-800/70 border border-zinc-800 hover:border-zinc-700 rounded-xl text-left transition cursor-pointer"
          >
            <div className="font-medium text-xs text-white">
              4-day training split
            </div>
            <div className="text-[11px] text-zinc-400 mt-1">
              Matched to your goal and activity level
            </div>
          </button>

          <button
            onClick={() =>
              onAskAI(
                `Using my daily target of ${stats.targetCalories} kcal and ${stats.macros.proteinGrams}g protein (${profile.dietaryPreference} diet), plan a realistic 1-day menu.`
              )
            }
            className="p-3.5 bg-zinc-950 hover:bg-zinc-800/70 border border-zinc-800 hover:border-zinc-700 rounded-xl text-left transition cursor-pointer"
          >
            <div className="font-medium text-xs text-white">
              Daily meal plan ({stats.targetCalories} kcal)
            </div>
            <div className="text-[11px] text-zinc-400 mt-1">
              Hits {stats.macros.proteinGrams} g protein target
            </div>
          </button>

          <button
            onClick={() =>
              onAskAI(
                `My current BMI is ${stats.bmi} and body fat is ${stats.bodyFatPct}% at ${profile.weightKg}kg. What is a realistic pace and plan to reach ${profile.targetWeightKg}kg?`
              )
            }
            className="p-3.5 bg-zinc-950 hover:bg-zinc-800/70 border border-zinc-800 hover:border-zinc-700 rounded-xl text-left transition cursor-pointer"
          >
            <div className="font-medium text-xs text-white">
              Timeline to {profile.targetWeightKg} kg
            </div>
            <div className="text-[11px] text-zinc-400 mt-1">
              Weekly rate and calorie adjustments
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

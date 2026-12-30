"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BiometricStats,
  ProgressEntry,
  ProgressSummary,
  UserProfile,
} from "../types/fitness";
import { calculatePaceAndEta } from "../lib/calculations";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Tabs } from "./ui/Tabs";
import { useTheme } from "./ThemeProvider";
import {
  Activity,
  Bot,
  Calendar,
  Check,
  Download,
  Edit3,
  Flame,
  HeartPulse,
  MessageSquare,
  Mountain,
  Plus,
  Printer,
  Sparkles,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";

interface FitnessDashboardProps {
  profile: UserProfile;
  stats: BiometricStats;
  entries: ProgressEntry[];
  summary: ProgressSummary;
  streakDays: number;
  onEditProfile: () => void;
  onQuickWeightUpdate: (newWeightKg: number, note?: string) => Promise<void>;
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
  onAskAI: (prompt: string) => void;
}

type ChartMetric = "weightKg" | "bodyFatPct" | "bmi" | "targetCalories";
type Timeframe = "1W" | "1M" | "3M" | "ALL";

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

const MOOD_PRESETS = [
  "😊 Feeling energized",
  "💪 Strong session",
  "🔥 Steady pace",
  "😴 Need recovery",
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
  const r = 18;
  const circ = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, pct));
  const filled = (clamped / 100) * circ;
  return (
    <div className="relative w-12 h-12 flex-shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 44 44" className="w-12 h-12 -rotate-90">
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4.5"
          className="text-zinc-200 dark:text-zinc-800"
        />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="#10b981"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circ}`}
        />
      </svg>
      <span className="absolute text-[11px] font-bold text-zinc-900 dark:text-white tabular-nums">
        {clamped}%
      </span>
    </div>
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
  const [chartWidth, setChartWidth] = useState(560);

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
        className="w-full h-56 flex items-center justify-center text-xs text-zinc-600 dark:text-zinc-400 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-xl px-4 text-center"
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
  const height = 220;
  const leftPad = 42;
  const rightPad = 14;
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
        className="w-full h-[220px] block select-none"
        role="img"
        aria-label="Overall progress trend chart"
      >
        <defs>
          <linearGradient id="dashboardAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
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
              fontWeight="600"
            >
              Goal: {targetWeightKg} kg
            </text>
          </g>
        )}

        <polygon points={areaPoints} fill="url(#dashboardAreaGrad)" />
        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
        />

        {sorted.map((entry, idx) => {
          const cx = getX(idx);
          const cy = getY(Number(entry[metric]));
          const val = entry[metric];
          const showLabel =
            sorted.length <= 6 ||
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
                strokeWidth="2.5"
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

export default function FitnessDashboard({
  profile,
  stats,
  entries,
  summary,
  streakDays,
  onEditProfile,
  onQuickWeightUpdate,
  onLogCheckIn,
  onDeleteEntry,
  onAskAI,
}: FitnessDashboardProps) {
  const [quickWeight, setQuickWeight] = useState(profile.weightKg.toString());
  const [selectedMood, setSelectedMood] = useState(MOOD_PRESETS[0]);
  const [savingWeight, setSavingWeight] = useState(false);
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);
  const [weightError, setWeightError] = useState<string | null>(null);

  const [showFullCheckIn, setShowFullCheckIn] = useState(false);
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

  useEffect(() => {
    setQuickWeight(profile.weightKg.toString());
    setWeightKg(profile.weightKg.toString());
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

  const handleFullSubmit = async (e: React.FormEvent) => {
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
      setShowFullCheckIn(false);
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
      .replace(/\s+/g, "_")}_overall_progress.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const hasTrend = summary.totalCheckIns >= 2;

  const filteredEntries = useMemo(() => {
    if (timeframe === "ALL") return entries;
    const days = timeframe === "1W" ? 7 : timeframe === "1M" ? 30 : 90;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return entries.filter((e) => new Date(e.recordedAt).getTime() >= cutoff);
  }, [entries, timeframe]);

  const chartEntries = filteredEntries.length >= 2 ? filteredEntries : entries;

  const { weeklyPaceKg, etaWeeks } = useMemo(
    () => calculatePaceAndEta(entries, profile.targetWeightKg),
    [entries, profile.targetWeightKg]
  );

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

  const bodyFatSourceLabel =
    stats.bodyFatMethod === "navy" ? "U.S. Navy" : "Estimated from BMI";
  const remainingKg =
    Math.round(Math.abs(profile.targetWeightKg - profile.weightKg) * 10) / 10;

  const idealMin = stats.idealWeightRange.min;
  const idealMax = stats.idealWeightRange.max;
  const idealSpan = Math.max(1, idealMax - idealMin);
  const weightMarkerPct = Math.min(
    96,
    Math.max(4, Math.round(((profile.weightKg - idealMin) / idealSpan) * 100))
  );

  return (
    <div className="space-y-4 max-w-7xl mx-auto w-full pb-4">
      {/* Visual Hero Banner with Athletic Gym Photography & Contrast Scrim */}
      <Card
        padding="none"
        className="relative overflow-hidden border-emerald-300/70 dark:border-emerald-800/60"
      >
        <img
          src="/images/hero-dashboard-dark.jpg"
          alt=""
          className="hidden dark:block absolute inset-y-0 right-0 w-full md:w-3/5 h-full object-cover opacity-55"
        />
        <img
          src="/images/hero-dashboard-light.jpg"
          alt=""
          className="block dark:hidden absolute inset-y-0 right-0 w-full md:w-3/5 h-full object-cover opacity-45"
        />
        <div className="relative z-10 p-5 sm:p-6 bg-gradient-to-r from-white via-white/95 to-emerald-50/70 dark:from-zinc-900 dark:via-zinc-900/95 dark:to-emerald-950/55">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-medium">
                  {stats.adaptivePhase}
                </span>
                <span className="text-zinc-600 dark:text-zinc-400">
                  {profile.gender === "male" ? "Male" : "Female"} · {profile.age}{" "}
                  yrs · {profile.heightCm} cm ·{" "}
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline font-medium cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" /> Edit profile
                  </button>
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
                <span>Overall Health &amp; Progress, {profile.name}</span>
                <Sparkles className="w-5 h-5 text-amber-500 flex-shrink-0" />
              </h2>

              <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 tabular-nums">
                Start {summary.startWeightKg} kg → Current{" "}
                <strong className="text-zinc-900 dark:text-white">
                  {summary.currentWeightKg} kg
                </strong>{" "}
                → Target {summary.targetWeightKg} kg ·{" "}
                {pluralize(summary.totalCheckIns, "check-in")} recorded
              </p>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-100/90 dark:bg-[#09090b]/80 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300">
                <Bot className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                <span>{stats.adaptiveReason}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button
                variant={showFullCheckIn ? "secondary" : "primary"}
                size="sm"
                onClick={() => setShowFullCheckIn(!showFullCheckIn)}
              >
                <Plus className="w-3.5 h-3.5" />{" "}
                {showFullCheckIn ? "Close form" : "Log Check-in"}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleDownloadCsv}
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.print()}
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  onAskAI(
                    `Review my overall health & progress: start ${summary.startWeightKg} kg, current ${summary.currentWeightKg} kg (target ${summary.targetWeightKg} kg), BMI ${stats.bmi}, body fat ${stats.bodyFatPct}%, phase ${stats.adaptivePhase} at ${stats.targetCalories} kcal. What should I optimize next?`
                  )
                }
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />{" "}
                Ask AI Coach
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Expandable Full Check-In Form */}
      {showFullCheckIn && (
        <Card padding="md" className="border-emerald-500/40 print:hidden">
          <form onSubmit={handleFullSubmit} className="space-y-4">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Log Full Health Check-in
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
                label="Calories logged (opt.)"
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
                    className="w-4 h-4 accent-emerald-600 rounded"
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
              />
              <Input
                id="checkin-neck"
                label="Neck (cm, opt.)"
                type="number"
                step="0.1"
                value={neckCm}
                onChange={(e) => setNeckCm(e.target.value)}
                placeholder="38"
              />
              <Input
                id="checkin-hip"
                label="Hip (cm, opt.)"
                type="number"
                step="0.1"
                value={hipCm}
                onChange={(e) => setHipCm(e.target.value)}
                placeholder="95"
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
                onClick={() => setShowFullCheckIn(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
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

      {/* 4 Detailed Overall Health KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <Card padding="sm" className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Weight Progress
            </span>
            {hasTrend && (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold inline-flex items-center gap-0.5">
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
          <div className="text-2xl font-bold text-zinc-900 dark:text-white">
            {summary.currentWeightKg} kg
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {hasTrend
              ? `Goal ${profile.targetWeightKg} kg (${remainingKg} kg left)${
                  weeklyPaceKg !== null
                    ? ` · ${weeklyPaceKg > 0 ? "+" : ""}${weeklyPaceKg} kg/wk`
                    : ""
                }`
              : "Log one more check-in to see your trend"}
          </p>
        </Card>

        <Card padding="sm" className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Goal Completion
          </div>
          <div className="flex items-center gap-3">
            <CircularGoalRing
              pct={hasTrend ? summary.goalCompletionPct : 0}
            />
            <div>
              <div className="text-base font-bold text-zinc-900 dark:text-white">
                {hasTrend ? `${summary.goalCompletionPct}% complete` : "—"}
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                {hasTrend
                  ? etaWeeks
                    ? `~${etaWeeks} wks at current pace`
                    : `${Math.abs(summary.remainingToGoalKg)} kg remaining`
                  : "Log one more check-in to see your trend"}
              </p>
            </div>
          </div>
        </Card>

        <Card padding="sm" className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <HeartPulse className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Body Composition
            </span>
            <span
              className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${getBmiBadgeClass(
                stats.bmiCategory
              )}`}
            >
              BMI {stats.bmi}
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-zinc-900 dark:text-white">
              {stats.bodyFatPct}%
            </span>
            <span className="text-[11px] text-zinc-600 dark:text-zinc-400">
              {bodyFatSourceLabel}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
            <div
              style={{
                width: `${Math.max(25, Math.min(92, 100 - stats.bodyFatPct))}%`,
              }}
              className="h-full bg-emerald-500 rounded-full"
            />
          </div>
          <div className="flex justify-between text-[11px] text-zinc-600 dark:text-zinc-400">
            <span>Lean: {stats.leanBodyMassKg} kg</span>
            <span>Fat: {stats.fatMassKg} kg</span>
          </div>
        </Card>

        <Card padding="sm" className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Metabolic Overview
            </span>
            <span className="text-amber-600 dark:text-amber-400 font-medium inline-flex items-center gap-1">
              <Flame className="w-3 h-3" /> {streakDays}d
            </span>
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-white">
            {stats.tdee}{" "}
            <span className="text-xs font-normal text-zinc-600 dark:text-zinc-400">
              kcal TDEE
            </span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            BMR {stats.bmr} kcal · {stats.activityMultiplier}x ·{" "}
            {pluralize(summary.workoutsCompleted, "workout")}
          </p>
        </Card>
      </div>

      {/* Main 2-Column Bento Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column (5 / 12) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Quick Weight Check-in */}
          <Card padding="md" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
                <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Quick Weight Check-in</span>
              </div>
              <span className="text-[11px] text-zinc-600 dark:text-zinc-400">
                Updates trajectory &amp; target
              </span>
            </div>

            <form onSubmit={handleQuickWeightSubmit} className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Input
                    id="quick-weight-input"
                    aria-label="Current weight in kg"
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
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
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

          {/* Healthy Weight Range Gauge */}
          <Card padding="md" className="space-y-3 tabular-nums">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-900 dark:text-white">
                Healthy Weight Range (BMI 18.5–24.9)
              </span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {idealMin} – {idealMax} kg
              </span>
            </div>
            <div className="relative h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-visible">
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-amber-400/50 via-emerald-500/70 to-amber-400/50" />
              <div
                style={{ left: `${weightMarkerPct}%` }}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white dark:bg-zinc-950 border-2 border-emerald-500 shadow"
                title={`Current: ${profile.weightKg} kg`}
              />
            </div>
            <div className="flex justify-between text-[11px] text-zinc-600 dark:text-zinc-400">
              <span>{idealMin} kg</span>
              <span>
                You: {profile.weightKg} kg ({stats.bmiCategory})
              </span>
              <span>{idealMax} kg</span>
            </div>
          </Card>

          {/* Today's Motivation with Visual Peak Graphic */}
          <Card
            padding="md"
            className="relative overflow-hidden border-emerald-300/60 dark:border-emerald-900/50"
          >
            <div className="flex items-center justify-between gap-4 relative z-10">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <span>Today&apos;s Motivation</span>
                </div>
                <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed tabular-nums">
                  {remainingKg > 0
                    ? `Only ${remainingKg} kg separates you from ${profile.targetWeightKg} kg.`
                    : `Goal weight reached (${profile.targetWeightKg} kg) — keep holding the standard.`}{" "}
                  Consistency beats intensity.
                </p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-400/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0 shadow-sm">
                <Mountain className="w-7 h-7" />
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column (7 / 12): Trend Chart & Check-in History */}
        <div className="lg:col-span-7 space-y-4">
          <Card padding="md" className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Trend &amp; Recorded Changes Over Time
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  {hasTrend
                    ? `${pluralize(filteredEntries.length, "entry", "entries")} plotted`
                    : "Log one more check-in to see your trend"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <Tabs
                  options={CHART_TABS}
                  value={chartMetric}
                  onChange={setChartMetric}
                  ariaLabel="Trend metric"
                />
                {hasTrend && (
                  <Tabs
                    options={TIMEFRAME_TABS}
                    value={timeframe}
                    onChange={setTimeframe}
                    ariaLabel="Chart timeframe"
                  />
                )}
              </div>
            </div>

            <TrendChart
              entries={chartEntries}
              metric={chartMetric}
              targetWeightKg={profile.targetWeightKg}
            />
          </Card>

          <Card padding="md" className="overflow-hidden space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Check-in History ({pluralize(filteredEntries.length, "entry", "entries")})
              </h3>
              <span className="text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                {stats.targetCalories} kcal active target
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 font-medium">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Weight</th>
                    <th className="py-2 pr-3">BMI</th>
                    <th className="py-2 pr-3">Body Fat</th>
                    <th className="py-2 pr-3">Workout</th>
                    <th className="py-2 pr-3">Notes</th>
                    <th className="py-2 text-right print:hidden"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredEntries.map((entry) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-zinc-50 dark:hover:bg-[#09090b]/60"
                    >
                      <td className="py-2.5 pr-3 text-zinc-800 dark:text-zinc-200 whitespace-nowrap font-medium">
                        {formatShortDate(entry.recordedAt)}
                      </td>
                      <td className="py-2.5 pr-3 text-zinc-900 dark:text-white font-semibold whitespace-nowrap">
                        {entry.weightKg} kg
                      </td>
                      <td className="py-2.5 pr-3 text-zinc-700 dark:text-zinc-300">
                        {entry.bmi}
                      </td>
                      <td className="py-2.5 pr-3 text-emerald-700 dark:text-emerald-300">
                        {entry.bodyFatPct}%
                      </td>
                      <td className="py-2.5 pr-3">
                        {entry.workoutDone ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 text-[11px] font-medium">
                            Completed
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 text-[11px]">
                            Baseline
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-zinc-700 dark:text-zinc-300 max-w-[160px] truncate">
                        {entry.notes || "—"}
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
                            className="p-1 text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-300 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/60 transition cursor-pointer"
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
                        colSpan={7}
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
        </div>
      </div>
    </div>
  );
}

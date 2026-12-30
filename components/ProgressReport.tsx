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
import { StatTile } from "./ui/StatTile";
import { Tabs } from "./ui/Tabs";
import { useTheme } from "./ThemeProvider";
import {
  Activity,
  Check,
  Download,
  MessageSquare,
  Plus,
  Printer,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

interface ProgressReportProps {
  profile: UserProfile;
  stats: BiometricStats;
  entries: ProgressEntry[];
  summary: ProgressSummary;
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

const CHART_TABS = [
  { id: "weightKg" as const, label: "Weight" },
  { id: "bodyFatPct" as const, label: "Body fat" },
  { id: "bmi" as const, label: "BMI" },
  { id: "targetCalories" as const, label: "Calories" },
];

const TIMEFRAME_TABS = [
  { id: "1W" as const, label: "1W" },
  { id: "1M" as const, label: "1M" },
  { id: "3M" as const, label: "3M" },
  { id: "ALL" as const, label: "All" },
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
  const r = 14;
  const circ = 2 * Math.PI * r;
  const filled = (Math.min(100, Math.max(0, pct)) / 100) * circ;
  return (
    <svg viewBox="0 0 36 36" className="w-6 h-6 -rotate-90">
      <circle
        cx="18"
        cy="18"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        className="text-zinc-200 dark:text-zinc-800"
      />
      <circle
        cx="18"
        cy="18"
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
  const [chartWidth, setChartWidth] = useState(640);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.max(280, Math.round(el.clientWidth));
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
  const rightPad = 12;
  const topPad = 20;
  const bottomPad = 32;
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
        aria-label="Progress trend chart"
      >
        <defs>
          <linearGradient id="progressAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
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
                strokeWidth="2.25"
              >
                <title>
                  {`${formatShortDate(entry.recordedAt)}: ${val} ${unitLabel}`}
                </title>
              </circle>
              {showLabel && (
                <text
                  x={cx}
                  y={height - 10}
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
  onLogCheckIn,
  onDeleteEntry,
  onAskAIProgress,
}: ProgressReportProps) {
  const [showLogForm, setShowLogForm] = useState(false);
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

  const hasTrend = summary.totalCheckIns >= 2;

  const filteredChartEntries = useMemo(() => {
    if (timeframe === "ALL") return entries;
    const days = timeframe === "1W" ? 7 : timeframe === "1M" ? 30 : 90;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const subset = entries.filter(
      (e) => new Date(e.recordedAt).getTime() >= cutoff
    );
    return subset.length >= 2 ? subset : entries;
  }, [entries, timeframe]);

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
    link.download = `${profile.name.toLowerCase().replace(/\s+/g, "_")}_progress.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto w-full pb-4">
      {/* Summary Header Card */}
      <Card
        padding="md"
        className="border-emerald-300/70 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-white tracking-tight">
              Your journey so far, {profile.name}
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Private to your account ·{" "}
              {pluralize(summary.totalCheckIns, "check-in")} recorded
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button
              variant={showLogForm ? "secondary" : "primary"}
              size="sm"
              onClick={() => setShowLogForm(!showLogForm)}
            >
              <Plus className="w-3.5 h-3.5" />{" "}
              {showLogForm ? "Close form" : "Log check-in"}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleDownloadCsv}>
              <Download className="w-3.5 h-3.5" /> CSV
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
              <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                <Check className="w-3.5 h-3.5" />
                {submitting ? "Saving..." : "Save check-in"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Summary KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Current weight"
          value={summary.currentWeightKg}
          unit="kg"
          badge={
            hasTrend ? (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-0.5">
                {summary.weightDeltaKg > 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {summary.weightDeltaKg >= 0 ? "+" : ""}
                {summary.weightDeltaKg} kg
              </span>
            ) : undefined
          }
          subtext={
            hasTrend
              ? `Start ${summary.startWeightKg} kg → Target ${summary.targetWeightKg} kg`
              : "Log one more check-in to see your trend"
          }
        />

        <StatTile
          label="Goal progress"
          value={hasTrend ? `${summary.goalCompletionPct}%` : "—"}
          icon={<CircularGoalRing pct={hasTrend ? summary.goalCompletionPct : 0} />}
          subtext={
            hasTrend ? (
              <div className="space-y-1.5">
                <div className="w-full h-1.5 bg-zinc-100 dark:bg-[#09090b] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800">
                  <div
                    style={{ width: `${summary.goalCompletionPct}%` }}
                    className="h-full bg-emerald-500"
                  />
                </div>
                <div>{Math.abs(summary.remainingToGoalKg)} kg remaining</div>
              </div>
            ) : (
              "Log one more check-in to see your trend"
            )
          }
        />

        <StatTile
          label="Body fat"
          value={`${stats.bodyFatPct}%`}
          badge={
            hasTrend ? (
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {summary.bodyFatDelta >= 0 ? "+" : ""}
                {summary.bodyFatDelta}%
              </span>
            ) : undefined
          }
          subtext={
            hasTrend
              ? `Lean ${stats.leanBodyMassKg} kg · BMI ${
                  summary.bmiDelta >= 0 ? "+" : ""
                }${summary.bmiDelta}`
              : "Log one more check-in to see your trend"
          }
        />

        <StatTile
          label="Workouts logged"
          value={summary.workoutsCompleted}
          unit={`/ ${pluralize(summary.totalCheckIns, "entry", "entries")}`}
          icon={<Activity className="w-4 h-4" />}
          subtext={`${pluralize(summary.workoutsCompleted, "workout")} completed`}
        />
      </div>

      {/* Trend Chart */}
      <Card padding="md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Trend
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
              {hasTrend
                ? "Recorded changes over time"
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
          entries={filteredChartEntries}
          metric={chartMetric}
          targetWeightKg={profile.targetWeightKg}
        />
      </Card>

      {/* Check-In History Table */}
      <Card padding="md" className="overflow-hidden">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-white mb-4">
          Check-in history ({pluralize(entries.length, "entry", "entries")})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs tabular-nums">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 font-medium">
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">Weight</th>
                <th className="py-2.5 pr-4">BMI</th>
                <th className="py-2.5 pr-4">Body fat</th>
                <th className="py-2.5 pr-4">Target</th>
                <th className="py-2.5 pr-4">Workout</th>
                <th className="py-2.5 pr-4">Notes</th>
                <th className="py-2.5 text-right print:hidden"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {entries.map((entry) => (
                <tr
                  key={entry.id}
                  className="hover:bg-zinc-50 dark:hover:bg-[#09090b]/60"
                >
                  <td className="py-3 pr-4 text-zinc-800 dark:text-zinc-200 whitespace-nowrap font-medium">
                    {formatShortDate(entry.recordedAt)}
                  </td>
                  <td className="py-3 pr-4 text-zinc-900 dark:text-white font-semibold">
                    {entry.weightKg} kg
                  </td>
                  <td className="py-3 pr-4 text-zinc-700 dark:text-zinc-300">
                    {entry.bmi}
                  </td>
                  <td className="py-3 pr-4 text-emerald-700 dark:text-emerald-300">
                    {entry.bodyFatPct}%
                  </td>
                  <td className="py-3 pr-4 text-zinc-700 dark:text-zinc-300">
                    {entry.targetCalories} kcal
                  </td>
                  <td className="py-3 pr-4">
                    {entry.workoutDone ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 text-[11px] font-medium">
                        Completed
                      </span>
                    ) : (
                      <span className="text-zinc-600 dark:text-zinc-400">
                        Rest
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-zinc-700 dark:text-zinc-300 max-w-xs truncate">
                    {entry.notes || "—"}
                  </td>
                  <td className="py-3 text-right print:hidden">
                    {entries.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        title="Delete entry"
                        aria-label={`Delete check-in from ${formatShortDate(
                          entry.recordedAt
                        )}`}
                        className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-300 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/60 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

"use client";

import { useState } from "react";
import {
  BiometricStats,
  ProgressEntry,
  ProgressSummary,
  UserProfile,
} from "../types/fitness";
import {
  Activity,
  Check,
  Download,
  MessageSquare,
  Plus,
  Printer,
  Target,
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

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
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
  const sorted = [...entries].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
  );

  if (sorted.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
        Log your first check-in to see your trend chart.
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

  const width = 640;
  const height = 210;
  const leftPad = 48;
  const rightPad = 20;
  const topPad = 20;
  const bottomPad = 32;
  const plotW = width - leftPad - rightPad;
  const plotH = height - topPad - bottomPad;

  const getX = (idx: number) => {
    if (sorted.length === 1) return leftPad + plotW / 2;
    return leftPad + (idx / (sorted.length - 1)) * plotW;
  };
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

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-56 select-none"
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
              stroke="#27272a"
              strokeDasharray="4 4"
            />
            <text
              x={leftPad - 8}
              y={tick.y + 4}
              textAnchor="end"
              fill="#71717a"
              fontSize="10"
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
              stroke="#34d399"
              strokeWidth="1.25"
              strokeDasharray="5 4"
            />
            <text
              x={width - rightPad}
              y={targetY - 5}
              textAnchor="end"
              fill="#34d399"
              fontSize="10"
              fontWeight="500"
            >
              Goal: {targetWeightKg} kg
            </text>
          </g>
        )}

        {sorted.length > 1 && (
          <>
            <polygon points={areaPoints} fill="url(#progressAreaGrad)" />
            <polyline
              fill="none"
              stroke="#10b981"
              strokeWidth="2.25"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={points}
            />
          </>
        )}

        {sorted.map((entry, idx) => {
          const cx = getX(idx);
          const cy = getY(Number(entry[metric]));
          const val = entry[metric];
          const showLabel =
            sorted.length <= 7 ||
            idx === 0 ||
            idx === sorted.length - 1 ||
            idx === Math.floor(sorted.length / 2);

          return (
            <g key={entry.id}>
              <circle
                cx={cx}
                cy={cy}
                r="4"
                fill="#09090b"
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
                  textAnchor="middle"
                  fill="#a1a1aa"
                  fontSize="10"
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await onLogCheckIn({
        weightKg: Number(weightKg),
        recordedAt: new Date(`${recordedDate}T12:00:00Z`).toISOString(),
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
    <div className="space-y-5 max-w-5xl mx-auto pb-10">
      {/* Header */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight">
            Progress Report
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Private to {profile.name} · {summary.totalCheckIns} check-ins recorded
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => setShowLogForm(!showLogForm)}
            className="h-9 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Log check-in
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="h-9 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-xs font-medium border border-zinc-700 inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-xs font-medium border border-zinc-700 inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button
            type="button"
            onClick={onAskAIProgress}
            className="h-9 px-3 bg-zinc-950 hover:bg-zinc-800 text-emerald-300 rounded-xl text-xs font-medium border border-zinc-800 inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" /> Coach review
          </button>
        </div>
      </div>

      {/* Log Check-In Form */}
      {showLogForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-zinc-900/90 border border-emerald-500/40 rounded-2xl p-5 space-y-4 print:hidden"
        >
          <h3 className="text-sm font-semibold text-white">Log check-in</h3>

          {formError && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/30 text-xs text-red-200">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="checkin-weight"
                className="block text-xs font-medium text-zinc-300 mb-1"
              >
                Weight (kg)
              </label>
              <input
                id="checkin-weight"
                type="number"
                step="0.1"
                required
                min={25}
                max={350}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-white tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="checkin-date"
                className="block text-xs font-medium text-zinc-300 mb-1"
              >
                Date
              </label>
              <input
                id="checkin-date"
                type="date"
                required
                max={new Date().toISOString().slice(0, 10)}
                value={recordedDate}
                onChange={(e) => setRecordedDate(e.target.value)}
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-white [color-scheme:dark]"
              />
            </div>

            <div>
              <label
                htmlFor="checkin-calories"
                className="block text-xs font-medium text-zinc-300 mb-1"
              >
                Calories (optional)
              </label>
              <input
                id="checkin-calories"
                type="number"
                min={300}
                max={12000}
                placeholder={`${stats.targetCalories}`}
                value={caloriesLogged}
                onChange={(e) => setCaloriesLogged(e.target.value)}
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-white tabular-nums"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={workoutDone}
                  onChange={(e) => setWorkoutDone(e.target.checked)}
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
                Workout completed
              </label>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="checkin-waist"
                className="block text-[11px] font-medium text-zinc-400 mb-1"
              >
                Waist cm (opt.)
              </label>
              <input
                id="checkin-waist"
                type="number"
                step="0.1"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                placeholder="82"
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs text-white tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor="checkin-neck"
                className="block text-[11px] font-medium text-zinc-400 mb-1"
              >
                Neck cm (opt.)
              </label>
              <input
                id="checkin-neck"
                type="number"
                step="0.1"
                value={neckCm}
                onChange={(e) => setNeckCm(e.target.value)}
                placeholder="38"
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs text-white tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor="checkin-hip"
                className="block text-[11px] font-medium text-zinc-400 mb-1"
              >
                Hip cm (opt.)
              </label>
              <input
                id="checkin-hip"
                type="number"
                step="0.1"
                value={hipCm}
                onChange={(e) => setHipCm(e.target.value)}
                placeholder="95"
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs text-white tabular-nums"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="checkin-notes"
              className="block text-xs font-medium text-zinc-300 mb-1"
            >
              Notes
            </label>
            <input
              id="checkin-notes"
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Sleep, energy, training notes..."
              className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLogForm(false)}
              className="h-9 px-4 text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              {submitting ? "Saving..." : "Save check-in"}
            </button>
          </div>
        </form>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <span className="text-xs font-medium text-zinc-400">
            Current weight
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-white">
              {summary.currentWeightKg} kg
            </span>
            <span className="text-xs font-medium text-emerald-400 inline-flex items-center gap-0.5">
              {summary.weightDeltaKg > 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {summary.weightDeltaKg >= 0 ? "+" : ""}
              {summary.weightDeltaKg} kg
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">
            Start {summary.startWeightKg} kg → Target {summary.targetWeightKg} kg
          </p>
        </div>

        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-medium">Goal progress</span>
            <Target className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-white">
            {summary.goalCompletionPct}%
          </div>
          <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden mt-2.5 border border-zinc-800">
            <div
              style={{ width: `${summary.goalCompletionPct}%` }}
              className="h-full bg-emerald-500"
            />
          </div>
          <p className="text-[11px] text-zinc-400 mt-1.5">
            {Math.abs(summary.remainingToGoalKg)} kg remaining
          </p>
        </div>

        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <span className="text-xs font-medium text-zinc-400">Body fat</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-white">
              {stats.bodyFatPct}%
            </span>
            <span className="text-xs font-medium text-zinc-300">
              ({summary.bodyFatDelta >= 0 ? "+" : ""}
              {summary.bodyFatDelta}%)
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">
            Lean {stats.leanBodyMassKg} kg · BMI {summary.bmiDelta >= 0 ? "+" : ""}
            {summary.bmiDelta}
          </p>
        </div>

        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-medium">Workouts logged</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-white">
            {summary.workoutsCompleted}{" "}
            <span className="text-xs font-normal text-zinc-400">
              / {summary.totalCheckIns} entries
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">
            Across saved check-ins
          </p>
        </div>
      </div>

      {/* Trend Chart */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-white">Trend</h3>
            <p className="text-xs text-zinc-400">
              Recorded changes over time
            </p>
          </div>
          <div className="flex flex-wrap gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800 print:hidden">
            {[
              { id: "weightKg", label: "Weight" },
              { id: "bodyFatPct", label: "Body fat" },
              { id: "bmi", label: "BMI" },
              { id: "targetCalories", label: "Calories" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChartMetric(tab.id as ChartMetric)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  chartMetric === tab.id
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <TrendChart
          entries={entries}
          metric={chartMetric}
          targetWeightKg={profile.targetWeightKg}
        />
      </div>

      {/* Check-In History Table */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 overflow-hidden">
        <h3 className="text-sm font-semibold text-white mb-4">
          Check-in history
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs tabular-nums">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 font-medium">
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
            <tbody className="divide-y divide-zinc-800/70">
              {entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-zinc-950/50">
                  <td className="py-3 pr-4 text-zinc-200 whitespace-nowrap font-medium">
                    {formatShortDate(entry.recordedAt)}
                  </td>
                  <td className="py-3 pr-4 text-white font-semibold">
                    {entry.weightKg} kg
                  </td>
                  <td className="py-3 pr-4 text-zinc-300">{entry.bmi}</td>
                  <td className="py-3 pr-4 text-emerald-300">
                    {entry.bodyFatPct}%
                  </td>
                  <td className="py-3 pr-4 text-zinc-300">
                    {entry.targetCalories} kcal
                  </td>
                  <td className="py-3 pr-4">
                    {entry.workoutDone ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 text-[10px] font-medium">
                        Completed
                      </span>
                    ) : (
                      <span className="text-zinc-500">Rest</span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-zinc-400 max-w-xs truncate">
                    {entry.notes || "—"}
                  </td>
                  <td className="py-3 text-right print:hidden">
                    {entries.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        title="Delete entry"
                        className="p-1.5 text-zinc-500 hover:text-red-400 rounded-lg hover:bg-red-950/40 transition cursor-pointer"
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
      </div>
    </div>
  );
}

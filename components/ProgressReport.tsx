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
  CheckCircle2,
  Download,
  Plus,
  Printer,
  Scale,
  Sparkles,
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
      <div className="h-56 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
        Log your first check-in to unlock your trend chart.
      </div>
    );
  }

  const values = sorted.map((e) => Number(e[metric]));
  const allVals =
    metric === "weightKg" ? [...values, targetWeightKg] : values;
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
    return { y: getY(val), label: metric === "targetCalories" ? Math.round(val).toString() : val.toFixed(1) };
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
            <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {yTicks.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={leftPad}
              y1={tick.y}
              x2={width - rightPad}
              y2={tick.y}
              stroke="#1e293b"
              strokeDasharray="4 4"
            />
            <text
              x={leftPad - 8}
              y={tick.y + 4}
              textAnchor="end"
              fill="#64748b"
              fontSize="10"
            >
              {tick.label}
            </text>
          </g>
        ))}

        {/* Target Weight Line */}
        {targetY !== null && (
          <g>
            <line
              x1={leftPad}
              y1={targetY}
              x2={width - rightPad}
              y2={targetY}
              stroke="#10b981"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text
              x={width - rightPad}
              y={targetY - 5}
              textAnchor="end"
              fill="#34d399"
              fontSize="10"
              fontWeight="600"
            >
              Target: {targetWeightKg} kg
            </text>
          </g>
        )}

        {/* Area & Line */}
        {sorted.length > 1 && (
          <>
            <polygon points={areaPoints} fill="url(#progressAreaGrad)" />
            <polyline
              fill="none"
              stroke="#2dd4bf"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={points}
            />
          </>
        )}

        {/* Data points */}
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
                r="4.5"
                fill="#0f172a"
                stroke="#2dd4bf"
                strokeWidth="2.5"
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
                  fill="#94a3b8"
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

  // Check-in form fields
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
    link.download = `${profile.name.toLowerCase().replace(/\s+/g, "_")}_progress_report.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header & Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-400">
            🔒 Private Personal Progress Report
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-0.5">
            {profile.name}&apos;s Transformation & Analytics
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Visible only to your account • {summary.totalCheckIns} saved check-ins
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => setShowLogForm(!showLogForm)}
            className="px-4 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-teal-900/30 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Log Check-In
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print / PDF
          </button>
          <button
            type="button"
            onClick={onAskAIProgress}
            className="px-3.5 py-2.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded-xl text-xs font-semibold border border-indigo-500/30 flex items-center gap-1.5 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> AI Review
          </button>
        </div>
      </div>

      {/* Expandable Log Check-In Form */}
      {showLogForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-900 border border-teal-500/40 rounded-2xl p-6 shadow-xl space-y-4 print:hidden"
        >
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Scale className="w-4 h-4 text-teal-400" /> Record New Progress Check-In
          </h3>

          {formError && (
            <div className="p-3 rounded-xl bg-red-950/70 border border-red-500/40 text-xs text-red-200">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Weight (kg) *
              </label>
              <input
                type="number"
                step="0.1"
                required
                min={25}
                max={350}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Check-In Date
              </label>
              <input
                type="date"
                required
                max={new Date().toISOString().slice(0, 10)}
                value={recordedDate}
                onChange={(e) => setRecordedDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white [color-scheme:dark]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Calories Logged (opt.)
              </label>
              <input
                type="number"
                min={300}
                max={12000}
                placeholder={`Target: ${stats.targetCalories}`}
                value={caloriesLogged}
                onChange={(e) => setCaloriesLogged(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex items-end pb-1.5">
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={workoutDone}
                  onChange={(e) => setWorkoutDone(e.target.checked)}
                  className="w-4 h-4 accent-teal-500 rounded"
                />
                Workout Completed
              </label>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Waist cm (opt.)
              </label>
              <input
                type="number"
                step="0.1"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                placeholder="e.g. 82"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Neck cm (opt.)
              </label>
              <input
                type="number"
                step="0.1"
                value={neckCm}
                onChange={(e) => setNeckCm(e.target.value)}
                placeholder="e.g. 38"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Hip cm (opt.)
              </label>
              <input
                type="number"
                step="0.1"
                value={hipCm}
                onChange={(e) => setHipCm(e.target.value)}
                placeholder="e.g. 95"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Progress Notes (energy, strength PRs, diet adherence)
            </label>
            <input
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Hit bench press PR, stayed within calorie target..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLogForm(false)}
              className="px-4 py-2 text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? "Saving..." : "Save Check-In"}
            </button>
          </div>
        </form>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">
            Weight Journey
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-white">
              {summary.currentWeightKg} kg
            </span>
            <span
              className={`text-xs font-bold flex items-center gap-0.5 ${
                summary.weightDeltaKg <= 0 ? "text-emerald-400" : "text-teal-400"
              }`}
            >
              {summary.weightDeltaKg > 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {summary.weightDeltaKg >= 0 ? "+" : ""}
              {summary.weightDeltaKg} kg
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Started at {summary.startWeightKg} kg → Target {summary.targetWeightKg} kg
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase">
              Goal Progress
            </span>
            <Target className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white">
            {summary.goalCompletionPct}%
          </div>
          <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden mt-2 border border-slate-800">
            <div
              style={{ width: `${summary.goalCompletionPct}%` }}
              className="h-full bg-gradient-to-r from-teal-500 to-emerald-400"
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5">
            {Math.abs(summary.remainingToGoalKg)} kg remaining to target
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">
            Body Fat % Change
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-white">
              {stats.bodyFatPct}%
            </span>
            <span className="text-xs font-bold text-teal-400">
              ({summary.bodyFatDelta >= 0 ? "+" : ""}
              {summary.bodyFatDelta}%)
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Lean mass: {stats.leanBodyMassKg} kg • BMI Δ {summary.bmiDelta >= 0 ? "+" : ""}
            {summary.bmiDelta}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase">
              Consistency
            </span>
            <Activity className="w-4 h-4 text-teal-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white">
            {summary.workoutsCompleted}{" "}
            <span className="text-xs font-normal text-slate-400">
              / {summary.totalCheckIns} check-ins
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Workouts logged across tracked sessions
          </p>
        </div>
      </div>

      {/* Interactive Trend Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              📈 Longitudinal Trend
            </h3>
            <p className="text-xs text-slate-400">
              Visualizing your personal metrics over time
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 print:hidden">
            {[
              { id: "weightKg", label: "Weight (kg)" },
              { id: "bodyFatPct", label: "Body Fat %" },
              { id: "bmi", label: "BMI" },
              { id: "targetCalories", label: "Target kcal" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChartMetric(tab.id as ChartMetric)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  chartMetric === tab.id
                    ? "bg-teal-600 text-white"
                    : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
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
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg overflow-hidden">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
          🗓️ Check-In History Log
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">Weight</th>
                <th className="py-2.5 pr-4">BMI</th>
                <th className="py-2.5 pr-4">Body Fat</th>
                <th className="py-2.5 pr-4">Target kcal</th>
                <th className="py-2.5 pr-4">Workout</th>
                <th className="py-2.5 pr-4">Notes</th>
                <th className="py-2.5 text-right print:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-950/50">
                  <td className="py-3 pr-4 text-slate-200 whitespace-nowrap font-medium">
                    {formatShortDate(entry.recordedAt)}
                  </td>
                  <td className="py-3 pr-4 text-white font-bold">
                    {entry.weightKg} kg
                  </td>
                  <td className="py-3 pr-4 text-slate-300">{entry.bmi}</td>
                  <td className="py-3 pr-4 text-teal-300">
                    {entry.bodyFatPct}%
                  </td>
                  <td className="py-3 pr-4 text-slate-300">
                    {entry.targetCalories} kcal
                  </td>
                  <td className="py-3 pr-4">
                    {entry.workoutDone ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                        Done
                      </span>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-slate-400 max-w-xs truncate">
                    {entry.notes || "—"}
                  </td>
                  <td className="py-3 text-right print:hidden">
                    {entries.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        title="Delete entry"
                        className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg hover:bg-red-950/40 transition cursor-pointer"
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

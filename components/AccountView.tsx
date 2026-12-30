"use client";

import { useState } from "react";
import {
  BiometricStats,
  ProgressSummary,
  UserProfile,
} from "../types/fitness";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { StatTile } from "./ui/StatTile";
import { useTheme } from "./ThemeProvider";
import {
  Activity,
  Edit3,
  Flame,
  LogOut,
  Moon,
  Percent,
  Phone,
  Sun,
  Trash2,
  Zap,
} from "lucide-react";

interface AccountViewProps {
  profile: UserProfile;
  stats: BiometricStats;
  summary: ProgressSummary;
  onEditProfile: () => void;
  onLogout: () => Promise<void>;
  onDeleteAccount: (password: string) => Promise<void>;
}

export default function AccountView({
  profile,
  stats,
  summary,
  onEditProfile,
  onLogout,
  onDeleteAccount,
}: AccountViewProps) {
  const { theme, toggleTheme } = useTheme();
  const [showDeleteForm, setShowDeleteForm] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const bodyFatMethodLabel =
    stats.bodyFatMethod === "navy" ? "U.S. Navy" : "Estimated from BMI";

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);
    setDeleting(true);
    try {
      await onDeleteAccount(deletePassword);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete account."
      );
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full pb-4">
      {/* Account Summary with Studio Banner Backdrop */}
      <Card padding="none" className="relative overflow-hidden">
        <img
          src="/images/coach-studio.jpg"
          alt=""
          className="hidden dark:block absolute inset-y-0 right-0 w-full md:w-1/2 h-full object-cover opacity-35"
        />
        <div className="relative z-10 p-6 bg-gradient-to-r from-white via-white/95 to-emerald-50/70 dark:from-zinc-900 dark:via-zinc-900/95 dark:to-emerald-950/45">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2">
                <h2 className="text-xl font-semibold text-zinc-900 dark:text-white tracking-tight">
                  Account &amp; Profile
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  {stats.adaptivePhase}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Your profile, calibrated targets, and check-in history sync across every device you sign into.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={onEditProfile}>
              <Edit3 className="w-3.5 h-3.5" /> Edit profile
            </Button>
          </div>

          <div className="mt-6 bg-zinc-50/90 dark:bg-[#09090b]/85 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-emerald-600 flex items-center justify-center text-white text-base font-bold flex-shrink-0">
              {profile.name.charAt(0).toUpperCase()}
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                {profile.name}
              </div>
              <div className="text-xs text-zinc-700 dark:text-zinc-300 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  {profile.phoneNumber}
                </span>
                {profile.username && (
                  <span className="text-zinc-600 dark:text-zinc-400 font-mono">
                    · @{profile.username}
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                {profile.gender === "male" ? "Male" : "Female"} · {profile.age}{" "}
                yrs (DOB {profile.dateOfBirth}) · {profile.heightCm} cm ·{" "}
                {profile.weightKg} kg → Target {profile.targetWeightKg} kg
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Current Snapshot as StatTiles */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-white px-1">
          Current snapshot
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatTile
            label="BMI"
            value={stats.bmi}
            icon={<Activity className="w-4 h-4" />}
            subtext={stats.bmiCategory}
          />

          <StatTile
            label="Body fat"
            value={`${stats.bodyFatPct}%`}
            icon={<Percent className="w-4 h-4" />}
            subtext={bodyFatMethodLabel}
          />

          <StatTile
            label="Resting BMR"
            value={stats.bmr}
            unit="kcal"
            icon={<Flame className="w-4 h-4" />}
            subtext="Mifflin-St Jeor equation"
          />

          <StatTile
            label="Maintenance (TDEE)"
            value={stats.tdee}
            unit="kcal"
            icon={<Zap className="w-4 h-4" />}
            subtext={`Activity multiplier ${stats.activityMultiplier}x`}
          />

          <StatTile
            label="Daily target"
            value={stats.targetCalories}
            unit="kcal"
            subtext={`Protein ${stats.macros.proteinGrams} g/day`}
          />

          <StatTile
            label="Saved check-ins"
            value={summary.totalCheckIns}
            unit={summary.totalCheckIns === 1 ? "entry" : "entries"}
            subtext={`${summary.workoutsCompleted} ${
              summary.workoutsCompleted === 1 ? "workout" : "workouts"
            } logged`}
          />
        </div>
      </div>

      {/* Appearance, Session & Account Controls */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Appearance
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
              Currently using {theme === "dark" ? "Dark mode" : "Light mode"}.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={toggleTheme}>
            {theme === "dark" ? (
              <>
                <Sun className="w-3.5 h-3.5" /> Switch to light
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" /> Switch to dark
              </>
            )}
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Sign out
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
              Ends your session on this browser. Your saved progress remains safe in the cloud.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={onLogout}>
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </Button>
        </div>

        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-red-700 dark:text-red-300">
                Delete account
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                Permanently deletes your profile, progress logs, and chat history.
              </p>
            </div>
            {!showDeleteForm && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setShowDeleteForm(true)}
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete account
              </Button>
            )}
          </div>

          {showDeleteForm && (
            <form
              onSubmit={handleDelete}
              className="bg-zinc-50 dark:bg-[#09090b] border border-red-200 dark:border-red-900/60 rounded-xl p-4 space-y-3"
            >
              {deleteError && (
                <p role="alert" className="text-xs text-red-700 dark:text-red-300">
                  {deleteError}
                </p>
              )}
              <Input
                id="delete-account-password"
                label="Confirm your password to permanently delete your account"
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter your password"
              />
              <div className="flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowDeleteForm(false);
                    setDeletePassword("");
                    setDeleteError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  size="sm"
                  disabled={deleting}
                >
                  {deleting ? "Deleting..." : "Confirm delete"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </Card>
    </div>
  );
}

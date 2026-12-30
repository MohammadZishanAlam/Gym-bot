"use client";

import { useEffect, useState } from "react";
import {
  ActivityLevel,
  DietaryPreference,
  FitnessGoal,
  Gender,
  UserProfile,
} from "../types/fitness";
import { X } from "lucide-react";

export interface EditProfileInput {
  username: string | null;
  name: string;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  fitnessGoal: FitnessGoal;
  dietaryPreference: DietaryPreference;
  neckCm: number | null;
  waistCm: number | null;
  hipCm: number | null;
}

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingProfile: UserProfile;
  onSave: (updates: EditProfileInput) => Promise<void>;
}

const GOALS: { id: FitnessGoal; label: string }[] = [
  { id: "fat_loss", label: "Fat loss" },
  { id: "muscle_gain", label: "Muscle" },
  { id: "maintenance", label: "Maintain" },
  { id: "endurance", label: "Endurance" },
];

export default function EditProfileModal({
  isOpen,
  onClose,
  existingProfile,
  onSave,
}: EditProfileModalProps) {
  const [name, setName] = useState(existingProfile.name);
  const [username, setUsername] = useState(existingProfile.username || "");
  const [gender, setGender] = useState<Gender>(existingProfile.gender);
  const [heightCm, setHeightCm] = useState(String(existingProfile.heightCm));
  const [weightKg, setWeightKg] = useState(String(existingProfile.weightKg));
  const [targetWeightKg, setTargetWeightKg] = useState(
    String(existingProfile.targetWeightKg)
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    existingProfile.activityLevel
  );
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>(
    existingProfile.fitnessGoal
  );
  const [dietaryPreference, setDietaryPreference] =
    useState<DietaryPreference>(existingProfile.dietaryPreference);
  const [neckCm, setNeckCm] = useState(
    existingProfile.neckCm ? String(existingProfile.neckCm) : ""
  );
  const [waistCm, setWaistCm] = useState(
    existingProfile.waistCm ? String(existingProfile.waistCm) : ""
  );
  const [hipCm, setHipCm] = useState(
    existingProfile.hipCm ? String(existingProfile.hipCm) : ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName(existingProfile.name);
      setUsername(existingProfile.username || "");
      setGender(existingProfile.gender);
      setHeightCm(String(existingProfile.heightCm));
      setWeightKg(String(existingProfile.weightKg));
      setTargetWeightKg(String(existingProfile.targetWeightKg));
      setActivityLevel(existingProfile.activityLevel);
      setFitnessGoal(existingProfile.fitnessGoal);
      setDietaryPreference(existingProfile.dietaryPreference);
      setNeckCm(existingProfile.neckCm ? String(existingProfile.neckCm) : "");
      setWaistCm(
        existingProfile.waistCm ? String(existingProfile.waistCm) : ""
      );
      setHipCm(existingProfile.hipCm ? String(existingProfile.hipCm) : "");
      setError(null);
    }
  }, [isOpen, existingProfile]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSave({
        username: username.trim() || null,
        name: name.trim(),
        gender,
        heightCm: Number(heightCm),
        weightKg: Number(weightKg),
        targetWeightKg: Number(targetWeightKg),
        activityLevel,
        fitnessGoal,
        dietaryPreference,
        neckCm: neckCm ? Number(neckCm) : null,
        waistCm: waistCm ? Number(waistCm) : null,
        hipCm: hipCm ? Number(hipCm) : null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg p-5 sm:p-6 shadow-2xl text-zinc-100 my-6">
        <div className="flex items-center justify-between pb-3.5 border-b border-zinc-800">
          <div>
            <h2 className="text-base font-semibold text-white">Edit profile</h2>
            <p className="text-xs text-zinc-400">
              Weight or measurement changes are logged to your Progress report.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-950/60 border border-red-500/30 text-xs text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-name"
                className="block text-xs font-medium text-zinc-300 mb-1"
              >
                Full name
              </label>
              <input
                id="edit-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="edit-username"
                className="block text-xs font-medium text-zinc-300 mb-1"
              >
                Username
              </label>
              <input
                id="edit-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="zishan_fit"
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-zinc-400">
            <div>
              Phone: <span className="text-zinc-200 font-medium">{existingProfile.phoneNumber}</span>
            </div>
            <div>
              DOB: <span className="text-zinc-200 font-medium">{existingProfile.dateOfBirth}</span> ({existingProfile.age} yrs)
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-1">
              Sex
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setGender("male")}
                className={`h-9 rounded-xl border text-xs font-medium transition cursor-pointer ${
                  gender === "male"
                    ? "bg-emerald-500/15 border-emerald-500/70 text-emerald-300"
                    : "bg-zinc-950 border-zinc-800 text-zinc-400"
                }`}
              >
                Male
              </button>
              <button
                type="button"
                onClick={() => setGender("female")}
                className={`h-9 rounded-xl border text-xs font-medium transition cursor-pointer ${
                  gender === "female"
                    ? "bg-emerald-500/15 border-emerald-500/70 text-emerald-300"
                    : "bg-zinc-950 border-zinc-800 text-zinc-400"
                }`}
              >
                Female
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label
                htmlFor="edit-height"
                className="block text-xs font-medium text-zinc-300 mb-1"
              >
                Height (cm)
              </label>
              <input
                id="edit-height"
                type="number"
                required
                min={100}
                max={250}
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-white tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor="edit-weight"
                className="block text-xs font-medium text-zinc-300 mb-1"
              >
                Weight (kg)
              </label>
              <input
                id="edit-weight"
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
                htmlFor="edit-target"
                className="block text-xs font-medium text-zinc-300 mb-1"
              >
                Target (kg)
              </label>
              <input
                id="edit-target"
                type="number"
                step="0.1"
                required
                min={25}
                max={350}
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(e.target.value)}
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-white tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label
                htmlFor="edit-neck"
                className="block text-[11px] font-medium text-zinc-400 mb-1"
              >
                Neck (cm)
              </label>
              <input
                id="edit-neck"
                type="number"
                step="0.1"
                value={neckCm}
                onChange={(e) => setNeckCm(e.target.value)}
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs text-white tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor="edit-waist"
                className="block text-[11px] font-medium text-zinc-400 mb-1"
              >
                Waist (cm)
              </label>
              <input
                id="edit-waist"
                type="number"
                step="0.1"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs text-white tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor="edit-hip"
                className="block text-[11px] font-medium text-zinc-400 mb-1"
              >
                Hip (cm)
              </label>
              <input
                id="edit-hip"
                type="number"
                step="0.1"
                value={hipCm}
                onChange={(e) => setHipCm(e.target.value)}
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs text-white tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-activity"
                className="block text-xs font-medium text-zinc-300 mb-1"
              >
                Activity level
              </label>
              <select
                id="edit-activity"
                value={activityLevel}
                onChange={(e) =>
                  setActivityLevel(e.target.value as ActivityLevel)
                }
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 text-xs text-white"
              >
                <option value="sedentary">Sedentary</option>
                <option value="light">Light (1-3 days/wk)</option>
                <option value="moderate">Moderate (3-5 days/wk)</option>
                <option value="active">Very active (6-7 days/wk)</option>
                <option value="very_active">Athlete (2x/day)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-diet"
                className="block text-xs font-medium text-zinc-300 mb-1"
              >
                Diet
              </label>
              <select
                id="edit-diet"
                value={dietaryPreference}
                onChange={(e) =>
                  setDietaryPreference(e.target.value as DietaryPreference)
                }
                className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 text-xs text-white"
              >
                <option value="non_veg">Standard / Non-veg</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="keto">Keto / Low-carb</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-1">
              Primary goal
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {GOALS.map((g) => (
                <button
                  type="button"
                  key={g.id}
                  onClick={() => setFitnessGoal(g.id)}
                  className={`h-9 px-2 rounded-xl border text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                    fitnessGoal === g.id
                      ? "bg-emerald-500/15 border-emerald-500/70 text-emerald-300"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium rounded-xl text-sm transition cursor-pointer"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        </form>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import {
  ActivityLevel,
  DietaryPreference,
  FitnessGoal,
  Gender,
  UserProfile,
} from "../types/fitness";
import {
  Activity,
  CheckCircle2,
  Dumbbell,
  Target,
  User,
  X,
} from "lucide-react";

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
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl p-6 sm:p-8 shadow-2xl text-slate-100 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-teal-500/20 text-teal-400 rounded-xl border border-teal-500/30">
              <Dumbbell className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                ✏️ Edit Personal Fitness Profile
              </h2>
              <p className="text-xs text-slate-400">
                Updating weight or measurements automatically logs a new progress snapshot.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-950/70 border border-red-500/40 text-xs text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-teal-400" /> Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Username (Login Alias)
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. zishan_fit"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-slate-400">
            <div>
              Phone: <strong className="text-slate-200">{existingProfile.phoneNumber}</strong>
            </div>
            <div>
              Birthdate PIN: <strong className="text-slate-200">{existingProfile.dateOfBirth}</strong> ({existingProfile.age} yrs)
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Biological Gender
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setGender("male")}
                className={`py-2.5 rounded-xl border text-sm font-medium transition cursor-pointer ${
                  gender === "male"
                    ? "bg-teal-600/20 border-teal-500 text-teal-300"
                    : "bg-slate-950 border-slate-800 text-slate-400"
                }`}
              >
                👨 Male
              </button>
              <button
                type="button"
                onClick={() => setGender("female")}
                className={`py-2.5 rounded-xl border text-sm font-medium transition cursor-pointer ${
                  gender === "female"
                    ? "bg-teal-600/20 border-teal-500 text-teal-300"
                    : "bg-slate-950 border-slate-800 text-slate-400"
                }`}
              >
                👩 Female
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Height (cm)
              </label>
              <input
                type="number"
                required
                min={100}
                max={250}
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Weight (kg)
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
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Target (kg)
              </label>
              <input
                type="number"
                step="0.1"
                required
                min={25}
                max={350}
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Neck (cm, opt.)
              </label>
              <input
                type="number"
                step="0.1"
                value={neckCm}
                onChange={(e) => setNeckCm(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Waist (cm, opt.)
              </label>
              <input
                type="number"
                step="0.1"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Hip (cm, opt.)
              </label>
              <input
                type="number"
                step="0.1"
                value={hipCm}
                onChange={(e) => setHipCm(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-teal-400" /> Activity Level
            </label>
            <select
              value={activityLevel}
              onChange={(e) =>
                setActivityLevel(e.target.value as ActivityLevel)
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white"
            >
              <option value="sedentary">Sedentary (Desk job, little exercise)</option>
              <option value="light">Light Activity (1-3 days/week)</option>
              <option value="moderate">Moderate Activity (3-5 days/week)</option>
              <option value="active">Very Active (6-7 days/week)</option>
              <option value="very_active">Athlete / 2x Training</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-teal-400" /> Fitness Goal
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: "muscle_gain", label: "💪 Muscle Gain" },
                { id: "fat_loss", label: "🔥 Fat Loss" },
                { id: "maintenance", label: "⚖️ Maintain" },
                { id: "endurance", label: "🏃 Endurance" },
              ].map((g) => (
                <button
                  type="button"
                  key={g.id}
                  onClick={() => setFitnessGoal(g.id as FitnessGoal)}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                    fitnessGoal === g.id
                      ? "bg-teal-600/20 border-teal-500 text-white"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Dietary Preference
            </label>
            <select
              value={dietaryPreference}
              onChange={(e) =>
                setDietaryPreference(e.target.value as DietaryPreference)
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white"
            >
              <option value="non_veg">🍗 Non-Vegetarian / Balanced</option>
              <option value="vegetarian">🥗 Vegetarian</option>
              <option value="vegan">🌱 Pure Vegan</option>
              <option value="keto">🥩 Keto / Low-Carb</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-teal-900/30 flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? "Saving Changes..." : "Save & Recalculate"}
          </button>
        </form>
      </div>
    </div>
  );
}

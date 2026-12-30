"use client";

import { useEffect, useState } from "react";
import {
  ActivityLevel,
  DietaryPreference,
  FitnessGoal,
  Gender,
  UserProfile,
} from "../types/fitness";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input, Select } from "./ui/Input";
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm overflow-y-auto"
    >
      <Card padding="md" className="w-full max-w-lg shadow-2xl my-6">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h2
              id="edit-profile-title"
              className="text-base font-semibold text-zinc-900 dark:text-white"
            >
              Edit profile
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
              Weight or measurement changes are logged to your Progress report.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/40 text-xs text-red-700 dark:text-red-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="edit-name"
              label="Full name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <Input
              id="edit-username"
              label="Username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="zishan_fit"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-zinc-600 dark:text-zinc-400 tabular-nums">
            <div>
              Phone:{" "}
              <span className="text-zinc-900 dark:text-zinc-200 font-medium">
                {existingProfile.phoneNumber}
              </span>
            </div>
            <div>
              DOB:{" "}
              <span className="text-zinc-900 dark:text-zinc-200 font-medium">
                {existingProfile.dateOfBirth}
              </span>{" "}
              ({existingProfile.age} yrs)
            </div>
          </div>

          <div className="space-y-1">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-200">
              Sex
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setGender("male")}
                className={`h-10 rounded-xl border text-xs font-medium transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  gender === "male"
                    ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-600 dark:border-emerald-500 text-emerald-700 dark:text-emerald-300"
                    : "bg-white dark:bg-[#09090b] border-zinc-300 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                }`}
              >
                Male
              </button>
              <button
                type="button"
                onClick={() => setGender("female")}
                className={`h-10 rounded-xl border text-xs font-medium transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  gender === "female"
                    ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-600 dark:border-emerald-500 text-emerald-700 dark:text-emerald-300"
                    : "bg-white dark:bg-[#09090b] border-zinc-300 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                }`}
              >
                Female
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Input
              id="edit-height"
              label="Height (cm)"
              type="number"
              required
              min={100}
              max={250}
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="tabular-nums"
            />
            <Input
              id="edit-weight"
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
              id="edit-target"
              label="Target (kg)"
              type="number"
              step="0.1"
              required
              min={25}
              max={350}
              value={targetWeightKg}
              onChange={(e) => setTargetWeightKg(e.target.value)}
              className="tabular-nums"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Input
              id="edit-neck"
              label="Neck (cm)"
              type="number"
              step="0.1"
              value={neckCm}
              onChange={(e) => setNeckCm(e.target.value)}
              className="tabular-nums"
            />
            <Input
              id="edit-waist"
              label="Waist (cm)"
              type="number"
              step="0.1"
              value={waistCm}
              onChange={(e) => setWaistCm(e.target.value)}
              className="tabular-nums"
            />
            <Input
              id="edit-hip"
              label="Hip (cm)"
              type="number"
              step="0.1"
              value={hipCm}
              onChange={(e) => setHipCm(e.target.value)}
              className="tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              id="edit-activity"
              label="Activity level"
              value={activityLevel}
              onChange={(e) =>
                setActivityLevel(e.target.value as ActivityLevel)
              }
            >
              <option value="sedentary">Sedentary</option>
              <option value="light">Light (1-3 days/wk)</option>
              <option value="moderate">Moderate (3-5 days/wk)</option>
              <option value="active">Very active (6-7 days/wk)</option>
              <option value="very_active">Athlete (2x/day)</option>
            </Select>

            <Select
              id="edit-diet"
              label="Diet"
              value={dietaryPreference}
              onChange={(e) =>
                setDietaryPreference(e.target.value as DietaryPreference)
              }
            >
              <option value="non_veg">Standard / Non-veg</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="keto">Keto / Low-carb</option>
            </Select>
          </div>

          <div className="space-y-1">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-200">
              Primary goal
            </span>
            <div className="grid grid-cols-4 gap-2">
              {GOALS.map((g) => (
                <button
                  type="button"
                  key={g.id}
                  onClick={() => setFitnessGoal(g.id)}
                  className={`h-10 px-2 rounded-xl border text-xs font-medium whitespace-nowrap transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    fitnessGoal === g.id
                      ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-600 dark:border-emerald-500 text-emerald-700 dark:text-emerald-300"
                      : "bg-white dark:bg-[#09090b] border-zinc-300 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <Button type="submit" fullWidth disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </form>
      </Card>
    </div>
  );
}

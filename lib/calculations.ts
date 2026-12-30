import {
  ActivityLevel,
  BiometricStats,
  FitnessGoal,
  Gender,
  ProgressEntry,
  ProgressSummary,
  UserProfile,
} from "../types/fitness";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/**
 * Computes current age in whole years from YYYY-MM-DD date of birth.
 */
export function calculateAgeFromDob(dateOfBirth: string): number {
  const dob = new Date(`${dateOfBirth}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return 25;

  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - dob.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < dob.getUTCDate())
  ) {
    age--;
  }
  return clamp(age, 12, 100);
}

/**
 * Calculates Body Fat % using U.S. Navy circumference equations when measurements
 * are supplied, or falls back to the Deurenberg BMI/Age/Gender formula.
 */
export function calculateBodyFatPct(params: {
  gender: Gender;
  age: number;
  heightCm: number;
  bmi: number;
  neckCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
}): { bodyFatPct: number; bodyFatMethod: "navy" | "deurenberg" } {
  const { gender, age, heightCm, bmi, neckCm, waistCm, hipCm } = params;

  if (
    gender === "male" &&
    neckCm &&
    waistCm &&
    waistCm > neckCm &&
    heightCm > 0
  ) {
    const raw =
      495 /
        (1.0324 -
          0.19077 * Math.log10(waistCm - neckCm) +
          0.15456 * Math.log10(heightCm)) -
      450;
    if (Number.isFinite(raw)) {
      return {
        bodyFatPct: round1(clamp(raw, 3, 65)),
        bodyFatMethod: "navy",
      };
    }
  }

  if (
    gender === "female" &&
    neckCm &&
    waistCm &&
    hipCm &&
    waistCm + hipCm > neckCm &&
    heightCm > 0
  ) {
    const raw =
      495 /
        (1.29579 -
          0.35004 * Math.log10(waistCm + hipCm - neckCm) +
          0.221 * Math.log10(heightCm)) -
      450;
    if (Number.isFinite(raw)) {
      return {
        bodyFatPct: round1(clamp(raw, 5, 65)),
        bodyFatMethod: "navy",
      };
    }
  }

  // Deurenberg equation fallback
  const sexFactor = gender === "male" ? 1 : 0;
  const deurenberg = 1.2 * bmi + 0.23 * age - 10.8 * sexFactor - 5.4;
  return {
    bodyFatPct: round1(clamp(deurenberg, 4, 65)),
    bodyFatMethod: "deurenberg",
  };
}

export interface BiometricInput {
  dateOfBirth: string;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  fitnessGoal: FitnessGoal;
  neckCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
}

export function calculateBiometrics(profile: BiometricInput): BiometricStats {
  const {
    dateOfBirth,
    gender,
    heightCm,
    weightKg,
    activityLevel,
    fitnessGoal,
    neckCm,
    waistCm,
    hipCm,
  } = profile;

  const age = calculateAgeFromDob(dateOfBirth);

  // 1. BMI
  const heightMeters = heightCm / 100;
  const bmi = round1(weightKg / (heightMeters * heightMeters));

  let bmiCategory: BiometricStats["bmiCategory"] = "Normal weight";
  if (bmi < 18.5) bmiCategory = "Underweight";
  else if (bmi < 25) bmiCategory = "Normal weight";
  else if (bmi < 30) bmiCategory = "Overweight";
  else bmiCategory = "Obesity";

  // 2. Body Fat % & Body Composition
  const { bodyFatPct, bodyFatMethod } = calculateBodyFatPct({
    gender,
    age,
    heightCm,
    bmi,
    neckCm,
    waistCm,
    hipCm,
  });
  const fatMassKg = round1((weightKg * bodyFatPct) / 100);
  const leanBodyMassKg = round1(weightKg - fatMassKg);

  // 3. BMR (Mifflin-St Jeor Equation)
  let bmrRaw = 10 * weightKg + 6.25 * heightCm - 5 * age;
  bmrRaw += gender === "male" ? 5 : -161;
  const bmr = Math.round(bmrRaw);

  // 4. TDEE
  const multiplier = ACTIVITY_MULTIPLIERS[activityLevel] || 1.375;
  const tdee = Math.round(bmr * multiplier);

  // 5. Target Calories
  let targetCalories = tdee;
  if (fitnessGoal === "fat_loss") {
    targetCalories = Math.max(1200, Math.round(tdee - 450));
  } else if (fitnessGoal === "muscle_gain") {
    targetCalories = Math.round(tdee + 300);
  } else if (fitnessGoal === "endurance") {
    targetCalories = Math.round(tdee + 150);
  }

  // 6. Macronutrient Split
  let proteinFactor = 2.0;
  if (fitnessGoal === "muscle_gain") proteinFactor = 2.2;
  else if (fitnessGoal === "fat_loss") proteinFactor = 2.0;
  else if (fitnessGoal === "maintenance") proteinFactor = 1.8;

  const proteinGrams = Math.round(weightKg * proteinFactor);
  const proteinKcal = proteinGrams * 4;

  const fatsKcal = Math.round(targetCalories * 0.25);
  const fatsGrams = Math.round(fatsKcal / 9);

  const remainingKcal = Math.max(0, targetCalories - (proteinKcal + fatsKcal));
  const carbsGrams = Math.round(remainingKcal / 4);
  const carbsKcal = carbsGrams * 4;

  // 7. Water Target (Liters)
  let waterLiters = round1(
    weightKg * 0.035 + (activityLevel !== "sedentary" ? 0.6 : 0.2)
  );
  waterLiters = Math.max(2.0, waterLiters);

  // 8. Ideal Weight Range (BMI 18.5 - 24.9)
  const minIdeal = round1(18.5 * heightMeters * heightMeters);
  const maxIdeal = round1(24.9 * heightMeters * heightMeters);

  return {
    bmi,
    bmiCategory,
    bodyFatPct,
    bodyFatMethod,
    leanBodyMassKg,
    fatMassKg,
    bmr,
    tdee,
    targetCalories,
    macros: {
      proteinGrams,
      proteinKcal,
      carbsGrams,
      carbsKcal,
      fatsGrams,
      fatsKcal,
    },
    waterLiters,
    idealWeightRange: {
      min: minIdeal,
      max: maxIdeal,
    },
  };
}

/**
 * Computes longitudinal progress metrics from chronological check-in entries.
 */
export function buildProgressSummary(
  profile: UserProfile,
  entries: ProgressEntry[]
): ProgressSummary {
  const sorted = [...entries].sort(
    (a, b) =>
      new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
  );

  const first = sorted[0];
  const latest = sorted[sorted.length - 1];

  const startWeightKg = first ? first.weightKg : profile.startingWeightKg;
  const currentWeightKg = latest ? latest.weightKg : profile.weightKg;
  const targetWeightKg = profile.targetWeightKg;

  const weightDeltaKg = round1(currentWeightKg - startWeightKg);
  const remainingToGoalKg = round1(targetWeightKg - currentWeightKg);

  let goalCompletionPct = 100;
  if (Math.abs(targetWeightKg - startWeightKg) >= 0.1) {
    const rawPct =
      ((currentWeightKg - startWeightKg) / (targetWeightKg - startWeightKg)) *
      100;
    goalCompletionPct = Math.round(clamp(rawPct, 0, 100));
  }

  const bmiDelta = first && latest ? round1(latest.bmi - first.bmi) : 0;
  const bodyFatDelta =
    first && latest ? round1(latest.bodyFatPct - first.bodyFatPct) : 0;

  const workoutsCompleted = sorted.filter((e) => e.workoutDone).length;

  return {
    startWeightKg,
    currentWeightKg,
    targetWeightKg,
    weightDeltaKg,
    remainingToGoalKg,
    goalCompletionPct,
    bmiDelta,
    bodyFatDelta,
    totalCheckIns: sorted.length,
    workoutsCompleted,
    latestCheckInAt: latest ? latest.recordedAt : null,
  };
}

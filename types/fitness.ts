export type Gender = "male" | "female";

export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";

export type FitnessGoal =
  | "fat_loss"
  | "muscle_gain"
  | "maintenance"
  | "endurance";

export type DietaryPreference =
  | "non_veg"
  | "vegetarian"
  | "vegan"
  | "keto";

export interface UserAccount {
  id: string;
  phoneNumber: string;
  username: string | null;
  createdAt: string;
}

export interface UserProfile {
  userId: string;
  phoneNumber: string;
  username: string | null;
  name: string;
  dateOfBirth: string; // YYYY-MM-DD
  age: number;         // Dynamically computed from dateOfBirth
  gender: Gender;
  heightCm: number;
  startingWeightKg: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  fitnessGoal: FitnessGoal;
  dietaryPreference: DietaryPreference;
  neckCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
  updatedAt: string;
}

export type AdaptivePhase =
  | "Fat Loss"
  | "Final Taper"
  | "Lean Build"
  | "Maintenance"
  | "Endurance Fuel";

export interface BiometricStats {
  bmi: number;
  bmiCategory: "Underweight" | "Normal weight" | "Overweight" | "Obesity";
  bodyFatPct: number;
  bodyFatMethod: "navy" | "deurenberg";
  leanBodyMassKg: number;
  fatMassKg: number;
  bmr: number;
  tdee: number;
  activityMultiplier: number;
  targetCalories: number;
  adaptivePhase: AdaptivePhase;
  adaptiveReason: string;
  macros: {
    proteinGrams: number;
    proteinKcal: number;
    carbsGrams: number;
    carbsKcal: number;
    fatsGrams: number;
    fatsKcal: number;
  };
  waterLiters: number;
  idealWeightRange: {
    min: number;
    max: number;
  };
}

export interface ProgressEntry {
  id: string;
  userId: string;
  recordedAt: string;
  weightKg: number;
  bmi: number;
  bodyFatPct: number;
  bmr: number;
  tdee: number;
  targetCalories: number;
  neckCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
  caloriesLogged?: number | null;
  workoutDone: boolean;
  notes?: string | null;
}

export interface ProgressSummary {
  startWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  weightDeltaKg: number;
  remainingToGoalKg: number;
  goalCompletionPct: number;
  bmiDelta: number;
  bodyFatDelta: number;
  totalCheckIns: number;
  workoutsCompleted: number;
  latestCheckInAt: string | null;
}

export interface ChatMessage {
  id?: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
}

export interface UserSessionPayload {
  profile: UserProfile;
  stats: BiometricStats;
  progressLogs: ProgressEntry[];
  progressSummary: ProgressSummary;
  chatMessages: ChatMessage[];
  requiresPasswordSetup?: boolean;
}

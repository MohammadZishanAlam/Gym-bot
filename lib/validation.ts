import {
  ActivityLevel,
  DietaryPreference,
  FitnessGoal,
  Gender,
} from "../types/fitness";

const VALID_GENDERS: Gender[] = ["male", "female"];
const VALID_ACTIVITIES: ActivityLevel[] = [
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
];
const VALID_GOALS: FitnessGoal[] = [
  "fat_loss",
  "muscle_gain",
  "maintenance",
  "endurance",
];
const VALID_DIETS: DietaryPreference[] = [
  "non_veg",
  "vegetarian",
  "vegan",
  "keto",
];

/**
 * Normalizes a phone number into digits with optional leading '+' (E.164-like).
 * Rejects numbers outside 10-15 digits.
 */
export function normalizePhoneNumber(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");

  if (digits.length < 10 || digits.length > 15) {
    return null;
  }

  return hasPlus ? `+${digits}` : digits;
}

/**
 * Expands login phone input into candidate stored phone strings so users who
 * registered with a +91 prefix can sign in with or without typing "+91".
 */
export function expandPhoneCandidates(raw: unknown): string[] {
  const normalized = normalizePhoneNumber(raw);
  if (!normalized) return [];

  const candidates = new Set<string>([normalized]);
  const digits = normalized.replace(/\D/g, "");

  if (!normalized.startsWith("+")) {
    candidates.add(`+${digits}`);
    if (digits.length === 10) {
      candidates.add(`+91${digits}`);
    } else if (digits.length === 11 && digits.startsWith("0")) {
      candidates.add(`+91${digits.slice(1)}`);
    }
  }

  return Array.from(candidates);
}

/**
 * Normalizes an optional username (3-24 chars, lowercase alphanumeric + underscore).
 */
export function normalizeUsername(raw: unknown): {
  valid: boolean;
  value: string | null;
  error?: string;
} {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return { valid: true, value: null };
  }
  const cleaned = String(raw).trim().toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(cleaned)) {
    return {
      valid: false,
      value: null,
      error:
        "Username must be 3-24 characters (letters, numbers, or underscores).",
    };
  }
  return { valid: true, value: cleaned };
}

/**
 * Validates password strength: 8-128 chars, at least 1 letter and 1 number.
 */
export function validatePassword(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (typeof raw !== "string" || !raw) {
    return { valid: false, value: "", error: "Password is required." };
  }
  if (raw.length < 8 || raw.length > 128) {
    return {
      valid: false,
      value: "",
      error: "Password must be 8-128 characters long.",
    };
  }
  if (!/[A-Za-z]/.test(raw) || !/\d/.test(raw)) {
    return {
      valid: false,
      value: "",
      error: "Password must include at least one letter and one number.",
    };
  }
  return { valid: true, value: raw };
}

/**
 * Normalizes and validates YYYY-MM-DD birthdate for age range 12..100.
 */
export function normalizeBirthdate(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (typeof raw !== "string") {
    return { valid: false, value: "", error: "Birthdate is required." };
  }
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return {
      valid: false,
      value: "",
      error: "Birthdate must be in YYYY-MM-DD format.",
    };
  }

  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false, value: "", error: "Invalid calendar birthdate." };
  }

  if (parsed.toISOString().slice(0, 10) !== trimmed) {
    return { valid: false, value: "", error: "Invalid calendar birthdate." };
  }

  const now = new Date();
  let age = now.getUTCFullYear() - parsed.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - parsed.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < parsed.getUTCDate())
  ) {
    age--;
  }

  if (age < 12 || age > 100) {
    return {
      valid: false,
      value: "",
      error: "Age calculated from birthdate must be between 12 and 100.",
    };
  }

  return { valid: true, value: trimmed };
}

export function parseBoundedNumber(
  raw: unknown,
  min: number,
  max: number
): number | null {
  if (raw === undefined || raw === null || raw === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return Math.round(num * 100) / 100;
}

export function isValidGender(val: unknown): val is Gender {
  return VALID_GENDERS.includes(val as Gender);
}

export function isValidActivity(val: unknown): val is ActivityLevel {
  return VALID_ACTIVITIES.includes(val as ActivityLevel);
}

export function isValidGoal(val: unknown): val is FitnessGoal {
  return VALID_GOALS.includes(val as FitnessGoal);
}

export function isValidDiet(val: unknown): val is DietaryPreference {
  return VALID_DIETS.includes(val as DietaryPreference);
}

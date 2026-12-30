import { getSql } from "./db";
import { LOCKOUT_MINUTES, MAX_AUTH_ATTEMPTS } from "./auth";
import {
  calculateAgeFromDob,
  calculateBiometrics,
  buildProgressSummary,
} from "./calculations";
import {
  ActivityLevel,
  BiometricStats,
  ChatMessage,
  DietaryPreference,
  FitnessGoal,
  Gender,
  ProgressEntry,
  UserProfile,
  UserSessionPayload,
} from "../types/fitness";

function toIsoString(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  return String(val ?? new Date().toISOString());
}

function toDateOnly(val: unknown): string {
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val ?? "").slice(0, 10);
}

function toOptionalNum(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function mapProfileRow(row: Record<string, unknown>): UserProfile {
  const dateOfBirth = toDateOnly(row.date_of_birth);
  return {
    userId: String(row.user_id),
    phoneNumber: String(row.phone_number),
    username: row.username ? String(row.username) : null,
    name: String(row.name),
    dateOfBirth,
    age: calculateAgeFromDob(dateOfBirth),
    gender: row.gender as Gender,
    heightCm: Number(row.height_cm),
    startingWeightKg: Number(row.starting_weight_kg),
    weightKg: Number(row.weight_kg),
    targetWeightKg: Number(row.target_weight_kg),
    activityLevel: row.activity_level as ActivityLevel,
    fitnessGoal: row.fitness_goal as FitnessGoal,
    dietaryPreference: (row.dietary_preference || "non_veg") as DietaryPreference,
    neckCm: toOptionalNum(row.neck_cm),
    waistCm: toOptionalNum(row.waist_cm),
    hipCm: toOptionalNum(row.hip_cm),
    updatedAt: toIsoString(row.updated_at),
  };
}

function mapProgressRow(row: Record<string, unknown>): ProgressEntry {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    recordedAt: toIsoString(row.recorded_at),
    weightKg: Number(row.weight_kg),
    bmi: Number(row.bmi),
    bodyFatPct: Number(row.body_fat_pct),
    bmr: Number(row.bmr),
    tdee: Number(row.tdee),
    targetCalories: Number(row.target_calories),
    neckCm: toOptionalNum(row.neck_cm),
    waistCm: toOptionalNum(row.waist_cm),
    hipCm: toOptionalNum(row.hip_cm),
    caloriesLogged: toOptionalNum(row.calories_logged),
    workoutDone: Boolean(row.workout_done),
    notes: row.notes ? String(row.notes) : null,
  };
}

export interface UserAuthRecord {
  id: string;
  phoneNumber: string;
  username: string | null;
  passwordHash: string | null;
  pinHash: string | null;
  authMigrated: boolean;
  failedLoginAttempts: number;
  lockedUntil: string | null;
}

export interface RegisterUserInput {
  phoneNumber: string;
  username: string | null;
  passwordHash: string;
  name: string;
  dateOfBirth: string;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  fitnessGoal: FitnessGoal;
  dietaryPreference: DietaryPreference;
  neckCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
}

function mapAuthRecord(r: Record<string, unknown>): UserAuthRecord {
  return {
    id: String(r.id),
    phoneNumber: String(r.phone_number),
    username: r.username ? String(r.username) : null,
    passwordHash: r.password_hash ? String(r.password_hash) : null,
    pinHash: r.pin_hash ? String(r.pin_hash) : null,
    authMigrated: Boolean(r.auth_migrated),
    failedLoginAttempts: Number(r.failed_login_attempts || 0),
    lockedUntil: r.locked_until ? toIsoString(r.locked_until) : null,
  };
}

export async function findUserByIdentifier(
  phoneCandidates: string[],
  usernameCandidate: string | null
): Promise<UserAuthRecord | null> {
  const sql = getSql();
  const phonesJson = JSON.stringify(phoneCandidates);

  const rows = await sql`
    SELECT id, phone_number, username, password_hash, pin_hash, auth_migrated, failed_login_attempts, locked_until
    FROM users
    WHERE (
      ${phoneCandidates.length > 0}::boolean
      AND phone_number IN (SELECT jsonb_array_elements_text(${phonesJson}::jsonb))
    )
    OR (
      ${usernameCandidate}::text IS NOT NULL
      AND username = ${usernameCandidate}
    )
    ORDER BY
      CASE WHEN ${phoneCandidates.length > 0}::boolean AND phone_number = ${phoneCandidates[0] ?? null} THEN 0 ELSE 1 END
    LIMIT 1
  `;

  if (rows.length === 0) return null;
  return mapAuthRecord(rows[0] as Record<string, unknown>);
}

export async function findUserAuthById(
  userId: string
): Promise<UserAuthRecord | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT id, phone_number, username, password_hash, pin_hash, auth_migrated, failed_login_attempts, locked_until
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  return mapAuthRecord(rows[0] as Record<string, unknown>);
}

export async function recordAccountFailedAuth(userId: string): Promise<{
  locked: boolean;
  retryAfterSeconds: number;
}> {
  const sql = getSql();
  const rows = await sql`
    UPDATE users
    SET
      failed_login_attempts = CASE
        WHEN locked_until IS NOT NULL AND locked_until < NOW() THEN 1
        ELSE failed_login_attempts + 1
      END,
      locked_until = CASE
        WHEN (CASE WHEN locked_until IS NOT NULL AND locked_until < NOW() THEN 1 ELSE failed_login_attempts + 1 END) >= ${MAX_AUTH_ATTEMPTS}
        THEN NOW() + (${LOCKOUT_MINUTES} * INTERVAL '1 minute')
        ELSE NULL
      END
    WHERE id = ${userId}
    RETURNING failed_login_attempts, locked_until
  `;

  const lockedUntil = rows[0]?.locked_until
    ? new Date(toIsoString(rows[0].locked_until)).getTime()
    : 0;
  const now = Date.now();
  return {
    locked: lockedUntil > now,
    retryAfterSeconds:
      lockedUntil > now ? Math.ceil((lockedUntil - now) / 1000) : 0,
  };
}

export async function resetAccountAuthAttempts(userId: string): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE users
    SET failed_login_attempts = 0, locked_until = NULL
    WHERE id = ${userId}
  `;
}

export async function setUserPasswordAndClearPin(
  userId: string,
  passwordHash: string
): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE users
    SET
      password_hash = ${passwordHash},
      pin_hash = NULL,
      auth_migrated = TRUE,
      failed_login_attempts = 0,
      locked_until = NULL
    WHERE id = ${userId}
  `;
}

export async function checkDuplicates(
  phoneCandidates: string[],
  username: string | null
): Promise<{ phoneTaken: boolean; usernameTaken: boolean }> {
  const sql = getSql();
  const phonesJson = JSON.stringify(phoneCandidates);
  const phoneRows = await sql`
    SELECT 1 FROM users
    WHERE phone_number IN (SELECT jsonb_array_elements_text(${phonesJson}::jsonb))
    LIMIT 1
  `;
  let usernameTaken = false;
  if (username) {
    const userRows = await sql`
      SELECT 1 FROM users WHERE username = ${username} LIMIT 1
    `;
    usernameTaken = userRows.length > 0;
  }
  return {
    phoneTaken: phoneRows.length > 0,
    usernameTaken,
  };
}

export async function createUserAccountWithBaseline(
  input: RegisterUserInput
): Promise<UserSessionPayload> {
  const sql = getSql();

  const stats = calculateBiometrics({
    dateOfBirth: input.dateOfBirth,
    gender: input.gender,
    heightCm: input.heightCm,
    weightKg: input.weightKg,
    targetWeightKg: input.targetWeightKg,
    activityLevel: input.activityLevel,
    fitnessGoal: input.fitnessGoal,
    neckCm: input.neckCm,
    waistCm: input.waistCm,
    hipCm: input.hipCm,
  });

  const insertedUsers = await sql`
    INSERT INTO users (phone_number, username, password_hash, pin_hash, auth_migrated)
    VALUES (${input.phoneNumber}, ${input.username}, ${input.passwordHash}, NULL, TRUE)
    RETURNING id
  `;
  const userId = String(insertedUsers[0].id);

  try {
    await sql`
      INSERT INTO profiles (
        user_id, name, date_of_birth, gender, height_cm,
        starting_weight_kg, weight_kg, target_weight_kg,
        activity_level, fitness_goal, dietary_preference,
        neck_cm, waist_cm, hip_cm
      )
      VALUES (
        ${userId}, ${input.name}, ${input.dateOfBirth}, ${input.gender}, ${input.heightCm},
        ${input.weightKg}, ${input.weightKg}, ${input.targetWeightKg},
        ${input.activityLevel}, ${input.fitnessGoal}, ${input.dietaryPreference},
        ${input.neckCm ?? null}, ${input.waistCm ?? null}, ${input.hipCm ?? null}
      )
    `;

    await sql`
      INSERT INTO progress_logs (
        user_id, weight_kg, bmi, body_fat_pct, bmr, tdee, target_calories,
        neck_cm, waist_cm, hip_cm, workout_done, notes
      )
      VALUES (
        ${userId}, ${input.weightKg}, ${stats.bmi}, ${stats.bodyFatPct},
        ${stats.bmr}, ${stats.tdee}, ${stats.targetCalories},
        ${input.neckCm ?? null}, ${input.waistCm ?? null}, ${input.hipCm ?? null},
        false, 'Initial baseline check-in'
      )
    `;

    const welcomeMsg = `Welcome back, ${input.name}. Your ${stats.adaptivePhase} calibration is set (${input.weightKg} kg → ${input.targetWeightKg} kg, BMI ${stats.bmi}).\n\nToday's daily target is ${stats.targetCalories} kcal with ${stats.macros.proteinGrams}g protein. Ask anytime for a training split, curated meal plan, or check-in review.`;

    await sql`
      INSERT INTO chat_messages (user_id, role, content)
      VALUES (${userId}, 'assistant', ${welcomeMsg})
    `;
  } catch (err) {
    await sql`DELETE FROM users WHERE id = ${userId}`.catch(() => undefined);
    throw err;
  }

  const payload = await getFullUserSessionData(userId);
  if (!payload) {
    throw new Error("Failed to load newly created user session.");
  }
  return payload;
}

export async function getUserProfile(
  userId: string
): Promise<(UserProfile & { requiresPasswordSetup: boolean }) | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT p.*, u.phone_number, u.username, (u.password_hash IS NULL) AS needs_password
    FROM profiles p
    JOIN users u ON u.id = p.user_id
    WHERE p.user_id = ${userId}
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  const r = rows[0] as Record<string, unknown>;
  return {
    ...mapProfileRow(r),
    requiresPasswordSetup: Boolean(r.needs_password),
  };
}

export async function getUserProgressLogs(
  userId: string
): Promise<ProgressEntry[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT *
    FROM progress_logs
    WHERE user_id = ${userId}
    ORDER BY recorded_at DESC
    LIMIT 365
  `;
  return rows.map((r) => mapProgressRow(r as Record<string, unknown>));
}

export async function getUserChatMessages(
  userId: string,
  seedGreetingContext?: {
    profile: UserProfile;
    stats: BiometricStats;
  }
): Promise<ChatMessage[]> {
  const sql = getSql();

  // Rolling 24-hour retention window: prune stale messages older than 24h
  await sql`
    DELETE FROM chat_messages
    WHERE user_id = ${userId}
      AND created_at < NOW() - INTERVAL '24 hours'
  `;

  const rows = await sql`
    SELECT id, role, content, created_at
    FROM chat_messages
    WHERE user_id = ${userId}
      AND created_at >= NOW() - INTERVAL '24 hours'
    ORDER BY created_at DESC
    LIMIT 100
  `;

  if (rows.length === 0 && seedGreetingContext) {
    const { profile, stats } = seedGreetingContext;
    const dailyWelcome = `Ready for today, ${profile.name}. Your ${stats.adaptivePhase} phase is calibrated to ${stats.targetCalories} kcal and ${stats.macros.proteinGrams}g protein (${profile.weightKg} kg → ${profile.targetWeightKg} kg).\n\nChat messages are saved for 24 hours. Ask for today's workout split, meal swaps, or check-in review.`;
    const inserted = await sql`
      INSERT INTO chat_messages (user_id, role, content)
      VALUES (${userId}, 'assistant', ${dailyWelcome})
      RETURNING id, role, content, created_at
    `;
    const r = inserted[0];
    return [
      {
        id: String(r.id),
        role: "assistant",
        content: String(r.content),
        createdAt: toIsoString(r.created_at),
      },
    ];
  }

  return rows.reverse().map((r) => ({
    id: String(r.id),
    role: r.role as "user" | "assistant",
    content: String(r.content),
    createdAt: toIsoString(r.created_at),
  }));
}

export async function getFullUserSessionData(
  userId: string
): Promise<UserSessionPayload | null> {
  const profileWithFlags = await getUserProfile(userId);
  if (!profileWithFlags) return null;

  const { requiresPasswordSetup, ...profile } = profileWithFlags;
  const stats = calculateBiometrics(profile);

  const [progressLogs, chatMessages] = await Promise.all([
    getUserProgressLogs(userId),
    getUserChatMessages(userId, { profile, stats }),
  ]);

  const progressSummary = buildProgressSummary(profile, progressLogs);

  return {
    profile,
    stats,
    progressLogs,
    progressSummary,
    chatMessages,
    requiresPasswordSetup,
  };
}

export interface ProfileUpdateInput {
  username?: string | null;
  name: string;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  fitnessGoal: FitnessGoal;
  dietaryPreference: DietaryPreference;
  neckCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
}

export async function updateUserProfile(
  userId: string,
  currentProfile: UserProfile,
  updates: ProfileUpdateInput
): Promise<UserSessionPayload> {
  const sql = getSql();

  if (
    updates.username !== undefined &&
    updates.username !== currentProfile.username
  ) {
    if (updates.username) {
      const existing = await sql`
        SELECT id FROM users WHERE username = ${updates.username} AND id <> ${userId} LIMIT 1
      `;
      if (existing.length > 0) {
        throw new Error("USERNAME_TAKEN");
      }
    }
    await sql`
      UPDATE users SET username = ${updates.username ?? null} WHERE id = ${userId}
    `;
  }

  await sql`
    UPDATE profiles
    SET
      name = ${updates.name},
      gender = ${updates.gender},
      height_cm = ${updates.heightCm},
      weight_kg = ${updates.weightKg},
      target_weight_kg = ${updates.targetWeightKg},
      activity_level = ${updates.activityLevel},
      fitness_goal = ${updates.fitnessGoal},
      dietary_preference = ${updates.dietaryPreference},
      neck_cm = ${updates.neckCm ?? null},
      waist_cm = ${updates.waistCm ?? null},
      hip_cm = ${updates.hipCm ?? null},
      updated_at = NOW()
    WHERE user_id = ${userId}
  `;

  const metricsChanged =
    Math.abs(updates.weightKg - currentProfile.weightKg) >= 0.05 ||
    (updates.waistCm ?? null) !== (currentProfile.waistCm ?? null) ||
    (updates.neckCm ?? null) !== (currentProfile.neckCm ?? null) ||
    (updates.hipCm ?? null) !== (currentProfile.hipCm ?? null);

  if (metricsChanged) {
    const newStats: BiometricStats = calculateBiometrics({
      dateOfBirth: currentProfile.dateOfBirth,
      gender: updates.gender,
      heightCm: updates.heightCm,
      weightKg: updates.weightKg,
      targetWeightKg: updates.targetWeightKg,
      activityLevel: updates.activityLevel,
      fitnessGoal: updates.fitnessGoal,
      neckCm: updates.neckCm,
      waistCm: updates.waistCm,
      hipCm: updates.hipCm,
    });

    await sql`
      INSERT INTO progress_logs (
        user_id, weight_kg, bmi, body_fat_pct, bmr, tdee, target_calories,
        neck_cm, waist_cm, hip_cm, workout_done, notes
      )
      VALUES (
        ${userId}, ${updates.weightKg}, ${newStats.bmi}, ${newStats.bodyFatPct},
        ${newStats.bmr}, ${newStats.tdee}, ${newStats.targetCalories},
        ${updates.neckCm ?? null}, ${updates.waistCm ?? null}, ${updates.hipCm ?? null},
        false, 'Profile metrics updated'
      )
    `;
  }

  const payload = await getFullUserSessionData(userId);
  if (!payload) throw new Error("Profile not found after update.");
  return payload;
}

export interface NewProgressInput {
  weightKg: number;
  recordedAt?: string;
  neckCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
  caloriesLogged?: number | null;
  workoutDone?: boolean;
  notes?: string | null;
}

export async function addUserProgressEntry(
  userId: string,
  profile: UserProfile,
  entry: NewProgressInput
): Promise<UserSessionPayload> {
  const sql = getSql();

  const nextNeck = entry.neckCm !== undefined ? entry.neckCm : profile.neckCm;
  const nextWaist =
    entry.waistCm !== undefined ? entry.waistCm : profile.waistCm;
  const nextHip = entry.hipCm !== undefined ? entry.hipCm : profile.hipCm;

  const newStats = calculateBiometrics({
    dateOfBirth: profile.dateOfBirth,
    gender: profile.gender,
    heightCm: profile.heightCm,
    weightKg: entry.weightKg,
    targetWeightKg: profile.targetWeightKg,
    activityLevel: profile.activityLevel,
    fitnessGoal: profile.fitnessGoal,
    neckCm: nextNeck,
    waistCm: nextWaist,
    hipCm: nextHip,
  });

  const recordedIso = entry.recordedAt || new Date().toISOString();

  await sql`
    INSERT INTO progress_logs (
      user_id, recorded_at, weight_kg, bmi, body_fat_pct, bmr, tdee, target_calories,
      neck_cm, waist_cm, hip_cm, calories_logged, workout_done, notes
    )
    VALUES (
      ${userId}, ${recordedIso}, ${entry.weightKg}, ${newStats.bmi}, ${newStats.bodyFatPct},
      ${newStats.bmr}, ${newStats.tdee}, ${newStats.targetCalories},
      ${nextNeck ?? null}, ${nextWaist ?? null}, ${nextHip ?? null},
      ${entry.caloriesLogged ?? null}, ${Boolean(entry.workoutDone)},
      ${entry.notes?.trim() || null}
    )
  `;

  const latestLogs = await sql`
    SELECT weight_kg, neck_cm, waist_cm, hip_cm
    FROM progress_logs
    WHERE user_id = ${userId}
    ORDER BY recorded_at DESC
    LIMIT 1
  `;

  if (latestLogs.length > 0) {
    const latest = latestLogs[0];
    await sql`
      UPDATE profiles
      SET
        weight_kg = ${Number(latest.weight_kg)},
        neck_cm = ${toOptionalNum(latest.neck_cm)},
        waist_cm = ${toOptionalNum(latest.waist_cm)},
        hip_cm = ${toOptionalNum(latest.hip_cm)},
        updated_at = NOW()
      WHERE user_id = ${userId}
    `;
  }

  const payload = await getFullUserSessionData(userId);
  if (!payload) throw new Error("Failed to refresh session data.");
  return payload;
}

export async function deleteUserProgressEntry(
  userId: string,
  entryId: string
): Promise<UserSessionPayload> {
  const sql = getSql();
  await sql`
    DELETE FROM progress_logs
    WHERE id = ${entryId} AND user_id = ${userId}
  `;

  const latestLogs = await sql`
    SELECT weight_kg, neck_cm, waist_cm, hip_cm
    FROM progress_logs
    WHERE user_id = ${userId}
    ORDER BY recorded_at DESC
    LIMIT 1
  `;
  if (latestLogs.length > 0) {
    const latest = latestLogs[0];
    await sql`
      UPDATE profiles
      SET
        weight_kg = ${Number(latest.weight_kg)},
        neck_cm = ${toOptionalNum(latest.neck_cm)},
        waist_cm = ${toOptionalNum(latest.waist_cm)},
        hip_cm = ${toOptionalNum(latest.hip_cm)},
        updated_at = NOW()
      WHERE user_id = ${userId}
    `;
  }

  const payload = await getFullUserSessionData(userId);
  if (!payload) throw new Error("Failed to refresh session data.");
  return payload;
}

export async function appendChatTurn(
  userId: string,
  userMessage: string,
  assistantReply: string
): Promise<void> {
  const sql = getSql();
  await sql`
    INSERT INTO chat_messages (user_id, role, content)
    VALUES (${userId}, 'user', ${userMessage})
  `;
  await sql`
    INSERT INTO chat_messages (user_id, role, content)
    VALUES (${userId}, 'assistant', ${assistantReply})
  `;
}

export async function clearUserChatMessages(userId: string): Promise<void> {
  const sql = getSql();
  await sql`
    DELETE FROM chat_messages WHERE user_id = ${userId}
  `;
}

export async function deleteUserAccount(userId: string): Promise<void> {
  const sql = getSql();
  await sql`
    DELETE FROM users WHERE id = ${userId}
  `;
}

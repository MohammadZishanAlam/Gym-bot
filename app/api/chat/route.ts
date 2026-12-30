import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "../../../lib/auth";
import {
  buildProgressSummary,
  calculateBiometrics,
} from "../../../lib/calculations";
import {
  appendChatTurn,
  clearUserChatMessages,
  getUserChatMessages,
  getUserProfile,
  getUserProgressLogs,
} from "../../../lib/repositories";
import {
  badRequestResponse,
  handleApiError,
  unauthorizedResponse,
} from "../../../lib/apiResponse";

export const dynamic = "force-dynamic";

const CANDIDATE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash-latest",
  "gemini-1.5-pro-latest",
  "gemini-pro",
];

export async function POST(req: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorizedResponse();

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY environment variable is missing on the server." },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => null);
    const userMessage =
      typeof body?.message === "string" ? body.message.trim() : "";
    if (!userMessage) {
      return badRequestResponse("Message cannot be empty.");
    }

    // Load authoritative profile, progress, and recent chat strictly for this authenticated user
    const [profile, progressLogs, recentHistory] = await Promise.all([
      getUserProfile(userId),
      getUserProgressLogs(userId),
      getUserChatMessages(userId),
    ]);

    if (!profile) return unauthorizedResponse("User profile not found.");

    const stats = calculateBiometrics(profile);
    const summary = buildProgressSummary(profile, progressLogs);

    const recentContext = recentHistory
      .slice(-8)
      .map((m) => `${m.role === "user" ? profile.name : "Gymbot"}: ${m.content}`)
      .join("\n\n");

    const SYSTEM_PROMPT = `You are Gymbot, an energetic, certified elite AI Personal Trainer and Sports Nutritionist.

AUTHENTICATED USER PROFILE & BIOMETRIC METRICS:
- Name: ${profile.name}
- Age: ${profile.age} | Gender: ${profile.gender}
- Height: ${profile.heightCm} cm | Starting Weight: ${summary.startWeightKg} kg | Current Weight: ${profile.weightKg} kg (Target: ${profile.targetWeightKg} kg)
- Weight Progress So Far: ${summary.weightDeltaKg >= 0 ? "+" : ""}${summary.weightDeltaKg} kg across ${summary.totalCheckIns} check-ins (${summary.goalCompletionPct}% toward goal)
- Activity Level: ${profile.activityLevel} (${stats.activityMultiplier}x) | Primary Goal: ${profile.fitnessGoal}
- Adaptive Phase: ${stats.adaptivePhase} (${stats.adaptiveReason})
- Dietary Preference: ${profile.dietaryPreference}
- Calculated BMI: ${stats.bmi} (${stats.bmiCategory})
- Estimated Body Fat: ${stats.bodyFatPct}% (${stats.bodyFatMethod} method) | Lean Mass: ${stats.leanBodyMassKg} kg | Fat Mass: ${stats.fatMassKg} kg
- BMR: ${stats.bmr} kcal | Maintenance TDEE: ${stats.tdee} kcal
- Daily Target Calories: ${stats.targetCalories} kcal
- Daily Macro Split: Protein ${stats.macros.proteinGrams}g, Carbs ${stats.macros.carbsGrams}g, Fats ${stats.macros.fatsGrams}g
- Daily Hydration Target: ${stats.waterLiters} Liters

Guidelines:
1. Tailor workout splits, intensity, and nutrition strictly to ${profile.name}'s exact metrics, adaptive phase (${stats.adaptivePhase}), and historical progress.
2. Reference their specific calorie (${stats.targetCalories} kcal), protein (${stats.macros.proteinGrams}g), and weight trend when helpful. When giving meal ideas, favor realistic Indian household portions (roti, katori dal, rice, paneer, dahi, idli, eggs, chicken) grounded in IFCT nutrition values.
3. For training split requests, format cleanly with "Day 1: ...", "Day 2: ..." headers and end with a "Coach Tip: ..." summary line. Keep answers practical and encouraging.

RECENT CONVERSATION HISTORY:
${recentContext || "(Start of conversation)"}`;

    const prompt = `${SYSTEM_PROMPT}\n\n${profile.name}: ${userMessage}\n\nGymbot:`;

    const genAI = new GoogleGenerativeAI(apiKey);
    let reply = "";
    let lastError: unknown = null;

    for (const modelName of CANDIDATE_MODELS) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        const response = await result.response;
        reply = response.text();
        if (reply) break;
      } catch (err) {
        lastError = err;
        console.warn(`Model ${modelName} failed:`, err);
      }
    }

    if (!reply) {
      throw lastError || new Error("No response from Gemini AI models.");
    }

    await appendChatTurn(userId, userMessage, reply);

    return NextResponse.json({ role: "assistant", content: reply });
  } catch (err) {
    return handleApiError(err, "chat/POST");
  }
}

export async function DELETE() {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorizedResponse();

    await clearUserChatMessages(userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "chat/DELETE");
  }
}

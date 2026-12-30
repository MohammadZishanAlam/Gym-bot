import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "../../../lib/auth";
import {
  getUserProfile,
  updateUserProfile,
} from "../../../lib/repositories";
import {
  badRequestResponse,
  handleApiError,
  unauthorizedResponse,
} from "../../../lib/apiResponse";
import {
  isValidActivity,
  isValidDiet,
  isValidGender,
  isValidGoal,
  normalizeUsername,
  parseBoundedNumber,
} from "../../../lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorizedResponse();

    const currentProfile = await getUserProfile(userId);
    if (!currentProfile) return unauthorizedResponse("Profile not found.");

    const body = await req.json().catch(() => null);
    if (!body) return badRequestResponse("Invalid JSON request body.");

    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 60) {
      return badRequestResponse("Name must be between 2 and 60 characters.");
    }

    const usernameCheck = normalizeUsername(body.username);
    if (!usernameCheck.valid) {
      return badRequestResponse(usernameCheck.error || "Invalid username.");
    }

    if (!isValidGender(body.gender)) {
      return badRequestResponse("Invalid gender value.");
    }
    if (!isValidActivity(body.activityLevel)) {
      return badRequestResponse("Invalid activity level.");
    }
    if (!isValidGoal(body.fitnessGoal)) {
      return badRequestResponse("Invalid fitness goal.");
    }

    const heightCm = parseBoundedNumber(body.heightCm, 100, 250);
    const weightKg = parseBoundedNumber(body.weightKg, 25, 350);
    const targetWeightKg = parseBoundedNumber(body.targetWeightKg, 25, 350);
    if (!heightCm || !weightKg || !targetWeightKg) {
      return badRequestResponse(
        "Height must be 100-250 cm and weights must be 25-350 kg."
      );
    }

    const dietaryPreference = isValidDiet(body.dietaryPreference)
      ? body.dietaryPreference
      : currentProfile.dietaryPreference;

    const neckCm = parseBoundedNumber(body.neckCm, 20, 80);
    const waistCm = parseBoundedNumber(body.waistCm, 40, 220);
    const hipCm = parseBoundedNumber(body.hipCm, 50, 220);

    try {
      const updated = await updateUserProfile(userId, currentProfile, {
        username: usernameCheck.value,
        name,
        gender: body.gender,
        heightCm,
        weightKg,
        targetWeightKg,
        activityLevel: body.activityLevel,
        fitnessGoal: body.fitnessGoal,
        dietaryPreference,
        neckCm,
        waistCm,
        hipCm,
      });
      return NextResponse.json(updated);
    } catch (err) {
      if (err instanceof Error && err.message === "USERNAME_TAKEN") {
        return NextResponse.json(
          { error: "That username is already taken by another user." },
          { status: 409 }
        );
      }
      throw err;
    }
  } catch (err) {
    return handleApiError(err, "profile/PATCH");
  }
}

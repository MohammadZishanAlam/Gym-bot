import { NextResponse } from "next/server";
import { hashSecret, setSessionCookie } from "../../../../lib/auth";
import {
  checkDuplicates,
  createUserAccountWithBaseline,
} from "../../../../lib/repositories";
import {
  badRequestResponse,
  handleApiError,
} from "../../../../lib/apiResponse";
import {
  expandPhoneCandidates,
  isValidActivity,
  isValidDiet,
  isValidGender,
  isValidGoal,
  normalizeBirthdate,
  normalizePhoneNumber,
  normalizeUsername,
  parseBoundedNumber,
  validatePassword,
} from "../../../../lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return badRequestResponse("Invalid JSON request body.");

    // 1. Phone number is strictly required for registration
    const phoneNumber = normalizePhoneNumber(body.phoneNumber);
    if (!phoneNumber) {
      return badRequestResponse(
        "A valid phone number (10-15 digits, e.g. +919876543210) is required to register."
      );
    }

    // 2. Password required (replaces birthdate PIN)
    const passwordCheck = validatePassword(body.password);
    if (!passwordCheck.valid) {
      return badRequestResponse(passwordCheck.error || "Invalid password.");
    }

    // 3. Optional unique username
    const usernameCheck = normalizeUsername(body.username);
    if (!usernameCheck.valid) {
      return badRequestResponse(usernameCheck.error || "Invalid username.");
    }

    // 4. Birthdate used strictly for automatic age calculation
    const dobCheck = normalizeBirthdate(body.dateOfBirth);
    if (!dobCheck.valid) {
      return badRequestResponse(dobCheck.error || "Invalid birthdate.");
    }

    // 5. Personal biometrics validation
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 60) {
      return badRequestResponse("Name must be between 2 and 60 characters.");
    }

    if (!isValidGender(body.gender)) {
      return badRequestResponse("Gender must be 'male' or 'female'.");
    }

    const heightCm = parseBoundedNumber(body.heightCm, 100, 250);
    const weightKg = parseBoundedNumber(body.weightKg, 25, 350);
    const targetWeightKg = parseBoundedNumber(body.targetWeightKg, 25, 350);
    if (!heightCm || !weightKg || !targetWeightKg) {
      return badRequestResponse(
        "Please enter valid height (100-250 cm) and weights (25-350 kg)."
      );
    }

    if (!isValidActivity(body.activityLevel)) {
      return badRequestResponse("Invalid activity level selected.");
    }
    if (!isValidGoal(body.fitnessGoal)) {
      return badRequestResponse("Invalid fitness goal selected.");
    }

    const dietaryPreference = isValidDiet(body.dietaryPreference)
      ? body.dietaryPreference
      : "non_veg";

    const neckCm = parseBoundedNumber(body.neckCm, 20, 80);
    const waistCm = parseBoundedNumber(body.waistCm, 40, 220);
    const hipCm = parseBoundedNumber(body.hipCm, 50, 220);

    // 6. Check phone & username uniqueness
    const phoneCandidates = expandPhoneCandidates(phoneNumber);
    const dupes = await checkDuplicates(phoneCandidates, usernameCheck.value);
    if (dupes.phoneTaken) {
      return NextResponse.json(
        {
          error:
            "An account with this phone number already exists. Please sign in instead.",
          code: "PHONE_EXISTS",
        },
        { status: 409 }
      );
    }
    if (dupes.usernameTaken) {
      return NextResponse.json(
        {
          error: "This username is already taken. Please choose another one.",
          code: "USERNAME_EXISTS",
        },
        { status: 409 }
      );
    }

    // 7. Create account + baseline records + signed httpOnly session cookie
    const passwordHash = hashSecret(passwordCheck.value);
    const sessionData = await createUserAccountWithBaseline({
      phoneNumber,
      username: usernameCheck.value,
      passwordHash,
      name,
      dateOfBirth: dobCheck.value,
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

    await setSessionCookie(sessionData.profile.userId);
    return NextResponse.json(sessionData, { status: 201 });
  } catch (err) {
    return handleApiError(err, "auth/register");
  }
}

import { NextResponse } from "next/server";
import {
  checkLoginRateLimit,
  clearFailedLogins,
  recordFailedLogin,
  setSessionCookie,
  verifyBirthdatePin,
} from "../../../../lib/auth";
import {
  findUserByIdentifier,
  getFullUserSessionData,
} from "../../../../lib/repositories";
import {
  badRequestResponse,
  handleApiError,
} from "../../../../lib/apiResponse";
import {
  normalizeBirthdate,
  normalizePhoneNumber,
  normalizeUsername,
} from "../../../../lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return badRequestResponse("Invalid JSON request body.");

    const rawIdentifier =
      typeof body.identifier === "string" ? body.identifier.trim() : "";
    if (!rawIdentifier) {
      return badRequestResponse("Please enter your phone number or username.");
    }

    const dobCheck = normalizeBirthdate(body.birthdate);
    if (!dobCheck.valid) {
      return badRequestResponse(
        dobCheck.error || "Please enter your birthdate PIN."
      );
    }

    const rateKey = rawIdentifier.toLowerCase();
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Please wait ${rate.retryAfterSeconds}s and try again.`,
          code: "RATE_LIMITED",
        },
        { status: 429 }
      );
    }

    const phoneCandidate = normalizePhoneNumber(rawIdentifier);
    const usernameCheck = normalizeUsername(rawIdentifier);
    const usernameCandidate = usernameCheck.valid ? usernameCheck.value : null;

    if (!phoneCandidate && !usernameCandidate) {
      return badRequestResponse(
        "Enter a valid phone number (with country code, e.g. +91...) or username."
      );
    }

    const user = await findUserByIdentifier(phoneCandidate, usernameCandidate);
    if (!user || !verifyBirthdatePin(dobCheck.value, user.pinHash)) {
      recordFailedLogin(rateKey);
      return NextResponse.json(
        {
          error:
            "Invalid phone/username or birthdate PIN. Please check your details and try again.",
          code: "INVALID_CREDENTIALS",
        },
        { status: 401 }
      );
    }

    clearFailedLogins(rateKey);
    await setSessionCookie(user.id);

    const sessionData = await getFullUserSessionData(user.id);
    if (!sessionData) {
      return NextResponse.json(
        { error: "Profile not found for this account." },
        { status: 404 }
      );
    }

    return NextResponse.json(sessionData);
  } catch (err) {
    return handleApiError(err, "auth/login");
  }
}

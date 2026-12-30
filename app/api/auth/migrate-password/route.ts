import { NextResponse } from "next/server";
import {
  checkLoginRateLimit,
  clearFailedLogins,
  hashSecret,
  recordFailedLogin,
  setSessionCookie,
  verifySecret,
} from "../../../../lib/auth";
import {
  findUserByIdentifier,
  getFullUserSessionData,
  recordAccountFailedAuth,
  setUserPasswordAndClearPin,
} from "../../../../lib/repositories";
import {
  badRequestResponse,
  handleApiError,
} from "../../../../lib/apiResponse";
import {
  expandPhoneCandidates,
  normalizeBirthdate,
  validatePassword,
} from "../../../../lib/validation";

export const dynamic = "force-dynamic";

/**
 * Allows legacy accounts (created with birthdate PIN and password_hash = NULL)
 * to verify their phone number + previous birthdate PIN and set a password.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return badRequestResponse("Invalid JSON request body.");

    const phoneCandidates = expandPhoneCandidates(body.phoneNumber);
    if (phoneCandidates.length === 0) {
      return badRequestResponse(
        "Enter the phone number registered on your account."
      );
    }

    const dobCheck = normalizeBirthdate(body.birthdate);
    if (!dobCheck.valid) {
      return badRequestResponse(
        dobCheck.error || "Enter your registered birthdate."
      );
    }

    const passwordCheck = validatePassword(body.newPassword);
    if (!passwordCheck.valid) {
      return badRequestResponse(passwordCheck.error || "Invalid password.");
    }

    const rateKey = `migrate:${phoneCandidates[0]}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed attempts. Wait ${Math.ceil(
            (rate.retryAfterSeconds || 60) / 60
          )} minute(s) and try again.`,
          code: "RATE_LIMITED",
        },
        { status: 429 }
      );
    }

    const user = await findUserByIdentifier(phoneCandidates, null);
    if (!user) {
      recordFailedLogin(rateKey);
      return NextResponse.json(
        { error: "Phone number or birthdate did not match an account." },
        { status: 401 }
      );
    }

    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      const secs = Math.ceil(
        (new Date(user.lockedUntil).getTime() - Date.now()) / 1000
      );
      return NextResponse.json(
        {
          error: `Account temporarily locked. Try again in ${Math.ceil(
            secs / 60
          )} minute(s).`,
          code: "ACCOUNT_LOCKED",
        },
        { status: 429 }
      );
    }

    if (user.passwordHash || !user.pinHash) {
      return NextResponse.json(
        {
          error:
            "This account already uses a password. Please sign in normally.",
          code: "ALREADY_MIGRATED",
        },
        { status: 409 }
      );
    }

    if (!verifySecret(dobCheck.value, user.pinHash)) {
      recordFailedLogin(rateKey);
      const lockState = await recordAccountFailedAuth(user.id);
      if (lockState.locked) {
        return NextResponse.json(
          {
            error: `Too many failed attempts. Account locked for ${Math.ceil(
              lockState.retryAfterSeconds / 60
            )} minute(s).`,
            code: "ACCOUNT_LOCKED",
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: "Phone number or birthdate did not match an account." },
        { status: 401 }
      );
    }

    const passwordHash = hashSecret(passwordCheck.value);
    await setUserPasswordAndClearPin(user.id, passwordHash);

    const sessionData = await getFullUserSessionData(user.id);
    if (!sessionData) {
      return NextResponse.json(
        { error: "Profile not found for this account." },
        { status: 404 }
      );
    }

    clearFailedLogins(rateKey);
    await setSessionCookie(user.id);
    return NextResponse.json(sessionData);
  } catch (err) {
    return handleApiError(err, "auth/migrate-password");
  }
}

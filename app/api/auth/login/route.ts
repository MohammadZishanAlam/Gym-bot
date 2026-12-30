import { NextResponse } from "next/server";
import {
  checkLoginRateLimit,
  clearFailedLogins,
  recordFailedLogin,
  setSessionCookie,
  verifySecret,
} from "../../../../lib/auth";
import {
  findUserByIdentifier,
  getFullUserSessionData,
  recordAccountFailedAuth,
  resetAccountAuthAttempts,
} from "../../../../lib/repositories";
import {
  badRequestResponse,
  handleApiError,
} from "../../../../lib/apiResponse";
import {
  expandPhoneCandidates,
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
      return badRequestResponse("Enter your phone number or username.");
    }

    const password =
      typeof body.password === "string" ? body.password : "";
    if (!password) {
      return badRequestResponse("Enter your password.");
    }

    const rateKey = `login:${rawIdentifier.toLowerCase()}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed sign-in attempts. Wait ${Math.ceil(
            (rate.retryAfterSeconds || 60) / 60
          )} minute(s) and try again.`,
          code: "RATE_LIMITED",
        },
        { status: 429 }
      );
    }

    const phoneCandidates = expandPhoneCandidates(rawIdentifier);
    const usernameCheck = normalizeUsername(rawIdentifier);
    const usernameCandidate = usernameCheck.valid ? usernameCheck.value : null;

    if (phoneCandidates.length === 0 && !usernameCandidate) {
      return badRequestResponse(
        "Enter a valid phone number or username."
      );
    }

    const user = await findUserByIdentifier(phoneCandidates, usernameCandidate);

    if (!user) {
      recordFailedLogin(rateKey);
      return NextResponse.json(
        {
          error: "Invalid phone/username or password.",
          code: "INVALID_CREDENTIALS",
        },
        { status: 401 }
      );
    }

    // Persistent DB lockout check
    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      const secs = Math.ceil(
        (new Date(user.lockedUntil).getTime() - Date.now()) / 1000
      );
      return NextResponse.json(
        {
          error: `Account temporarily locked after repeated failed attempts. Try again in ${Math.ceil(
            secs / 60
          )} minute(s).`,
          code: "ACCOUNT_LOCKED",
        },
        { status: 429 }
      );
    }

    // Legacy account without a password yet
    if (!user.passwordHash) {
      return NextResponse.json(
        {
          error:
            "This account still uses a birthdate PIN. Use 'Set a password' below to upgrade your account.",
          code: "PASSWORD_MIGRATION_REQUIRED",
        },
        { status: 403 }
      );
    }

    if (!verifySecret(password, user.passwordHash)) {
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
        {
          error: "Invalid phone/username or password.",
          code: "INVALID_CREDENTIALS",
        },
        { status: 401 }
      );
    }

    const sessionData = await getFullUserSessionData(user.id);
    if (!sessionData) {
      return NextResponse.json(
        {
          error:
            "Profile data for this account is missing. Please register again or contact support.",
          code: "PROFILE_MISSING",
        },
        { status: 404 }
      );
    }

    clearFailedLogins(rateKey);
    await resetAccountAuthAttempts(user.id);
    await setSessionCookie(user.id);

    return NextResponse.json(sessionData);
  } catch (err) {
    return handleApiError(err, "auth/login");
  }
}

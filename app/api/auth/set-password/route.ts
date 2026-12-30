import { NextResponse } from "next/server";
import { getAuthenticatedUserId, hashSecret } from "../../../../lib/auth";
import {
  findUserAuthById,
  getFullUserSessionData,
  setUserPasswordAndClearPin,
} from "../../../../lib/repositories";
import {
  badRequestResponse,
  handleApiError,
  unauthorizedResponse,
} from "../../../../lib/apiResponse";
import { validatePassword } from "../../../../lib/validation";

export const dynamic = "force-dynamic";

/**
 * Sets a password for an already-authenticated legacy session (password_hash IS NULL).
 */
export async function POST(req: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorizedResponse();

    const user = await findUserAuthById(userId);
    if (!user) return unauthorizedResponse("Account not found.");

    if (user.passwordHash) {
      return badRequestResponse(
        "A password is already configured for this account."
      );
    }

    const body = await req.json().catch(() => null);
    const passwordCheck = validatePassword(body?.newPassword);
    if (!passwordCheck.valid) {
      return badRequestResponse(passwordCheck.error || "Invalid password.");
    }

    const passwordHash = hashSecret(passwordCheck.value);
    await setUserPasswordAndClearPin(userId, passwordHash);

    const sessionData = await getFullUserSessionData(userId);
    if (!sessionData) return unauthorizedResponse("Profile not found.");

    return NextResponse.json(sessionData);
  } catch (err) {
    return handleApiError(err, "auth/set-password");
  }
}

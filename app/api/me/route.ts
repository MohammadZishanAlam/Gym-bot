import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getAuthenticatedUserId,
} from "../../../lib/auth";
import { getFullUserSessionData } from "../../../lib/repositories";
import {
  handleApiError,
  unauthorizedResponse,
} from "../../../lib/apiResponse";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorizedResponse();

    const sessionData = await getFullUserSessionData(userId);
    if (!sessionData) {
      await clearSessionCookie();
      return unauthorizedResponse("Account session not found.");
    }

    return NextResponse.json(sessionData);
  } catch (err) {
    return handleApiError(err, "me");
  }
}

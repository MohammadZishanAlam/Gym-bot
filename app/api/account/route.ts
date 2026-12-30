import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getAuthenticatedUserId,
  verifySecret,
} from "../../../lib/auth";
import {
  deleteUserAccount,
  findUserAuthById,
} from "../../../lib/repositories";
import {
  badRequestResponse,
  handleApiError,
  unauthorizedResponse,
} from "../../../lib/apiResponse";

export const dynamic = "force-dynamic";

export async function DELETE(req: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorizedResponse();

    const user = await findUserAuthById(userId);
    if (!user) {
      await clearSessionCookie();
      return unauthorizedResponse("Account not found.");
    }

    const body = await req.json().catch(() => null);
    const password =
      typeof body?.password === "string" ? body.password : "";

    if (user.passwordHash) {
      if (!password || !verifySecret(password, user.passwordHash)) {
        return badRequestResponse(
          "Incorrect password. Enter your current password to delete your account."
        );
      }
    }

    await deleteUserAccount(userId);
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "account/DELETE");
  }
}

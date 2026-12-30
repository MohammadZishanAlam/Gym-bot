import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "../../../lib/auth";
import {
  addUserProgressEntry,
  deleteUserProgressEntry,
  getUserProfile,
} from "../../../lib/repositories";
import {
  badRequestResponse,
  handleApiError,
  unauthorizedResponse,
} from "../../../lib/apiResponse";
import { parseBoundedNumber } from "../../../lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorizedResponse();

    const profile = await getUserProfile(userId);
    if (!profile) return unauthorizedResponse("Profile not found.");

    const body = await req.json().catch(() => null);
    if (!body) return badRequestResponse("Invalid JSON request body.");

    const weightKg = parseBoundedNumber(body.weightKg, 25, 350);
    if (!weightKg) {
      return badRequestResponse("Please enter a valid weight (25-350 kg).");
    }

    const neckCm =
      body.neckCm !== undefined
        ? parseBoundedNumber(body.neckCm, 20, 80)
        : undefined;
    const waistCm =
      body.waistCm !== undefined
        ? parseBoundedNumber(body.waistCm, 40, 220)
        : undefined;
    const hipCm =
      body.hipCm !== undefined
        ? parseBoundedNumber(body.hipCm, 50, 220)
        : undefined;
    const caloriesLogged =
      body.caloriesLogged !== undefined
        ? parseBoundedNumber(body.caloriesLogged, 300, 12000)
        : undefined;

    let recordedAt: string | undefined;
    if (typeof body.recordedAt === "string" && body.recordedAt.trim()) {
      const parsedDate = new Date(body.recordedAt);
      if (Number.isNaN(parsedDate.getTime())) {
        return badRequestResponse("Invalid check-in date.");
      }
      recordedAt = parsedDate.toISOString();
    }

    const notes =
      typeof body.notes === "string" ? body.notes.slice(0, 500) : null;

    const sessionData = await addUserProgressEntry(userId, profile, {
      weightKg,
      recordedAt,
      neckCm,
      waistCm,
      hipCm,
      caloriesLogged: caloriesLogged ? Math.round(caloriesLogged) : null,
      workoutDone: Boolean(body.workoutDone),
      notes,
    });

    return NextResponse.json(sessionData, { status: 201 });
  } catch (err) {
    return handleApiError(err, "progress/POST");
  }
}

export async function DELETE(req: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorizedResponse();

    const { searchParams } = new URL(req.url);
    const entryId = searchParams.get("id")?.trim();
    if (!entryId) {
      return badRequestResponse("Progress entry ID is required.");
    }

    const sessionData = await deleteUserProgressEntry(userId, entryId);
    return NextResponse.json(sessionData);
  } catch (err) {
    return handleApiError(err, "progress/DELETE");
  }
}

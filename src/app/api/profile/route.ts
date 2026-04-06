import { NextRequest, NextResponse } from "next/server";
import { heightToCm, weightToKg } from "@/lib/units";
import { MIN_HEIGHT_CM, MAX_HEIGHT_CM, MIN_WEIGHT_KG, MAX_WEIGHT_KG, MIN_AGE, MAX_AGE } from "@/lib/constants";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { userProfiles, nutritionResults } from "@/db/schema";
import { calculateNutrition, calculateNutritionFromMetric } from "@/features/onboarding/utils/calculateNutrition";
import { postProfileSchema, patchProfileSchema } from "@/lib/schemas";

// ─── Upsert helpers ──────────────────────────────────────────────────────────

interface ProfileFields {
  height: number;
  weight: number;
  age: number;
  gender: string;
  activityLevel: string;
  goal: string;
  goalPriority: string;
  dietaryRestrictions?: string | null;
  allergies?: string | null;
  cuisinePreferences?: string | null;
}

async function upsertProfile(userId: string, fields: ProfileFields, now: Date) {
  const values = {
    id: crypto.randomUUID(),
    userId,
    height: fields.height,
    weight: fields.weight,
    age: fields.age,
    gender: fields.gender,
    activityLevel: fields.activityLevel,
    goal: fields.goal,
    goalPriority: fields.goalPriority,
    ...(fields.dietaryRestrictions !== undefined && { dietaryRestrictions: fields.dietaryRestrictions }),
    ...(fields.allergies !== undefined && { allergies: fields.allergies }),
    ...(fields.cuisinePreferences !== undefined && { cuisinePreferences: fields.cuisinePreferences }),
    updatedAt: now,
  };

  await db
    .insert(userProfiles)
    .values(values)
    .onConflictDoUpdate({
      target: userProfiles.userId,
      set: { ...values, id: undefined },
    });
}

interface NutritionFields {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  bmi: number;
  bmr: number;
}

async function upsertNutrition(userId: string, fields: NutritionFields, now: Date) {
  const values = {
    id: crypto.randomUUID(),
    userId,
    ...fields,
    updatedAt: now,
  };

  await db
    .insert(nutritionResults)
    .values(values)
    .onConflictDoUpdate({
      target: nutritionResults.userId,
      set: { ...values, id: undefined },
    });
}

/**
 * GET /api/profile
 *
 * Returns the current user's profile and nutrition results.
 * Returns { profile: null, nutrition: null } if the user hasn't completed onboarding.
 */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  const [profile, nutrition] = await Promise.all([
    db.query.userProfiles.findFirst({ where: eq(userProfiles.userId, userId) }),
    db.query.nutritionResults.findFirst({
      where: eq(nutritionResults.userId, userId),
    }),
  ]);

  return NextResponse.json({
    profile: profile ?? null,
    nutrition: nutrition ?? null,
  });
}

/**
 * POST /api/profile
 *
 * Saves (upserts) the user's profile and nutrition results after onboarding.
 *
 * Expected body:
 * {
 *   profile: UserProfile   // raw form data (height/weight may be in any unit)
 *   nutrition: NutritionResults
 * }
 *
 * Height and weight are converted to cm/kg before storage (canonical units).
 * Unit preferences will be stored separately once that schema column is added.
 */
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  const body = await request.json();
  const parsed = postProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { profile } = parsed.data;

  // Convert height and weight to metric
  const heightCm = heightToCm(profile.height.value, profile.height.unit, profile.height.inches ?? undefined);
  const weightKg = weightToKg(profile.weight.value, profile.weight.unit);
  const age = parseInt(profile.age);

  if (isNaN(heightCm) || heightCm < MIN_HEIGHT_CM || heightCm > MAX_HEIGHT_CM) {
    return NextResponse.json({ error: "Invalid height" }, { status: 400 });
  }
  if (isNaN(weightKg) || weightKg < MIN_WEIGHT_KG || weightKg > MAX_WEIGHT_KG) {
    return NextResponse.json({ error: "Invalid weight" }, { status: 400 });
  }
  if (isNaN(age) || age < MIN_AGE || age > MAX_AGE) {
    return NextResponse.json({ error: "Invalid age" }, { status: 400 });
  }

  const nutrition = calculateNutrition(profile);

  const now = new Date();

  try {
    await upsertProfile(userId, {
      height: heightCm,
      weight: weightKg,
      age,
      gender: profile.gender,
      activityLevel: profile.activityLevel,
      goal: profile.goal,
      goalPriority: profile.goalPriority,
    }, now);

    await upsertNutrition(userId, nutrition, now);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database error";
    console.error("[POST /api/profile] DB error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({ success: true, nutrition });
}

/**
 * PATCH /api/profile
 *
 * Updates the user's profile fields (in metric units) and recalculates nutrition.
 *
 * Expected body:
 * {
 *   heightCm: number
 *   weightKg: number
 *   age: number
 *   gender: string
 *   activityLevel: string
 *   goal: string
 *   goalPriority: string
 * }
 *
 * Returns { success: true, nutrition: NutritionResults }
 */
export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const body = await request.json();
  const parsed = patchProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const now = new Date();

  // Preferences-only update (no main profile fields)
  if (!("heightCm" in data)) {
    const prefSet: Record<string, string | Date> = { updatedAt: now };
    if (data.dietaryRestrictions !== undefined)
      prefSet.dietaryRestrictions = JSON.stringify(data.dietaryRestrictions);
    if (data.allergies !== undefined)
      prefSet.allergies = JSON.stringify(data.allergies);
    if (data.cuisinePreferences !== undefined)
      prefSet.cuisinePreferences = JSON.stringify(data.cuisinePreferences);

    await db
      .update(userProfiles)
      .set(prefSet)
      .where(eq(userProfiles.userId, userId));

    return NextResponse.json({ success: true });
  }

  // Full profile update
  const { heightCm: hCm, weightKg: wKg, age: ageNum, gender, activityLevel, goal, goalPriority,
          dietaryRestrictions, allergies, cuisinePreferences } = data;

  const nutrition = calculateNutritionFromMetric({
    heightCm: hCm, weightKg: wKg, age: ageNum,
    gender, activityLevel, goal, goalPriority,
  });

  await upsertProfile(userId, {
    height: hCm,
    weight: wKg,
    age: ageNum,
    gender,
    activityLevel,
    goal,
    goalPriority,
    dietaryRestrictions: dietaryRestrictions ? JSON.stringify(dietaryRestrictions) : null,
    allergies: allergies ? JSON.stringify(allergies) : null,
    cuisinePreferences: cuisinePreferences ? JSON.stringify(cuisinePreferences) : null,
  }, now);

  await upsertNutrition(userId, nutrition, now);

  return NextResponse.json({ success: true, nutrition });
}

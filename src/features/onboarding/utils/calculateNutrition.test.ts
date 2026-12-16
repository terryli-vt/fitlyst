import { describe, it, expect } from "vitest";
import {
  calculateNutritionFromMetric,
  calculateNutrition,
} from "./calculateNutrition";

// ── Helper: standard male profile ──────────────────────────────────────
const maleProfile = {
  heightCm: 180,
  weightKg: 80,
  age: 25,
  gender: "male",
  activityLevel: "moderate",
  goal: "maintain",
  goalPriority: "balanced",
};

// ── Helper: standard female profile ────────────────────────────────────
const femaleProfile = {
  heightCm: 165,
  weightKg: 60,
  age: 30,
  gender: "female",
  activityLevel: "light",
  goal: "cut",
  goalPriority: "balanced",
};

// ── BMR (Mifflin-St Jeor) ─────────────────────────────────────────────
describe("BMR calculation", () => {
  it("calculates male BMR correctly", () => {
    // 10*80 + 6.25*180 - 5*25 + 5 = 800 + 1125 - 125 + 5 = 1805
    const result = calculateNutritionFromMetric(maleProfile);
    expect(result.bmr).toBe(1805);
  });

  it("calculates female BMR correctly", () => {
    // 10*60 + 6.25*165 - 5*30 - 161 = 600 + 1031.25 - 150 - 161 = 1320.25 → 1320
    const result = calculateNutritionFromMetric(femaleProfile);
    expect(result.bmr).toBe(1320);
  });
});

// ── BMI ────────────────────────────────────────────────────────────────
describe("BMI calculation", () => {
  it("calculates BMI correctly", () => {
    // 80 / (1.8)^2 = 80 / 3.24 ≈ 24.7
    const result = calculateNutritionFromMetric(maleProfile);
    expect(result.bmi).toBeCloseTo(24.7, 1);
  });
});

// ── TDEE ───────────────────────────────────────────────────────────────
describe("TDEE calculation", () => {
  it("applies sedentary multiplier (1.2)", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      activityLevel: "sedentary",
      goal: "maintain",
    });
    // BMR 1805 * 1.2 = 2166
    expect(result.calories).toBe(Math.round(1805 * 1.2));
  });

  it("applies moderate multiplier (1.55)", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      activityLevel: "moderate",
      goal: "maintain",
    });
    // BMR 1805 * 1.55 = 2797.75 → 2798
    expect(result.calories).toBe(Math.round(1805 * 1.55));
  });

  it("applies very_active multiplier (1.9)", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      activityLevel: "very_active",
      goal: "maintain",
    });
    expect(result.calories).toBe(Math.round(1805 * 1.9));
  });

  it("defaults to sedentary multiplier for unknown activity level", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      activityLevel: "unknown",
      goal: "maintain",
    });
    expect(result.calories).toBe(Math.round(1805 * 1.2));
  });
});

// ── Goal-based calorie adjustments ─────────────────────────────────────
describe("goal calorie adjustments", () => {
  const baseTdee = Math.round(1805 * 1.55); // 2798

  it("bulk aggressive adds +400", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "bulk",
      goalPriority: "aggressive",
    });
    expect(result.calories).toBe(baseTdee + 400);
  });

  it("bulk balanced adds +325", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "bulk",
      goalPriority: "balanced",
    });
    expect(result.calories).toBe(baseTdee + 325);
  });

  it("bulk conservative adds +250", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "bulk",
      goalPriority: "conservative",
    });
    expect(result.calories).toBe(baseTdee + 250);
  });

  it("cut aggressive subtracts -500", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "cut",
      goalPriority: "aggressive",
    });
    expect(result.calories).toBe(baseTdee - 500);
  });

  it("cut balanced subtracts -400", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "cut",
      goalPriority: "balanced",
    });
    expect(result.calories).toBe(baseTdee - 400);
  });

  it("cut conservative subtracts -300", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "cut",
      goalPriority: "conservative",
    });
    expect(result.calories).toBe(baseTdee - 300);
  });

  it("maintain uses TDEE directly", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "maintain",
    });
    expect(result.calories).toBe(baseTdee);
  });
});

// ── Macro splits ───────────────────────────────────────────────────────
describe("macro splits", () => {
  it("uses 2.2g/kg protein for all goals", () => {
    const bulk = calculateNutritionFromMetric({ ...maleProfile, goal: "bulk", goalPriority: "balanced" });
    const cut = calculateNutritionFromMetric({ ...maleProfile, goal: "cut", goalPriority: "balanced" });
    const maintain = calculateNutritionFromMetric({ ...maleProfile, goal: "maintain" });
    // BMI ≈ 24.7 (≤ 25), uses actual weight: 80 * 2.2 = 176g
    expect(bulk.protein).toBe(176);
    expect(cut.protein).toBe(176);
    expect(maintain.protein).toBe(176);
  });

  it("fat is 25% of daily calories", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "maintain",
    });
    // TDEE = 1805 * 1.55 = 2798, fat = round(2798 * 0.25 / 9) = 78g
    expect(result.fat).toBe(Math.round((result.calories * 0.25) / 9));
  });

  it("fills remaining calories with carbs (within rounding tolerance)", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "maintain",
    });
    const reconstructed = result.protein * 4 + result.fat * 9 + result.carbs * 4;
    // Rounding individual macro grams can cause up to ~4 kcal difference
    expect(Math.abs(result.calories - reconstructed)).toBeLessThanOrEqual(4);
  });

  it("uses IBW-based protein when BMI > 25, fat stays 25% of calories", () => {
    const overweight = {
      ...maleProfile,
      weightKg: 110, // BMI = 110 / 3.24 ≈ 33.95
      goal: "maintain",
    };
    const heightM = 1.8;
    const ibw = 22 * heightM * heightM; // 22 * 3.24 = 71.28
    const result = calculateNutritionFromMetric(overweight);
    expect(result.protein).toBe(Math.round(ibw * 2.2));
    expect(result.fat).toBe(Math.round((result.calories * 0.25) / 9));
  });

  it("enforces minimum 100g carbs", () => {
    // Very low calorie scenario: small female, sedentary, aggressive cut
    const result = calculateNutritionFromMetric({
      heightCm: 150,
      weightKg: 50,
      age: 40,
      gender: "female",
      activityLevel: "sedentary",
      goal: "cut",
      goalPriority: "aggressive",
    });
    expect(result.carbs).toBeGreaterThanOrEqual(100);
  });
});

// ── Minimum calorie floor ──────────────────────────────────────────────
describe("minimum calorie floor", () => {
  it("enforces 1500 kcal minimum for males", () => {
    const result = calculateNutritionFromMetric({
      heightCm: 160,
      weightKg: 50,
      age: 50,
      gender: "male",
      activityLevel: "sedentary",
      goal: "cut",
      goalPriority: "aggressive",
    });
    expect(result.calories).toBeGreaterThanOrEqual(1500);
  });

  it("enforces 1200 kcal minimum for females", () => {
    const result = calculateNutritionFromMetric({
      heightCm: 150,
      weightKg: 45,
      age: 50,
      gender: "female",
      activityLevel: "sedentary",
      goal: "cut",
      goalPriority: "aggressive",
    });
    expect(result.calories).toBeGreaterThanOrEqual(1200);
  });
});

// ── Corner cases ───────────────────────────────────────────────────────
describe("corner cases", () => {
  // BMI = 25 boundary: weight / height² = 25 → should use actual weight (not IBW)
  it("BMI exactly 25 uses actual weight, not IBW", () => {
    // height 1.8m, weight = 25 * 1.8² = 81kg → BMI = 25.0
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      weightKg: 81,
      heightCm: 180,
      goal: "maintain",
    });
    // BMI = 81 / 3.24 = 25.0 — code checks bmi > 25, so 25.0 uses actual weight
    expect(result.protein).toBe(Math.round(81 * 2.2));
    expect(result.fat).toBe(Math.round((result.calories * 0.25) / 9));
  });

  it("BMI just above 25 switches to IBW for protein only", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      weightKg: 82,
      heightCm: 180,
      goal: "maintain",
    });
    // BMI = 82 / 3.24 ≈ 25.3 > 25 → protein uses IBW = 22 * 1.8² = 71.28
    const ibw = 22 * 1.8 * 1.8;
    expect(result.protein).toBe(Math.round(ibw * 2.2));
    expect(result.fat).toBe(Math.round((result.calories * 0.25) / 9));
  });

  it("height = 0 results in Infinity BMI but does not throw", () => {
    // Division by zero: BMI = weight / 0² = Infinity
    const result = calculateNutritionFromMetric({
      heightCm: 0,
      weightKg: 70,
      age: 25,
      gender: "male",
      activityLevel: "sedentary",
      goal: "maintain",
      goalPriority: "balanced",
    });
    expect(result.bmi).toBe(Infinity);
    // IBW = 22 * 0 = 0 → protein based on IBW = 0
    expect(result.protein).toBe(0);
    // Fat is 25% of post-floor calories (1500 kcal male floor) = round(1500*0.25/9) = 42g
    expect(result.fat).toBe(Math.round((result.calories * 0.25) / 9));
  });

  it("weight = 0 produces 0 BMI and hits calorie floor", () => {
    const result = calculateNutritionFromMetric({
      heightCm: 180,
      weightKg: 0,
      age: 25,
      gender: "male",
      activityLevel: "sedentary",
      goal: "maintain",
      goalPriority: "balanced",
    });
    expect(result.bmi).toBe(0);
    expect(result.calories).toBeGreaterThanOrEqual(1500);
  });

  it("age = 0 produces valid results", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      age: 0,
    });
    // BMR = 10*80 + 6.25*180 - 5*0 + 5 = 1930
    expect(result.bmr).toBe(1930);
  });

  it("empty string gender is treated as male (+5)", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      gender: "",
    });
    // baseBmr + 5 (not female branch)
    expect(result.bmr).toBe(1805);
    // Calorie floor: male = 1500
    expect(result.calories).toBeGreaterThanOrEqual(1500);
  });

  it("unrecognized gender is treated as male (+5)", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      gender: "other",
    });
    expect(result.bmr).toBe(1805);
  });

  it("empty string goal is treated as maintain", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "",
    });
    const maintainResult = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "maintain",
    });
    expect(result.calories).toBe(maintainResult.calories);
  });

  it("empty string goalPriority with bulk uses balanced surplus (+325)", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "bulk",
      goalPriority: "",
    });
    const baseTdee = Math.round(1805 * 1.55);
    expect(result.calories).toBe(baseTdee + 325);
  });

  it("empty string goalPriority with cut uses balanced deficit (-400)", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      goal: "cut",
      goalPriority: "",
    });
    const baseTdee = Math.round(1805 * 1.55);
    expect(result.calories).toBe(baseTdee - 400);
  });

  it("applies light multiplier (1.375)", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      activityLevel: "light",
      goal: "maintain",
    });
    expect(result.calories).toBe(Math.round(1805 * 1.375));
  });

  it("applies active multiplier (1.725)", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      activityLevel: "active",
      goal: "maintain",
    });
    expect(result.calories).toBe(Math.round(1805 * 1.725));
  });

  it("empty string activityLevel falls back to sedentary", () => {
    const result = calculateNutritionFromMetric({
      ...maleProfile,
      activityLevel: "",
      goal: "maintain",
    });
    expect(result.calories).toBe(Math.round(1805 * 1.2));
  });

  it("carb floor triggers when remaining calories < 400 kcal, calories recalculated", () => {
    // Old sedentary female hitting 1200 kcal floor: protein (58kg×2.2=128g=512kcal) +
    // fat (25%×1200/9=33g=297kcal) = 809kcal, leaving only 391kcal → 98g raw carbs < 100g floor
    const result = calculateNutritionFromMetric({
      heightCm: 160,
      weightKg: 58,
      age: 75,
      gender: "female",
      activityLevel: "sedentary",
      goal: "cut",
      goalPriority: "aggressive",
    });
    expect(result.carbs).toBe(100);
    // When carb floor triggers (carbsGrams > rawCarbsGrams), calories are recalculated
    const macroSum = result.protein * 4 + result.fat * 9 + 100 * 4;
    expect(result.calories).toBe(macroSum);
  });

  it("calorie floor and carb floor interact correctly", () => {
    // 70yo sedentary female with aggressive cut → hits 1200 kcal floor AND 100g carb floor
    // protein (60kg×2.2=132g=528kcal) + fat (25%×1200/9=33g=297kcal) = 825kcal,
    // leaving 375kcal → 94g raw carbs < 100g floor → calories recalculated to 1225
    const result = calculateNutritionFromMetric({
      heightCm: 160,
      weightKg: 60,
      age: 70,
      gender: "female",
      activityLevel: "sedentary",
      goal: "cut",
      goalPriority: "aggressive",
    });
    expect(result.calories).toBeGreaterThanOrEqual(1200);
    expect(result.carbs).toBeGreaterThanOrEqual(100);
    // Final calories must equal sum of macros
    const macroSum = result.protein * 4 + result.fat * 9 + result.carbs * 4;
    expect(result.calories).toBe(macroSum);
  });
});

// ── calculateNutrition (string-based wrapper) ──────────────────────────
describe("calculateNutrition (string wrapper)", () => {
  it("converts imperial inputs and produces correct results", () => {
    const result = calculateNutrition({
      height: { value: "5", unit: "ft", inches: "11" },
      weight: { value: "176", unit: "lb" },
      age: "25",
      gender: "male",
      activityLevel: "moderate",
      goal: "bulk",
      goalPriority: "balanced",
    });
    expect(result.bmr).toBeGreaterThan(0);
    expect(result.calories).toBeGreaterThan(result.bmr);
    expect(result.protein).toBeGreaterThan(0);
    expect(result.carbs).toBeGreaterThanOrEqual(100);
    expect(result.fat).toBeGreaterThan(0);
  });

  it("converts metric inputs correctly", () => {
    const result = calculateNutrition({
      height: { value: "180", unit: "cm" },
      weight: { value: "80", unit: "kg" },
      age: "25",
      gender: "male",
      activityLevel: "moderate",
      goal: "maintain",
      goalPriority: "balanced",
    });
    // Should match calculateNutritionFromMetric with same values
    const directResult = calculateNutritionFromMetric(maleProfile);
    expect(result).toEqual(directResult);
  });
});

import { describe, it, expect } from "vitest";
import { sortMeals } from "./MealRecommendations";
import type { MealIdea } from "@/features/onboarding/types";

function meal(mealType: MealIdea["mealType"], name: string): MealIdea {
  return {
    mealType,
    name,
    description: "test",
    macros: { calories: 100, protein: 10, carbs: 10, fat: 5 },
  };
}

describe("sortMeals", () => {
  it("sorts meals according to the predefined order", () => {
    const input = [
      meal("snack", "S"),
      meal("dinner", "D"),
      meal("breakfast", "B"),
      meal("lunch", "L"),
    ];
    const result = sortMeals(input).map((m) => m.mealType);
    expect(result).toEqual(["lunch", "breakfast", "snack", "dinner"]);
  });

  it("does not modify the original array", () => {
    const input = [meal("snack", "S"), meal("breakfast", "B")];
    sortMeals(input);
    expect(input.map((m) => m.mealType)).toEqual(["snack", "breakfast"]);
  });
});

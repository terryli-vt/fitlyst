import type { NutritionResults, MealIdea } from "@/features/onboarding/types";
import type { DBNutrition } from "@/features/profile/types";

export function formatNutrition(n: NutritionResults | DBNutrition): string {
  return [
    "📊 Daily Nutrition Targets",
    "─────────────────────────",
    `Calories:      ${n.calories} kcal`,
    `Protein:       ${n.protein} g/day`,
    `Carbohydrates: ${n.carbs} g/day`,
    `Fat:           ${n.fat} g/day`,
    "",
    `BMI: ${n.bmi}`,
    `BMR: ${Math.round(n.bmr)} kcal`,
  ].join("\n");
}

export function formatMeal(meal: MealIdea): string {
  const lines = [
    `🍽️ ${meal.name} (${meal.mealType})`,
    "─────────────────────────",
    meal.description,
    "",
    `Calories: ${meal.macros.calories} kcal`,
    `Protein: ${meal.macros.protein}g | Carbs: ${meal.macros.carbs}g | Fat: ${meal.macros.fat}g`,
  ];

  if (meal.cookingInstructions?.length) {
    lines.push("", "Cooking Instructions:");
    meal.cookingInstructions.forEach((step, i) => {
      lines.push(`  ${i + 1}. ${step}`);
    });
  }

  return lines.join("\n");
}

export function formatAllMeals(meals: MealIdea[]): string {
  return [
    "🍽️ Meal Recommendations",
    "═════════════════════════",
    "",
    meals.map(formatMeal).join("\n\n"),
  ].join("\n");
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

"use client";

import type { NutritionResults, MealIdea, DietaryPreferences } from "../types";
import NutritionStat from "@/components/NutritionStat";
import AdjustmentTips from "@/components/AdjustmentTips";
import MealRecommendations from "@/features/profile/components/MealRecommendations";
import CopyButton from "@/components/CopyButton";
import { formatNutrition } from "@/lib/clipboard";

interface ResultsViewProps {
  results: NutritionResults;
  initialMeals: MealIdea[] | null;
  initialRemainingGenerations: number;
  preferences: DietaryPreferences;
  onBeforeGenerate: () => Promise<DietaryPreferences | null>;
}

export function ResultsView({
  results,
  initialMeals,
  initialRemainingGenerations,
  preferences,
  onBeforeGenerate,
}: ResultsViewProps) {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">Your Nutrition Plan</h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm">Based on your profile, here are your daily recommendations</p>
      </div>

      {/* Nutrition Stats */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">Daily Targets</h3>
          <CopyButton getText={() => formatNutrition(results)} label="Copy Results" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <NutritionStat label="Daily Calories" value={results.calories} unit="kcal" colorClass="bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300" />
          <NutritionStat label="Protein" value={results.protein} unit="g/day" colorClass="bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" />
          <NutritionStat label="Carbohydrates" value={results.carbs} unit="g/day" colorClass="bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300" />
          <NutritionStat label="Fat" value={results.fat} unit="g/day" colorClass="bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300" />
        </div>
      </div>

      {/* BMI & BMR */}
      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
        <div className="bg-gray-50 dark:bg-gray-700 rounded-xl px-4 py-3">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wide mb-0.5">BMI</p>
          <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{results.bmi}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Body Mass Index</p>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700 rounded-xl px-4 py-3">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wide mb-0.5">BMR</p>
          <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">
            {Math.round(results.bmr)}{" "}
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">kcal</span>
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Basal Metabolic Rate</p>
        </div>
      </div>

      <AdjustmentTips />

      {/* Meal Recommendations */}
      <MealRecommendations
        initialMeals={initialMeals}
        nutrition={results}
        initialRemainingGenerations={initialRemainingGenerations}
        preferences={preferences}
        onBeforeGenerate={onBeforeGenerate}
      />
    </div>
  );
}

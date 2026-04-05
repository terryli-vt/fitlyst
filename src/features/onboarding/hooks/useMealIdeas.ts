"use client";

import { useState, useEffect } from "react";
import { DAILY_GENERATION_LIMIT } from "@/lib/constants";
import type { MealIdea, DietaryPreferences } from "../types";

const EMPTY_PREFERENCES: DietaryPreferences = {
  dietaryRestrictions: [],
  allergies: [],
  cuisinePreferences: [],
};

/**
 * Fetches existing meal ideas and remaining quota on mount.
 * Also manages saved dietary preferences and the preference-saving flow.
 * Generation state (isGenerating, error, meals) is owned by MealRecommendations.
 */
export function useMealIdeas(initialPreferences?: DietaryPreferences) {
  const [initialMeals, setInitialMeals] = useState<MealIdea[] | null>(null);
  const [initialRemainingGenerations, setInitialRemainingGenerations] = useState<number>(DAILY_GENERATION_LIMIT);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [savedPreferences, setSavedPreferences] = useState<DietaryPreferences>(
    initialPreferences ?? EMPTY_PREFERENCES,
  );

  useEffect(() => {
    fetch("/api/meal-ideas")
      .then((res) => res.json())
      .then((data) => {
        if (data.meals && data.meals.length > 0) setInitialMeals(data.meals);
        if (typeof data.remainingGenerations === "number") setInitialRemainingGenerations(data.remainingGenerations);
      })
      .catch(() => {
        // Silently ignore — user simply hasn't generated ideas yet
      });
  }, []);

  const savePreferences = async (preferences: DietaryPreferences) => {
    setIsSavingPrefs(true);
    try {
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dietaryRestrictions: preferences.dietaryRestrictions,
          allergies: preferences.allergies,
          cuisinePreferences: preferences.cuisinePreferences,
        }),
      });
      setSavedPreferences(preferences);
    } catch {
      // Non-fatal — still proceed with generation
    } finally {
      setIsSavingPrefs(false);
    }
  };

  return {
    initialMeals,
    initialRemainingGenerations,
    isSavingPrefs,
    savedPreferences,
    savePreferences,
  };
}

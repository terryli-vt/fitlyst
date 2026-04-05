// useOnboarding is a custom React hook that manages the state and logic for the onboarding flow
// It centralizes all the state related to the user's profile, the current step of the questionnaire, and the results calculation.
// By using this hook in the onboarding page component, we can keep the component clean and focused on rendering, while all the logic is handled in this reusable hook. This also allows us to easily extend or modify the onboarding logic in the future without having to change the component code.
// If you use useState in a component, then the state is local to that component and not reusable.
"use client";

import { useState, useEffect } from "react";
import { getErrorMessage } from "@/lib/error";
import type { UserProfile, NutritionResults } from "../types";
import { STEPS } from "../config";
import { resolveGoalPriority, isGoalPriorityValid } from "../utils/profileValidation";

const STORAGE_KEY = "fitlyst_onboarding";

interface PersistedState {
  profile: UserProfile;
  currentStep: number;
  heightUnit: "cm" | "ft";
  weightUnit: "kg" | "lb";
}

function loadFromStorage(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return {};
  }
}

function saveToStorage(state: PersistedState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

function clearStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Custom hook for onboarding flow state management
 * Hooks let you hook into React features from function components.
 *
 * Manages all state and handlers for the multi-step onboarding questionnaire.
 * Future: Could be extended to handle loading/saving from API when authentication is added.
 */
export function useOnboarding() {
  const saved = loadFromStorage();

  const [currentStep, setCurrentStep] = useState(saved.currentStep ?? 0);
  const [showResults, setShowResults] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [results, setResults] = useState<NutritionResults | null>(null);

  const [profile, setProfile] = useState<UserProfile>(
    saved.profile ?? {
      height: { value: "", unit: "cm" },
      weight: { value: "", unit: "kg" },
      age: "",
      gender: "",
      activityLevel: "",
      goal: "",
      goalPriority: "",
    },
  );

  // Unit preferences for height and weight
  const [heightUnit, setHeightUnit] = useState<"cm" | "ft">(
    saved.heightUnit ?? "cm",
  );
  const [weightUnit, setWeightUnit] = useState<"kg" | "lb">(
    saved.weightUnit ?? "kg",
  );

  // Persist state to localStorage whenever it changes
  useEffect(() => {
    saveToStorage({ profile, currentStep, heightUnit, weightUnit });
  }, [profile, currentStep, heightUnit, weightUnit]);

  /**
   * Handle answer input changes
   * Updates the profile state with the new answer
   */
  const handleAnswerChange = (
    key: keyof UserProfile,
    value: string | { value: string; unit: string; inches?: string },
  ) => {
    setProfile((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  /**
   * Handle height unit change
   * Note: Conversion logic is handled in HeightInput component
   */
  const handleHeightUnitChange = (newUnit: "cm" | "ft") => {
    setHeightUnit(newUnit);
  };

  /**
   * Handle weight unit change
   * Note: Conversion logic is handled in WeightInput component
   */
  const handleWeightUnitChange = (newUnit: "kg" | "lb") => {
    setWeightUnit(newUnit);
  };

  /**
   * Validate current step before proceeding
   * Returns true if the current step has a valid answer
   */
  const validateCurrentStep = (): boolean => {
    const step = STEPS[currentStep];

    if (step.type === "height") {
      if (heightUnit === "cm") {
        const heightValue = parseFloat(profile.height.value);
        return (
          profile.height.value !== "" && heightValue > 0 && heightValue <= 300 // Maximum height: 300 cm
        );
      } else {
        // For imperial, need both feet and inches
        const feet = parseFloat(profile.height.value) || 0;
        const inches = parseFloat(profile.height.inches || "0") || 0;
        // Convert to cm for validation: 300 cm = 9 feet 10.11 inches
        // We'll allow up to 9 feet 10 inches (9'10")
        const totalInches = feet * 12 + inches;
        const maxInches = 300 / 2.54; // ~118.11 inches
        return (
          profile.height.value !== "" &&
          profile.height.inches !== "" &&
          feet > 0 &&
          inches >= 0 &&
          totalInches <= maxInches
        );
      }
    }

    if (step.type === "weight") {
      const weightValue = parseFloat(profile.weight.value);
      if (weightUnit === "kg") {
        return (
          profile.weight.value !== "" && weightValue > 0 && weightValue <= 500 // Maximum weight: 500 kg
        );
      } else {
        // For lb: 500 kg = 1102.31 lb
        const maxLb = 500 * 2.20462; // ~1102.31 lb
        return (
          profile.weight.value !== "" && weightValue > 0 && weightValue <= maxLb
        );
      }
    }

    if (step.type === "number") {
      const ageValue = parseFloat(profile.age);
      return (
        profile.age !== "" && ageValue > 0 && ageValue <= 120 // Maximum age: 120
      );
    }

    if (step.type === "gender") {
      return profile.gender !== "";
    }

    // "activity" was previously called "select" — renamed to be descriptive
    if (step.type === "activity") {
      return profile.activityLevel !== "";
    }

    if (step.type === "goal") {
      return profile.goal !== "";
    }

    if (step.type === "goalPriority") {
      return isGoalPriorityValid(profile.goal, profile.goalPriority);
    }

    return false;
  };

  /**
   * Navigate to next step.
   * On the last step, saves profile + nutrition to the API (showing a loading screen),
   * then reveals the results page on success.
   * Uses upsert, so re-submitting after "Edit Answers" will update existing data.
   */
  const handleNext = async () => {
    if (!validateCurrentStep()) return;

    // "maintain" has no goalPriority — skip that step and submit from the goal step
    const isLastStep = currentStep === STEPS.length - 1;
    const skipToSubmit =
      STEPS[currentStep].type === "goal" && profile.goal === "maintain";

    if (isLastStep || skipToSubmit) {
      // goalPriority is meaningless for maintain; default to "balanced" so the
      // API schema is satisfied and the DB value is consistent.
      const profileToSave = {
        ...profile,
        goalPriority: resolveGoalPriority(profile.goal, profile.goalPriority) as UserProfile["goalPriority"],
      };
      setIsSaving(true);
      setSaveError(null);
      try {
        const res = await fetch("/api/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile: profileToSave }),
        });
        if (!res.ok) {
          let errorMsg = "Failed to save profile";
          try {
            const data = await res.json();
            if (data?.error) errorMsg = typeof data.error === "string" ? data.error : JSON.stringify(data.error);
          } catch { /* empty body or non-JSON response */ }
          throw new Error(errorMsg);
        }
        const data = await res.json();
        setResults(data.nutrition);
        clearStorage();
        setShowResults(true);
      } catch (err: unknown) {
        setSaveError(getErrorMessage(err, "Failed to save profile"));
      } finally {
        setIsSaving(false);
      }
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  /**
   * Navigate to previous step.
   * From the results view, goes back to the last questionnaire step.
   */
  const handlePrevious = () => {
    if (showResults) {
      setShowResults(false);
      // maintain skips goalPriority on the way forward, so skip it on the way back too
      const lastStep = profile.goal === "maintain" ? STEPS.length - 2 : STEPS.length - 1;
      setCurrentStep(lastStep);
      return;
    }
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  return {
    // State
    currentStep,
    showResults,
    isSaving,
    saveError,
    profile,
    heightUnit,
    weightUnit,
    results,

    // Handlers
    handleAnswerChange,
    handleHeightUnitChange,
    handleWeightUnitChange,
    handleNext,
    handlePrevious,
    validateCurrentStep,
  };
}

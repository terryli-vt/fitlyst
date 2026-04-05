"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import { useOnboarding } from "@/features/onboarding/hooks/useOnboarding";
import { useMealIdeas } from "@/features/onboarding/hooks/useMealIdeas";
import { STEPS } from "@/features/onboarding/config";
import { ProgressBar } from "@/features/onboarding/components/ProgressBar";
import { StepContent } from "@/features/onboarding/components/StepContent";
import { ResultsView } from "@/features/onboarding/components/ResultsView";
import DietaryPreferencesModal from "@/components/DietaryPreferencesModal";
import type { DietaryPreferences } from "@/features/onboarding/types";

const EMPTY_PREFERENCES: DietaryPreferences = {
  dietaryRestrictions: [],
  allergies: [],
  cuisinePreferences: [],
};

export default function OnboardingClient() {
  const router = useRouter();

  const {
    currentStep,
    showResults,
    isSaving,
    saveError,
    profile,
    heightUnit,
    weightUnit,
    results,
    handleAnswerChange,
    handleHeightUnitChange,
    handleWeightUnitChange,
    handleNext,
    handlePrevious,
    validateCurrentStep,
  } = useOnboarding();

  const {
    initialMeals,
    initialRemainingGenerations,
    isSavingPrefs,
    savedPreferences,
    savePreferences,
  } = useMealIdeas();

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const resolverRef = useRef<((prefs: DietaryPreferences | null) => void) | null>(null);

  /**
   * Called by MealRecommendations before generating.
   * Opens the dietary preferences modal and returns the confirmed preferences,
   * or null if the user closes the modal without confirming.
   */
  const onBeforeGenerate = (): Promise<DietaryPreferences | null> => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setModalOpen(true);
    });
  };

  const handleModalConfirm = async (preferences: DietaryPreferences) => {
    await savePreferences(preferences);
    setModalOpen(false);
    resolverRef.current?.(preferences);
    resolverRef.current = null;
  };

  const handleModalSkip = () => {
    setModalOpen(false);
    resolverRef.current?.(EMPTY_PREFERENCES);
    resolverRef.current = null;
  };

  const handleModalClose = () => {
    setModalOpen(false);
    resolverRef.current?.(null);
    resolverRef.current = null;
  };

  if (isSaving) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white dark:from-gray-900 dark:to-gray-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-lg font-medium text-teal-700 dark:text-teal-400">
            Calculating your nutrition plan...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
    <DietaryPreferencesModal
      isOpen={modalOpen}
      initialPreferences={savedPreferences}
      isSaving={isSavingPrefs}
      onConfirm={handleModalConfirm}
      onSkip={handleModalSkip}
      onClose={handleModalClose}
    />
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white dark:from-gray-900 dark:to-gray-950 flex flex-col">
      <Navbar showLogin={false} />

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className={`w-full ${showResults ? "max-w-4xl" : "max-w-2xl"}`}>
          {!showResults && (
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                Tell us more about yourself
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                We&apos;ll use this to personalise your nutrition plan.
              </p>
            </div>
          )}

          {!showResults && (
            <ProgressBar currentStep={currentStep} totalSteps={STEPS.length} />
          )}

          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 mb-8">
            {showResults && results ? (
              <ResultsView
                results={results}
                initialMeals={initialMeals}
                initialRemainingGenerations={initialRemainingGenerations}
                preferences={savedPreferences}
                onBeforeGenerate={onBeforeGenerate}
              />
            ) : (
              <StepContent
                step={STEPS[currentStep]}
                profile={profile}
                heightUnit={heightUnit}
                weightUnit={weightUnit}
                onAnswerChange={handleAnswerChange}
                onHeightUnitChange={handleHeightUnitChange}
                onWeightUnitChange={handleWeightUnitChange}
              />
            )}
          </div>

          {/* Navigation Buttons */}
          {!showResults && (
            <>
              <div className="flex justify-between">
                <button
                  onClick={handlePrevious}
                  disabled={currentStep === 0}
                  className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors ${
                    currentStep === 0
                      ? "text-gray-400 dark:text-gray-600 cursor-not-allowed"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                  }`}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </button>

                <button
                  onClick={handleNext}
                  disabled={!validateCurrentStep() || isSaving}
                  className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium text-white transition-colors ${
                    validateCurrentStep() && !isSaving
                      ? "bg-teal-600 hover:bg-teal-700"
                      : "bg-gray-300 dark:bg-gray-600 cursor-not-allowed"
                  }`}
                >
                  {currentStep === STEPS.length - 1 ? "View Results" : "Next"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              {saveError && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400 text-sm">
                  <p>{saveError}</p>
                  <button
                    onClick={handleNext}
                    disabled={!validateCurrentStep()}
                    className="mt-1.5 font-medium underline hover:no-underline disabled:opacity-50"
                  >
                    Retry
                  </button>
                </div>
              )}
            </>
          )}

          {/* Results View Actions */}
          {showResults && (
            <>
              <div className="flex justify-center gap-4">
                <button
                  onClick={handlePrevious}
                  className="px-6 py-3 rounded-lg font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Edit Answers
                </button>
                <button
                  onClick={() => router.push("/")}
                  className="px-6 py-3 rounded-lg font-medium text-white bg-teal-600 hover:bg-teal-700 transition-colors"
                >
                  Done
                </button>
                <button
                  onClick={() => router.push("/profile")}
                  className="px-6 py-3 rounded-lg font-medium text-white bg-teal-800 hover:bg-teal-900 transition-colors"
                >
                  Go to Profile
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
    </>
  );
}

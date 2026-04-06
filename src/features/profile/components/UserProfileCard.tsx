"use client";

import { useState, useEffect } from "react";
import { getErrorMessage } from "@/lib/error";
import Link from "next/link";
import { Pencil } from "lucide-react";
import type { DBProfile, DBNutrition } from "../types";
import { CM_PER_INCH, LB_PER_KG, KG_PER_LB } from "@/lib/units";
import { MIN_HEIGHT_CM, MAX_HEIGHT_CM, MIN_WEIGHT_KG, MAX_WEIGHT_KG, MIN_AGE, MAX_AGE } from "@/lib/constants";
import { resolveGoalPriority, validateRequiredProfileFields } from "@/features/onboarding/utils/profileValidation";
import ProfileDisplayView from "./ProfileDisplayView";
import ProfileEditForm, { type EditFormState } from "./ProfileEditForm";

interface UserProfileCardProps {
  profile: DBProfile | null;
  onSaved: (profile: DBProfile, nutrition: DBNutrition) => void;
  editDisabled?: boolean;
}

function buildInitialForm(profile: DBProfile | null): EditFormState {
  return {
    heightCm: profile?.height?.toString() ?? "",
    heightFt: "",
    heightIn: "",
    weightKg: profile?.weight?.toString() ?? "",
    weightLb: "",
    age: profile?.age?.toString() ?? "",
    gender: profile?.gender ?? "",
    activityLevel: profile?.activityLevel ?? "",
    goal: profile?.goal ?? "",
    goalPriority: profile?.goalPriority ?? "",
  };
}

export default function UserProfileCard({ profile, onSaved, editDisabled = false }: UserProfileCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [heightUnit, setHeightUnit] = useState<"cm" | "ft">("cm");
  const [weightUnit, setWeightUnit] = useState<"kg" | "lb">("kg");
  const [editForm, setEditForm] = useState<EditFormState>(() => buildInitialForm(profile));
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  // Warn on browser-level navigation (refresh, close tab) when form is dirty
  useEffect(() => {
    if (!isEditing || !isDirty) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isEditing, isDirty]);

  const handleEdit = () => {
    setHeightUnit("cm");
    setWeightUnit("kg");
    setEditForm(buildInitialForm(profile));
    setSaveError(null);
    setIsDirty(false);
    setIsEditing(true);
  };

  const handleCancel = () => {
    if (isDirty && !window.confirm("You have unsaved changes. Discard them?")) return;
    setSaveError(null);
    setIsDirty(false);
    setIsEditing(false);
  };

  const updateForm = (updater: (f: EditFormState) => EditFormState) => {
    setIsDirty(true);
    setEditForm(updater);
  };

  const handleHeightUnitToggle = () => {
    const newUnit = heightUnit === "cm" ? "ft" : "cm";
    if (heightUnit === "cm") {
      const cm = parseFloat(editForm.heightCm);
      if (cm > 0) {
        const totalInches = cm / CM_PER_INCH;
        const ft = Math.floor(totalInches / 12);
        const inches = Math.round(totalInches % 12);
        updateForm((f) => ({ ...f, heightFt: ft.toString(), heightIn: inches.toString() }));
      }
    } else {
      const ft = parseFloat(editForm.heightFt) || 0;
      const inches = parseFloat(editForm.heightIn) || 0;
      if (ft > 0 || inches > 0) {
        const cm = Math.round((ft * 12 + inches) * CM_PER_INCH);
        updateForm((f) => ({ ...f, heightCm: cm.toString() }));
      }
    }
    setHeightUnit(newUnit);
  };

  const handleWeightUnitToggle = () => {
    const newUnit = weightUnit === "kg" ? "lb" : "kg";
    if (weightUnit === "kg") {
      const kg = parseFloat(editForm.weightKg);
      if (kg > 0) {
        const lb = Math.round(kg * LB_PER_KG * 10) / 10;
        updateForm((f) => ({ ...f, weightLb: lb.toString() }));
      }
    } else {
      const lb = parseFloat(editForm.weightLb);
      if (lb > 0) {
        const kg = Math.round(lb * KG_PER_LB * 10) / 10;
        updateForm((f) => ({ ...f, weightKg: kg.toString() }));
      }
    }
    setWeightUnit(newUnit);
  };

  const handleSave = async () => {
    const { age, gender, activityLevel, goal } = editForm;
    const goalPriority = resolveGoalPriority(goal, editForm.goalPriority);

    const resolvedHeightCm =
      heightUnit === "cm"
        ? parseFloat(editForm.heightCm)
        : Math.round(
            (parseFloat(editForm.heightFt || "0") * 12 + parseFloat(editForm.heightIn || "0")) * CM_PER_INCH,
          );

    const resolvedWeightKg =
      weightUnit === "kg"
        ? parseFloat(editForm.weightKg)
        : Math.round(parseFloat(editForm.weightLb || "0") * KG_PER_LB * 10) / 10;

    const fieldError = validateRequiredProfileFields({ gender, activityLevel, goal, goalPriority });
    if (fieldError) { setSaveError(fieldError); return; }

    const ageNum = parseInt(age);
    if (!resolvedHeightCm || resolvedHeightCm < MIN_HEIGHT_CM || resolvedHeightCm > MAX_HEIGHT_CM) {
      setSaveError(`Height must be between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm.`); return;
    }
    if (!resolvedWeightKg || resolvedWeightKg < MIN_WEIGHT_KG || resolvedWeightKg > MAX_WEIGHT_KG) {
      setSaveError(`Weight must be between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`); return;
    }
    if (!age || isNaN(ageNum) || ageNum < MIN_AGE || ageNum > MAX_AGE) {
      setSaveError(`Age must be between ${MIN_AGE} and ${MAX_AGE}.`); return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ heightCm: resolvedHeightCm, weightKg: resolvedWeightKg, age: ageNum, gender, activityLevel, goal, goalPriority }),
      });

      if (!response.ok) {
        const data = await response.json();
        setSaveError(data.error ?? "Failed to save profile.");
        return;
      }

      const data = await response.json();
      onSaved(
        {
          height: resolvedHeightCm,
          weight: resolvedWeightKg,
          age: ageNum,
          gender,
          activityLevel,
          goal,
          goalPriority,
          dietaryRestrictions: profile?.dietaryRestrictions ?? [],
          allergies: profile?.allergies ?? [],
          cuisinePreferences: profile?.cuisinePreferences ?? [],
        },
        data.nutrition,
      );

      setIsDirty(false);
      setIsEditing(false);
    } catch (err) {
      setSaveError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">User Profile</h2>
        {!isEditing && profile && (
          <div className="relative group">
            <button
              onClick={handleEdit}
              disabled={editDisabled}
              className="inline-flex items-center gap-1.5 text-sm text-teal-600 hover:text-teal-800 font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Pencil className="h-4 w-4" />
              Edit
            </button>
            {editDisabled && (
              <span className="pointer-events-none absolute right-0 top-full mt-1.5 w-max max-w-45 rounded-lg bg-gray-800 dark:bg-gray-700 px-2.5 py-1.5 text-center text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 z-10">
                Editing is disabled while generating meals
              </span>
            )}
          </div>
        )}
      </div>

      {profile && !isEditing && <ProfileDisplayView profile={profile} />}

      {!profile && !isEditing && (
        <p className="text-gray-400 dark:text-gray-500 text-sm">
          No profile data yet. Complete{" "}
          <Link href="/onboarding" className="text-teal-600 dark:text-teal-400 hover:underline">
            onboarding
          </Link>{" "}
          to get started.
        </p>
      )}

      {isEditing && (
        <ProfileEditForm
          editForm={editForm}
          heightUnit={heightUnit}
          weightUnit={weightUnit}
          updateForm={updateForm}
          onHeightUnitToggle={handleHeightUnitToggle}
          onWeightUnitToggle={handleWeightUnitToggle}
          isSaving={isSaving}
          saveError={saveError}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}

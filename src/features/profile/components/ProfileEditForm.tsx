import { Check, RefreshCw, X } from "lucide-react";
import {
  GENDER_OPTIONS,
  ACTIVITY_LEVELS,
  GOAL_OPTIONS,
  GOAL_PRIORITY_OPTIONS,
} from "@/features/onboarding/config";

export interface EditFormState {
  heightCm: string;
  heightFt: string;
  heightIn: string;
  weightKg: string;
  weightLb: string;
  age: string;
  gender: string;
  activityLevel: string;
  goal: string;
  goalPriority: string;
}

interface ProfileEditFormProps {
  editForm: EditFormState;
  heightUnit: "cm" | "ft";
  weightUnit: "kg" | "lb";
  updateForm: (updater: (f: EditFormState) => EditFormState) => void;
  onHeightUnitToggle: () => void;
  onWeightUnitToggle: () => void;
  isSaving: boolean;
  saveError: string | null;
  onSave: () => void;
  onCancel: () => void;
}

const inputClass =
  "w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white dark:bg-gray-700";
const labelClass =
  "block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1";

export default function ProfileEditForm({
  editForm,
  heightUnit,
  weightUnit,
  updateForm,
  onHeightUnitToggle,
  onWeightUnitToggle,
  isSaving,
  saveError,
  onSave,
  onCancel,
}: ProfileEditFormProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {/* Height */}
        <div className={heightUnit === "ft" ? "col-span-2" : ""}>
          <div className="flex items-center justify-between mb-1">
            <label className={labelClass} style={{ marginBottom: 0 }}>Height</label>
            <UnitToggle options={["cm", "ft"]} active={heightUnit} onToggle={onHeightUnitToggle} />
          </div>
          {heightUnit === "cm" ? (
            <input
              type="number"
              value={editForm.heightCm}
              onChange={(e) => updateForm((f) => ({ ...f, heightCm: e.target.value }))}
              className={inputClass}
              placeholder="175"
            />
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={editForm.heightFt}
                onChange={(e) => updateForm((f) => ({ ...f, heightFt: e.target.value }))}
                className={inputClass}
                placeholder="ft"
                min="0"
              />
              <input
                type="number"
                value={editForm.heightIn}
                onChange={(e) => updateForm((f) => ({ ...f, heightIn: e.target.value }))}
                className={inputClass}
                placeholder="in"
                min="0"
                max="11"
              />
            </div>
          )}
        </div>

        {/* Weight */}
        <div className={heightUnit === "ft" ? "col-span-2" : ""}>
          <div className="flex items-center justify-between mb-1">
            <label className={labelClass} style={{ marginBottom: 0 }}>Weight</label>
            <UnitToggle options={["kg", "lb"]} active={weightUnit} onToggle={onWeightUnitToggle} />
          </div>
          <input
            type="number"
            value={weightUnit === "kg" ? editForm.weightKg : editForm.weightLb}
            onChange={(e) =>
              weightUnit === "kg"
                ? updateForm((f) => ({ ...f, weightKg: e.target.value }))
                : updateForm((f) => ({ ...f, weightLb: e.target.value }))
            }
            className={inputClass}
            placeholder={weightUnit === "kg" ? "70" : "154"}
          />
        </div>

        <div>
          <label className={labelClass}>Age</label>
          <input
            type="number"
            value={editForm.age}
            onChange={(e) => updateForm((f) => ({ ...f, age: e.target.value }))}
            className={inputClass}
            placeholder="25"
          />
        </div>

        <div>
          <label className={labelClass}>Gender</label>
          <select
            value={editForm.gender}
            onChange={(e) => updateForm((f) => ({ ...f, gender: e.target.value }))}
            className={inputClass}
          >
            <option value="">Select…</option>
            {GENDER_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className={labelClass}>Activity Level</label>
        <select
          value={editForm.activityLevel}
          onChange={(e) => updateForm((f) => ({ ...f, activityLevel: e.target.value }))}
          className={inputClass}
        >
          <option value="">Select…</option>
          {ACTIVITY_LEVELS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className={editForm.goal === "maintain" ? "col-span-2" : ""}>
          <label className={labelClass}>Goal</label>
          <select
            value={editForm.goal}
            onChange={(e) =>
              updateForm((f) => ({
                ...f,
                goal: e.target.value,
                goalPriority: e.target.value === "maintain" ? "balanced" : f.goalPriority,
              }))
            }
            className={inputClass}
          >
            <option value="">Select…</option>
            {GOAL_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        {editForm.goal !== "maintain" && (
          <div>
            <label className={labelClass}>Priority</label>
            <select
              value={editForm.goalPriority}
              onChange={(e) => updateForm((f) => ({ ...f, goalPriority: e.target.value }))}
              className={inputClass}
            >
              <option value="">Select…</option>
              {GOAL_PRIORITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {saveError && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3 text-sm text-red-700 dark:text-red-400">
          <p>{saveError}</p>
          <button
            onClick={onSave}
            disabled={isSaving}
            className="mt-1.5 font-medium underline hover:no-underline disabled:opacity-50"
          >
            Retry
          </button>
        </div>
      )}

      <div className="flex gap-3 pt-1">
        <button
          onClick={onSave}
          disabled={isSaving}
          className="flex-1 inline-flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors disabled:opacity-50"
        >
          {isSaving ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              Saving…
            </>
          ) : (
            <>
              <Check className="h-4 w-4" />
              Save Changes
            </>
          )}
        </button>
        <button
          onClick={onCancel}
          disabled={isSaving}
          className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 text-sm font-medium px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 transition-colors"
        >
          <X className="h-4 w-4" />
          Cancel
        </button>
      </div>
    </div>
  );
}

function UnitToggle({
  options,
  active,
  onToggle,
}: {
  options: [string, string];
  active: string;
  onToggle: () => void;
}) {
  return (
    <div className="flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600 text-xs">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => opt !== active && onToggle()}
          className={`px-2 py-0.5 transition-colors ${
            opt === active
              ? "bg-teal-600 text-white"
              : "bg-white dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

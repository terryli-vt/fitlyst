import type { DBProfile } from "../types";
import {
  ACTIVITY_LEVELS,
  GOAL_OPTIONS,
  GOAL_PRIORITY_OPTIONS,
} from "@/features/onboarding/config";

const activityLevelLabels = Object.fromEntries(ACTIVITY_LEVELS.map((o) => [o.value, o.label]));
const goalLabels = Object.fromEntries(GOAL_OPTIONS.map((o) => [o.value, o.label]));
const goalPriorityLabels = Object.fromEntries(GOAL_PRIORITY_OPTIONS.map((o) => [o.value, o.label]));

export default function ProfileDisplayView({ profile }: { profile: DBProfile }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <ProfileField label="Height" value={`${profile.height} cm`} />
      <ProfileField label="Weight" value={`${profile.weight.toFixed(1)} kg`} />
      <ProfileField label="Age" value={`${profile.age} years`} />
      <ProfileField label="Gender" value={profile.gender === "male" ? "Male" : "Female"} />
      <ProfileField
        label="Activity Level"
        value={activityLevelLabels[profile.activityLevel] ?? profile.activityLevel}
        fullWidth
      />
      <ProfileField
        label="Goal"
        value={goalLabels[profile.goal] ?? profile.goal}
        fullWidth={profile.goal === "maintain"}
      />
      {profile.goal !== "maintain" && (
        <ProfileField
          label="Priority"
          value={goalPriorityLabels[profile.goalPriority] ?? profile.goalPriority}
        />
      )}
    </div>
  );
}

function ProfileField({
  label,
  value,
  fullWidth,
}: {
  label: string;
  value: string;
  fullWidth?: boolean;
}) {
  return (
    <div className={`bg-gray-50 dark:bg-gray-700 rounded-xl px-4 py-3 ${fullWidth ? "col-span-2" : ""}`}>
      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wide mb-0.5">{label}</p>
      <p className="text-gray-800 dark:text-gray-100 font-semibold text-sm">{value}</p>
    </div>
  );
}

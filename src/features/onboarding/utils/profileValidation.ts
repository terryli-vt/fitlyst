/**
 * Returns "balanced" when goal is "maintain", otherwise returns the passed goalPriority.
 * Centralizes the business rule: maintain has no meaningful priority preference.
 */
export function resolveGoalPriority(goal: string, goalPriority: string): string {
  return goal === "maintain" ? "balanced" : goalPriority;
}

/**
 * Returns true when goalPriority is valid for the given goal.
 * "maintain" has no goalPriority — it's always considered valid.
 */
export function isGoalPriorityValid(goal: string, goalPriority: string): boolean {
  return goal === "maintain" || goalPriority !== "";
}

/**
 * Validates the required select/text profile fields (gender, activityLevel, goal, goalPriority).
 * Returns an error message string, or null if all fields are valid.
 */
export function validateRequiredProfileFields({
  gender,
  activityLevel,
  goal,
  goalPriority,
}: {
  gender: string;
  activityLevel: string;
  goal: string;
  goalPriority: string;
}): string | null {
  if (!gender || !activityLevel || !goal) return "All fields are required.";
  if (!isGoalPriorityValid(goal, goalPriority)) return "All fields are required.";
  return null;
}

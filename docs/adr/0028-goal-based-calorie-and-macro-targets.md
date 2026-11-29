# ADR 0028: Goal-based calorie and macro targets, recalculated on a new weigh-in

## Status

Accepted.

## Context

The owner wants calories and macros to follow body weight for fat loss, muscle gain and maintenance, for men and women, with the goal switchable at any time. Targets are recalculated only when he enters a new weight himself; there are no weigh-in reminders. Formula v1 multiplied maintenance by a goal factor (0.9 / 1 / 1.05) and the calorie check on Progress used a rolling three-week window from today, so its suggestion changed as days passed and was hidden for 7 days when ignored. The research behind the numbers is in `docs/nutrition-diet-app-research.md`; only published figures and our own choices are used, no data from the paid apps.

## Decision

- Nutrition formula version 2 (`APP_VERSIONS.nutritionFormula`). Maintenance stays Mifflin–St Jeor × activity factor. Calories add the goal's planned weekly change at 7700 kcal/kg: fat loss −0.5 % of body weight a week, muscle gain and strength +0.25 %, maintenance (`general`) 0.
- Macros (`goalMacros`): protein 2.0 g/kg for fat loss, 1.8 for muscle gain and strength, 1.6 for maintenance; fat 25 % of calories and never under 15 %; carbs take the rest. When calories are tight, carbs give way first, then fat down to 15 %, protein last.
- Calorie floor 1200 kcal for women and 1500 kcal for men (1200 when sex is not set). A target the user already set lower is never raised to it.
- `suggestCalorieTarget` adds the goal's weekly change to the measured expenditure (logged intake vs smoothed weight change), re-splits macros at the latest trend weight, and still moves at most 300 kcal per suggestion.
- The Progress card is anchored to the latest weigh-in: its window ends on the latest weigh-in day (that day's diary is not counted), so it only changes when a new weight is entered, not overnight. "Ignore" hides it until a new or corrected weight (device preference `gym-local.calorie-check.dismissed-weigh-in`, stored as `date:kg`).
- A suggestion is also offered when calories hold within 50 kcal but protein moves by 10 g or more.
- Until there are 3 weigh-ins over 14 days and 10 logged days, the card offers the formula target at the newly entered weight instead. Accepting either suggestion saves the confirmed target and the new weight to the profile.
- Every suggestion waits for the user's tap; nothing changes on its own. It is an estimate, not medical advice.
- No schema, database or backup change. v1 targets ask for confirmation again, as for any formula version change.

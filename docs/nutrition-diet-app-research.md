# Diet app research: RP Diet Coach, Fitia, Eat This Much, Prospre

Checked 2026-11-29 from each maker's own help centre or website. "Published" means the maker states it; "inferred" means it is our reading and not stated. No data, food database or text from these paid apps is used in Gym Local.

## RP Diet Coach (Renaissance Periodization)

Published:
- Goals: fat loss (cut), muscle gain (bulk) and maintenance; the user sets a start and end date and a target weight. [Set up your diet](https://help.rpstrength.com/hc/en-us/articles/44877437177111-Set-Up-Your-Diet-Step-by-Step)
- Energy needs from Mifflin–St Jeor × an activity factor. [Safety limits](https://help.rpstrength.com/hc/en-us/articles/33327568055447-RP-Diet-Coach-Safety-Limits-Calories-Weight-Loss-Rate-and-BMI)
- Safety limits: fat loss at most 1 % of body weight a week; calorie cuts come from carbs and fat, never protein; fat at least 15 % of calories; BMI floor. (same page)
- Fat loss up to about 1 %/week over 6–12 weeks. [Fat-loss phase](https://help.rpstrength.com/hc/en-us/articles/34705936087191-Set-Up-a-Fat-Loss-Cut-Phase)
- Muscle gain about 0.125–0.5 %/week depending on training age. [Muscle-gain phase](https://help.rpstrength.com/hc/en-us/articles/44876470035607-Set-Up-a-Muscle-Gain-Bulk-Phase)
- Maintenance: planned change 0. [Maintenance phase](https://help.rpstrength.com/hc/en-us/articles/44876612428183-Set-Up-a-Maintenance-Phase)
- Weekly review of weigh-ins (several per week recommended) against the goal line; the app recommends an adjustment or repeating the week, and the user decides. [Weekly review](https://help.rpstrength.com/hc/en-us/articles/44983068661143-Weekly-review-step-by-step)

Inferred: the exact adjustment formula and protein-per-kg table are not published.

## Fitia

Published:
- Goals lose, gain or maintain weight with a chosen pace; calories update when the goal changes. [Change your goal](https://fitia.app/help/articles/how-to-change-your-goal-in-fitia/)
- Premium automatic adjustments change daily calories by about 5–10 % when logged weight shows a plateau. [Automatic calorie adjustments](https://fitia.app/help/articles/automatic-calorie-adjustments/), [Premium](https://fitia.app/premium/)
- Large food database with local dishes and fast logging. [Features](https://fitia.app/features/)

Inferred: plateau detection window and macro split are not published.

## Eat This Much

Published:
- Calorie target from Mifflin–St Jeor × activity; weight loss uses a 20 % deficit, weight gain a 15 % surplus. [How targets are calculated](https://help.eatthismuch.com/help/how-are-the-calorie-targets-calculated)
- After the user enters a new weight, the app offers to update nutrition targets and shows the change before saving. [Weight entries](https://help.eatthismuch.com/help/how-can-i-add-new-weight-entries-or-edit-slash-delete-past-entries), [Changing targets](https://help.eatthismuch.com/help/changing-your-nutrition-targets)
- Automatic full-day meal plans (not adopted: the owner did not pick meal planning).

Inferred: no adaptive intake-versus-weight algorithm is published.

## Prospre

Published:
- Macro calculator for lose, maintain or gain with a selectable BMR formula. [Macro calculator](https://www.prospre.io/macro-calculator)
- Pro "AI Coach" analyses food logged and weight change toward a goal weight and deadline, and is useful after about 1–2 weeks of logging. [Support](https://www.prospre.io/support), [Features](https://www.prospre.io/features)
- Meal plan generator (not adopted). [Meal planner](https://www.prospre.io/meal-plan-generator)

Inferred: the AI Coach's method is not published.

## What Gym Local takes (ADR 0028)

| Idea | Source | Gym Local |
| --- | --- | --- |
| Mifflin–St Jeor × activity for maintenance | RP, Eat This Much (published) | Kept from v1 |
| Goal pace as % body weight a week | RP ranges, Fitia pace (published) | −0.5 % fat loss, +0.25 % gain, 0 maintenance (our values inside the published ranges) |
| Cuts from carbs and fat, protein kept, fat ≥ 15 % | RP (published) | Same rule |
| Offer new targets when a weight is entered, user confirms | Eat This Much (published) | Formula target at the new weight while data is thin |
| Adjust from logged intake vs weight trend | RP, Fitia, Prospre (published idea; method inferred) | Own open method: intake − trend change × 7700 / days, ±300 kcal per step |
| Protein 2.0 / 1.8 / 1.6 g/kg | Inferred from public sports-nutrition guidance, not from the apps | Ours |
| Calorie floor 1200 kcal women / 1500 kcal men | Common public guidance; RP publishes a floor but not these numbers | Ours |

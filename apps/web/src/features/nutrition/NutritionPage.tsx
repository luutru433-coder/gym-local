import { useEffect, useMemo, useRef, useState } from "react";
import { Barcode, Camera, Check, ChevronRight, CookingPot, Copy, Database, Download, Droplets, Flame, Heart, Pencil, Plus, Salad, ScanLine, Search, ShieldCheck, Trash2, Utensils } from "lucide-react";
import { Button, Card, EmptyState, Field, MetricRing, Modal, Notice, ProgressBar, SectionTitle } from "@gym/ui";
import type { FoodItem, MealEntry, Recipe } from "@gym/contracts";
import { assessNutrientCompleteness, completeFoodLookupCandidate, copyMealEntries, createMealEntry, createMealEntryFromRecipe, createRecipe, createWaterEntry, dailyNutrition, dailyNutritionWithMicronutrients, estimateNutritionTarget, latestDiaryDateBefore, nutritionTargetNeedsConfirmation, parseNutritionNumber, recipeNutrition, upsertFoodPreference, validateCustomFoodDraft, validateMealInput, type FoodLookupCandidate, type NutritionEstimateInput, type NutritionValidationError } from "@gym/nutrition";
import { mergeFoodSearchResults, normalizeFoodSearchText, rankFoodsByPreference } from "@gym/nutrition/food-search";
import { formatNumber, localize } from "../../lib/i18n";
import { useGymStore } from "../../store/useGymStore";
import { PantryMenuSection } from "./PantryMenuSection";
import { MealPlanSection } from "./meal-plan/MealPlanSection";
import { NutritionTrendsSection } from "./NutritionTrendsSection";
import "./NutritionPage.css";

const mealLabels: Record<MealEntry["meal"], { vi: string; en: string }> = {
  breakfast: { vi: "Bữa sáng", en: "Breakfast" },
  lunch: { vi: "Bữa trưa", en: "Lunch" },
  dinner: { vi: "Bữa tối", en: "Dinner" },
  snack: { vi: "Ăn nhẹ", en: "Snack" }
};

const OFFLINE_SEARCH_DELAY_MS = 200;
const OFFLINE_SEARCH_MIN_LENGTH = 2;

function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const mealOrder = Object.keys(mealLabels) as MealEntry["meal"][];

function previousDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  return localDate(new Date(year, month - 1, day - 1));
}

function formatDiaryDate(date: string): string {
  const [year, month, day] = date.split("-");
  return year && month && day ? `${day}/${month}/${year}` : date;
}

function formatBytes(value: number, locale: "vi" | "en"): string {
  if (value < 1024 * 1024) return `${formatNumber(value / 1024, locale, 0)} KB`;
  return `${formatNumber(value / 1024 / 1024, locale, 1)} MB`;
}

export function NutritionPage() {
  const profile = useGymStore((state) => state.profile)!;
  const foods = useGymStore((state) => state.foods);
  const meals = useGymStore((state) => state.meals);
  const waterEntries = useGymStore((state) => state.waterEntries);
  const foodPreferences = useGymStore((state) => state.foodPreferences);
  const recipes = useGymStore((state) => state.recipes);
  const addFood = useGymStore((state) => state.addFood);
  const addMeal = useGymStore((state) => state.addMeal);
  const updateMeal = useGymStore((state) => state.updateMeal);
  const removeMeal = useGymStore((state) => state.removeMeal);
  const addWater = useGymStore((state) => state.addWater);
  const removeWater = useGymStore((state) => state.removeWater);
  const saveUserFoodPreference = useGymStore((state) => state.saveUserFoodPreference);
  const saveUserRecipe = useGymStore((state) => state.saveUserRecipe);
  const removeRecipe = useGymStore((state) => state.removeRecipe);
  const packManifest = useGymStore((state) => state.nutritionPackManifest);
  const packRecord = useGymStore((state) => state.nutritionPackRecord);
  const packError = useGymStore((state) => state.nutritionPackError);
  const refreshNutritionPack = useGymStore((state) => state.refreshNutritionPack);
  const installOfflineNutritionPack = useGymStore((state) => state.installOfflineNutritionPack);
  const removeOfflineNutritionPack = useGymStore((state) => state.removeOfflineNutritionPack);
  const searchOfflineNutritionFoods = useGymStore((state) => state.searchOfflineNutritionFoods);
  const lookupBarcodeFood = useGymStore((state) => state.lookupBarcodeFood);
  const locale = "vi" as const;
  const [date, setDate] = useState(localDate());
  const [addOpen, setAddOpen] = useState(false);
  const [mealType, setMealType] = useState<MealEntry["meal"]>("breakfast");
  const [foodQuery, setFoodQuery] = useState("");
  const [selectedFood, setSelectedFood] = useState<FoodItem>();
  const [editingMealId, setEditingMealId] = useState<string>();
  const [grams, setGrams] = useState("100");
  const [barcode, setBarcode] = useState("");
  const [usdaApiKey, setUsdaApiKey] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const barcodeRequest = useRef<AbortController>(undefined);
  const [lookupError, setLookupError] = useState<string>();
  const [lookupCandidate, setLookupCandidate] = useState<FoodLookupCandidate>();
  const [lookupValues, setLookupValues] = useState({ calories: "", protein: "", carbs: "", fat: "" });
  const [formErrors, setFormErrors] = useState<NutritionValidationError[]>([]);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [custom, setCustom] = useState({ name: "", calories: "", protein: "", carbs: "", fat: "" });
  const [nutritionError, setNutritionError] = useState<string>();
  const [offlineResults, setOfflineResults] = useState<FoodItem[]>([]);
  const [settledSearchQuery, setSettledSearchQuery] = useState("");
  const [waterAmount, setWaterAmount] = useState("250");
  const [recipeOpen, setRecipeOpen] = useState(false);
  const [editingRecipeId, setEditingRecipeId] = useState<string>();
  const [recipeName, setRecipeName] = useState("");
  const [recipeYield, setRecipeYield] = useState("500");
  const [recipeServings, setRecipeServings] = useState("2");
  const [recipeIngredients, setRecipeIngredients] = useState<Array<{ foodId: string; grams: string }>>([]);

  const [copyOpen, setCopyOpen] = useState(false);
  const [copyFromDate, setCopyFromDate] = useState("");
  const [copyMeals, setCopyMeals] = useState<MealEntry["meal"][]>([]);
  const [copyBusy, setCopyBusy] = useState(false);
  const [copyError, setCopyError] = useState<string>();
  const copyQueueRef = useRef<MealEntry[] | undefined>(undefined);

  const dayMeals = useMemo(() => meals.filter((entry) => entry.date === date), [date, meals]);
  const total = dailyNutrition(meals, date);
  const micronutrientTotal = dailyNutritionWithMicronutrients(meals, date);
  const micronutrientCompleteness = assessNutrientCompleteness(micronutrientTotal);
  const dayWaterEntries = useMemo(() => waterEntries.filter((entry) => entry.date === date), [date, waterEntries]);
  const dayWaterMl = dayWaterEntries.reduce((sum, entry) => sum + entry.amountMl, 0);
  const currentEstimateInput = useMemo<NutritionEstimateInput | undefined>(() => {
    if (!profile.age || !profile.heightCm || !profile.weightKg || !profile.activityFactor || (profile.biologicalSex !== "female" && profile.biologicalSex !== "male")) return undefined;
    return { age: profile.age, heightCm: profile.heightCm, weightKg: profile.weightKg, activityFactor: profile.activityFactor, biologicalSex: profile.biologicalSex, goal: profile.goal };
  }, [profile.activityFactor, profile.age, profile.biologicalSex, profile.goal, profile.heightCm, profile.weightKg]);
  const currentEstimatedTarget = useMemo(() => {
    if (!currentEstimateInput) return undefined;
    try {
      return estimateNutritionTarget(currentEstimateInput);
    } catch {
      return undefined;
    }
  }, [currentEstimateInput]);
  const targetIsCurrent = Boolean(profile.nutritionTarget && currentEstimatedTarget
    && !nutritionTargetNeedsConfirmation(profile.nutritionTarget, currentEstimateInput));
  const target = targetIsCurrent ? profile.nutritionTarget : undefined;
  const preferenceByFoodId = useMemo(() => new Map(foodPreferences.map((preference) => [preference.foodId, preference])), [foodPreferences]);
  const filteredFoods = useMemo(() => rankFoodsByPreference(foods, foodPreferences, locale, foodQuery), [foods, foodPreferences, locale, foodQuery]);
  const packReady = packRecord.status === "ready";
  const searchRequestRef = useRef(0);
  const offlineSearchQuery = addOpen && packReady && normalizeFoodSearchText(foodQuery).length >= OFFLINE_SEARCH_MIN_LENGTH ? foodQuery.trim() : "";
  const offlineSearchBusy = Boolean(offlineSearchQuery) && settledSearchQuery !== offlineSearchQuery;
  const visibleFoods = useMemo(() => {
    if (!foodQuery.trim()) return filteredFoods;
    const currentResults = offlineSearchQuery && !offlineSearchBusy ? offlineResults : [];
    const byId = new Map(currentResults.map((food) => [food.id, food]));
    const saved = filteredFoods.map((food) => {
      const current = byId.get(food.id);
      return current ? { ...food, name: current.name, aliases: current.aliases ?? food.aliases } : food;
    });
    return mergeFoodSearchResults(currentResults, saved);
  }, [filteredFoods, foodQuery, offlineResults, offlineSearchBusy, offlineSearchQuery]);
  const packUpdateAvailable = packRecord.status === "ready"
    && Boolean(packManifest)
    && (packRecord.version !== packManifest?.version || packRecord.checksum !== packManifest?.sha256);

  useEffect(() => {
    void refreshNutritionPack().catch(() => undefined);
  }, [refreshNutritionPack]);

  useEffect(() => {
    if (addOpen) return () => barcodeRequest.current?.abort();
  }, [addOpen]);

  const openAdd = (meal: MealEntry["meal"]) => {
    barcodeRequest.current?.abort();
    setLookupBusy(false);
    setMealType(meal);
    setEditingMealId(undefined);
    setSelectedFood(undefined);
    setFoodQuery("");
    setOfflineResults([]);
    setSettledSearchQuery("");
    setLookupCandidate(undefined);
    setFormErrors([]);
    setLookupError(undefined);
    setAddOpen(true);
  };

  const lookup = async (value = barcode) => {
    barcodeRequest.current?.abort();
    const request = new AbortController();
    barcodeRequest.current = request;
    setLookupBusy(true);
    setLookupError(undefined);
    setLookupCandidate(undefined);
    setSelectedFood(undefined);
    setFormErrors([]);
    try {
      const food = await lookupBarcodeFood(value, { signal: request.signal, usdaApiKey: usdaApiKey.trim() || undefined });
      if (request.signal.aborted) return;
      if (!food) {
        setLookupError(locale === "vi" ? "Không tìm thấy sản phẩm. Bạn có thể tạo thực phẩm thủ công." : "Product not found. You can create it manually.");
      } else if (!("missingCoreNutrients" in food)) {
        setSelectedFood(food);
        setGrams(String(preferenceByFoodId.get(food.id)?.defaultServingGrams ?? food.servingGrams ?? 100));
      } else {
        setBarcode(food.barcode);
        const values = {
          calories: food.per100g.calories == null ? "" : String(food.per100g.calories),
          protein: food.per100g.protein == null ? "" : String(food.per100g.protein),
          carbs: food.per100g.carbs == null ? "" : String(food.per100g.carbs),
          fat: food.per100g.fat == null ? "" : String(food.per100g.fat)
        };
        setLookupValues(values);
        if (food.missingCoreNutrients.length) {
          setLookupCandidate(food);
          setLookupError(locale === "vi" ? "Nguồn còn thiếu calories hoặc macro. Hãy nhập các giá trị còn thiếu theo nhãn sản phẩm." : "The source is missing calories or macros. Fill the missing values from the product label.");
        } else {
          const completed = completeFoodLookupCandidate(food, values, locale);
          if (!completed.ok) {
            setFormErrors(completed.errors);
            return;
          }
          await addFood(completed.value);
          if (request.signal.aborted) return;
          setSelectedFood(completed.value);
          setGrams(String(completed.value.servingGrams ?? 100));
        }
      }
    } catch {
      if (!request.signal.aborted) setLookupError(locale === "vi" ? "Không thể tra cứu mã vạch. Hãy thử lại hoặc nhập thực phẩm thủ công." : "Barcode lookup failed. Try again or enter the food manually.");
    } finally {
      if (barcodeRequest.current === request) {
        barcodeRequest.current = undefined;
        if (!request.signal.aborted) setLookupBusy(false);
      }
    }
  };

  const closeAdd = () => {
    barcodeRequest.current?.abort();
    setLookupBusy(false);
    setAddOpen(false);
    setEditingMealId(undefined);
  };

  const submitMeal = async () => {
    if (!selectedFood) return;
    const validated = validateMealInput(grams, date, locale);
    if (!validated.ok) {
      setFormErrors(validated.errors);
      return;
    }
    setFormErrors([]);
    try {
      if (!foods.some((food) => food.id === selectedFood.id)) await addFood(selectedFood);
      const created = createMealEntry(selectedFood, validated.value.grams, validated.value.date, mealType);
      if (editingMealId) {
        const original = meals.find((entry) => entry.id === editingMealId);
        await updateMeal({ ...created, id: editingMealId, createdAt: original?.createdAt ?? created.createdAt });
      } else {
        await addMeal(created);
      }
      setAddOpen(false);
      setLookupBusy(false);
      setSelectedFood(undefined);
      setEditingMealId(undefined);
    } catch (error) {
      setLookupError(error instanceof Error ? error.message : (locale === "vi" ? "Không thể lưu món ăn." : "Could not save the meal."));
    }
  };

  const installPack = async () => {
    if (!packManifest || packRecord.status === "downloading" || packRecord.status === "installing") return;
    setNutritionError(undefined);
    try {
      await installOfflineNutritionPack();
    } catch (error) {
      setNutritionError(error instanceof Error ? error.message : "Nutrition pack install failed");
    }
  };

  const removePack = async () => {
    const approved = window.confirm(locale === "vi" ? "Xóa gói thực phẩm offline? Nhật ký và thực phẩm đã lưu vẫn được giữ nguyên." : "Remove the offline food pack? Diary entries and saved foods will remain.");
    if (!approved) return;
    try {
      await removeOfflineNutritionPack();
      setOfflineResults([]);
    } catch (error) {
      setNutritionError(error instanceof Error ? error.message : (locale === "vi" ? "Không thể xóa gói dinh dưỡng." : "Could not remove the nutrition pack."));
    }
  };

  // Search the installed pack as the user types; only the latest request may update the list.
  useEffect(() => {
    const request = ++searchRequestRef.current;
    if (!offlineSearchQuery) return;
    const query = offlineSearchQuery;
    const timer = window.setTimeout(() => {
      searchOfflineNutritionFoods(query)
        .then((results) => {
          if (searchRequestRef.current !== request) return;
          setOfflineResults(results);
          setLookupError(undefined);
        })
        .catch((error: unknown) => {
          if (searchRequestRef.current !== request) return;
          setOfflineResults([]);
          setLookupError(error instanceof Error ? error.message : "Offline search failed");
        })
        .finally(() => {
          if (searchRequestRef.current === request) setSettledSearchQuery(query);
        });
    }, OFFLINE_SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [offlineSearchQuery, searchOfflineNutritionFoods]);

  const quickAddFood = async (food: FoodItem, servingGrams: number) => {
    try {
      const entry = createMealEntry(food, servingGrams, date, mealType);
      if (!foods.some((saved) => saved.id === food.id)) await addFood(food);
      await addMeal(entry);
      setAddOpen(false);
      setLookupBusy(false);
      setSelectedFood(undefined);
    } catch (error) {
      setLookupError(error instanceof Error ? error.message : "Không thể lưu món ăn.");
    }
  };

  const openCopy = (meal?: MealEntry["meal"]) => {
    setCopyFromDate(latestDiaryDateBefore(meals, date, meal) ?? previousDate(date));
    setCopyMeals(meal ? [meal] : mealOrder);
    copyQueueRef.current = undefined;
    setCopyError(undefined);
    setCopyOpen(true);
  };

  const copySourceMeals = useMemo(() => meals.filter((entry) => entry.date === copyFromDate), [copyFromDate, meals]);
  const copySelection = copySourceMeals.filter((entry) => copyMeals.includes(entry.meal));
  const copySelectionCalories = copySelection.reduce((sum, entry) => sum + entry.nutrientsSnapshot.calories, 0);

  const submitCopy = async () => {
    if (copyBusy) return;
    setCopyBusy(true);
    setCopyError(undefined);
    try {
      // Entries left over from a failed attempt are retried as they are, so a retry never duplicates saved ones.
      const queue = copyQueueRef.current ?? copyMealEntries(meals, copyFromDate, date, copyMeals);
      copyQueueRef.current = queue;
      while (queue.length) {
        await addMeal(queue[0]);
        queue.shift();
      }
      copyQueueRef.current = undefined;
      setCopyOpen(false);
    } catch (error) {
      setCopyError(error instanceof Error ? error.message : "Không thể sao chép bữa ăn.");
    } finally {
      setCopyBusy(false);
    }
  };

  const removeMealEntry = async (id: string) => {
    try {
      await removeMeal(id);
    } catch (error) {
      setLookupError(error instanceof Error ? error.message : (locale === "vi" ? "Không thể xóa món khỏi nhật ký." : "Could not remove the diary entry."));
    }
  };

  const editMealEntry = (entry: MealEntry) => {
    const food = foods.find((item) => item.id === entry.foodId) ?? {
      id: entry.foodId,
      name: entry.foodNameSnapshot,
      per100g: {
        calories: entry.nutrientsSnapshot.calories * 100 / entry.grams,
        protein: entry.nutrientsSnapshot.protein * 100 / entry.grams,
        carbs: entry.nutrientsSnapshot.carbs * 100 / entry.grams,
        fat: entry.nutrientsSnapshot.fat * 100 / entry.grams
      },
      source: "custom" as const,
      dataQuality: "partial" as const,
      updatedAt: entry.createdAt
    };
    setEditingMealId(entry.id);
    setMealType(entry.meal);
    setDate(entry.date);
    setSelectedFood(food);
    setGrams(String(entry.grams));
    setFoodQuery("");
    setOfflineResults([]);
    setFormErrors([]);
    setLookupError(undefined);
    setAddOpen(true);
  };

  const submitCustom = async () => {
    const validated = validateCustomFoodDraft(custom, locale);
    if (!validated.ok) {
      setFormErrors(validated.errors);
      return;
    }
    setFormErrors([]);
    try {
      await addFood(validated.value);
      setSelectedFood(validated.value);
      setCustomOpen(false);
      setCustom({ name: "", calories: "", protein: "", carbs: "", fat: "" });
    } catch (error) {
      setLookupError(error instanceof Error ? error.message : (locale === "vi" ? "Không thể lưu thực phẩm." : "Could not save the food."));
    }
  };

  const completeLookup = async () => {
    if (!lookupCandidate) return;
    const completed = completeFoodLookupCandidate(lookupCandidate, lookupValues, locale);
    if (!completed.ok) {
      setFormErrors(completed.errors);
      return;
    }
    setFormErrors([]);
    try {
      await addFood(completed.value);
      setSelectedFood(completed.value);
      setGrams(String(completed.value.servingGrams ?? 100));
      setLookupCandidate(undefined);
      setLookupError(undefined);
    } catch (error) {
      setLookupError(error instanceof Error ? error.message : (locale === "vi" ? "Không thể lưu thực phẩm." : "Could not save the food."));
    }
  };

  const gramsPreview = parseNutritionNumber(grams, locale, "grams", { min: 0.1, max: 100_000 });

  const toggleFavorite = async (food: FoodItem) => {
    const existing = foodPreferences.find((preference) => preference.foodId === food.id);
    await saveUserFoodPreference(upsertFoodPreference(existing, food.id, { favorite: !existing?.favorite }));
  };

  const logWater = async () => {
    const amountMl = Number(waterAmount.replace(",", "."));
    if (!Number.isFinite(amountMl) || amountMl < 1 || amountMl > 20_000) {
      setNutritionError(locale === "vi" ? "Lượng nước phải từ 1–20.000 ml." : "Water must be between 1–20,000 ml.");
      return;
    }
    try {
      await addWater(createWaterEntry(amountMl, date));
      setNutritionError(undefined);
    } catch (error) {
      setNutritionError(error instanceof Error ? error.message : "Could not save water");
    }
  };

  const openRecipeEditor = (recipe?: Recipe) => {
    setEditingRecipeId(recipe?.id);
    setRecipeName(recipe ? localize(recipe.name, locale) : "");
    setRecipeYield(String(recipe?.yieldGrams ?? 500));
    setRecipeServings(recipe?.servings ? String(recipe.servings) : "2");
    setRecipeIngredients(recipe
      ? recipe.ingredients.map((ingredient) => ({ foodId: ingredient.foodId, grams: String(ingredient.grams) }))
      : [{ foodId: foods[0]?.id ?? "", grams: "100" }]);
    setNutritionError(undefined);
    setRecipeOpen(true);
  };

  const recipeFood = (foodId: string, existing?: Recipe): FoodItem | undefined => {
    const saved = foods.find((food) => food.id === foodId);
    if (saved) return saved;
    const ingredient = existing?.ingredients.find((item) => item.foodId === foodId);
    return ingredient ? {
      id: ingredient.foodId,
      name: ingredient.foodNameSnapshot,
      per100g: ingredient.nutrientsPer100gSnapshot,
      source: "custom",
      dataQuality: "partial",
      updatedAt: existing?.updatedAt ?? new Date().toISOString()
    } : undefined;
  };

  const submitRecipe = async () => {
    const original = recipes.find((recipe) => recipe.id === editingRecipeId);
    try {
      const ingredients = recipeIngredients.map((ingredient) => ({
        food: recipeFood(ingredient.foodId, original),
        grams: Number(ingredient.grams.replace(",", "."))
      }));
      if (ingredients.some((ingredient) => !ingredient.food)) throw new Error(locale === "vi" ? "Hãy chọn thực phẩm cho mọi nguyên liệu." : "Choose a food for every ingredient.");
      const saved = createRecipe(recipeName, ingredients as Array<{ food: FoodItem; grams: number }>, {
        id: original?.id,
        yieldGrams: Number(recipeYield.replace(",", ".")),
        servings: Number(recipeServings.replace(",", ".")),
        createdAt: original?.createdAt
      });
      await saveUserRecipe(saved);
      setRecipeOpen(false);
      setNutritionError(undefined);
    } catch (error) {
      setNutritionError(error instanceof Error ? error.message : "Could not save recipe");
    }
  };

  const logRecipeServing = async (recipe: Recipe) => {
    try {
      await addMeal(createMealEntryFromRecipe(recipe, undefined, date, "snack"));
      setNutritionError(undefined);
    } catch (error) {
      setNutritionError(error instanceof Error ? error.message : "Could not log recipe");
    }
  };

  return (
    <div className="page nutrition-page">
      <header className="page-header nutrition-header">
        <div><span className="eyebrow">{locale === "vi" ? "Theo dõi đơn giản" : "Simple tracking"}</span><h1>{locale === "vi" ? "Dinh dưỡng" : "Nutrition"}</h1><p>{locale === "vi" ? "Năng lượng và các chất đa lượng được tính theo đúng lượng thực phẩm bạn nhập." : "Calories and macros use the exact food amount you log."}</p></div>
        <label className="date-control"><span>{locale === "vi" ? "Ngày" : "Date"}</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
      </header>

      {target ? (
        <Card className="macro-dashboard">
          <div className="calorie-summary">
            <span className="calorie-summary__icon"><Flame size={25} /></span>
            <div><span>{locale === "vi" ? "Đã ăn" : "Consumed"}</span><strong>{formatNumber(total.calories, locale)} <small>/ {target.calories} kcal</small></strong><ProgressBar value={(total.calories / target.calories) * 100} /></div>
            <em>{Math.max(0, target.calories - total.calories)}<small>{locale === "vi" ? "còn lại" : "remaining"}</small></em>
          </div>
          <div className="ring-row ring-row--nutrition">
            <MetricRing value={total.protein} max={target.protein} label="Chất đạm" unit="g" tone="coral" />
            <MetricRing value={total.carbs} max={target.carbs} label="Chất bột đường" unit="g" tone="sky" />
            <MetricRing value={total.fat} max={target.fat} label="Chất béo" unit="g" tone="gold" />
          </div>
        </Card>
      ) : <Notice tone="warning">{profile.nutritionTarget && !targetIsCurrent ? (!profile.nutritionTarget.confirmedAt ? (locale === "vi" ? "Mục tiêu ước tính chưa được xác nhận. Mở Cài đặt, xem lại con số rồi lưu để bắt đầu dùng." : "Your estimated target has not been confirmed yet. Open Settings, check the numbers, and save to start using it.") : (locale === "vi" ? "Mục tiêu cũ không còn khớp thông tin cơ thể hiện tại. Hãy kiểm tra và lưu lại trong Cài đặt." : "The previous target no longer matches your current body details. Review and save them in Settings.")) : (locale === "vi" ? "Chưa có mục tiêu dinh dưỡng. Bạn có thể thêm số đo trong Cài đặt để app ước tính calories và macro." : "No nutrition target yet. Add body details in Settings for an estimate.")}</Notice>}

      {dayMeals.length && !micronutrientCompleteness.complete ? <Notice tone="warning">{locale === "vi" ? `Nhật ký hôm nay có dữ liệu cho ${micronutrientCompleteness.availableCount}/${micronutrientCompleteness.totalCount} vi chất. Phần còn thiếu được để trống, không tự tính là 0.` : `Today's diary covers ${micronutrientCompleteness.availableCount}/${micronutrientCompleteness.totalCount} micronutrients. Missing values remain unknown and are not counted as zero.`}</Notice> : null}

      <NutritionTrendsSection meals={meals} date={date} target={target} locale={profile.locale} />

      <section className="recipe-section">
        <SectionTitle eyebrow={`${recipes.length} ${locale === "vi" ? "công thức" : "recipes"}`} title={locale === "vi" ? "Món tự nấu" : "My recipes"} action={<Button size="sm" variant="secondary" disabled={!foods.length} onClick={() => openRecipeEditor()}><Plus size={16} />{locale === "vi" ? "Tạo công thức" : "Create recipe"}</Button>} />
        {recipes.length ? <div className="recipe-grid">{recipes.map((recipe) => { const nutrition = recipeNutrition(recipe); const serving = nutrition.perServing ?? nutrition.total; return <Card className="recipe-card" key={recipe.id}><span className="recipe-card__icon"><CookingPot size={20} /></span><div><h3>{localize(recipe.name, locale)}</h3><p>{recipe.ingredients.length} {locale === "vi" ? "nguyên liệu" : "ingredients"} · {recipe.servings ?? 1} {locale === "vi" ? "khẩu phần" : "servings"}</p><strong>{serving.calories} kcal · Đạm {serving.protein}g · Bột đường {serving.carbs}g · Béo {serving.fat}g</strong><small>{nutrition.completeness.percent}% {locale === "vi" ? "vi chất có dữ liệu" : "micronutrient data available"}</small></div><div className="recipe-card__actions"><Button size="sm" onClick={() => void logRecipeServing(recipe)}>{locale === "vi" ? "+ 1 phần" : "+ 1 serving"}</Button><button type="button" onClick={() => openRecipeEditor(recipe)} aria-label={locale === "vi" ? `Sửa ${localize(recipe.name, locale)}` : `Edit ${localize(recipe.name, locale)}`}><Pencil size={15} /></button><button type="button" onClick={() => { if (window.confirm(locale === "vi" ? "Xóa công thức? Nhật ký cũ vẫn được giữ." : "Delete recipe? Existing diary entries remain.")) void removeRecipe(recipe.id); }} aria-label={locale === "vi" ? `Xóa ${localize(recipe.name, locale)}` : `Delete ${localize(recipe.name, locale)}`}><Trash2 size={15} /></button></div></Card>; })}</div> : <p className="recipe-empty">{foods.length ? (locale === "vi" ? "Ghép thực phẩm đã lưu thành công thức để ghi nhanh theo khẩu phần." : "Combine saved foods into recipes for quick serving-based logging.") : (locale === "vi" ? "Hãy tạo hoặc lưu ít nhất một thực phẩm trước." : "Create or save at least one food first.")}</p>}
      </section>

      <Card className="nutrition-pack-card">
        <div className="nutrition-pack-card__icon"><Database size={27} /></div>
        <div className="nutrition-pack-card__copy"><span className="eyebrow">Tùy chọn · chỉ tải khi bạn đồng ý</span><h2>Kho thực phẩm ngoại tuyến</h2><p>Dữ liệu được phép đóng gói, tìm bằng tiếng Việt có dấu hoặc không dấu, có vi chất, món Việt và món châu Á. Mục chưa duyệt không xuất hiện trong tìm kiếm thông thường.</p></div>
        <div className="nutrition-pack-card__stats"><span><strong>{formatNumber(packRecord.vietnameseDisplayFoodCount ?? packManifest?.vietnameseDisplayFoodCount ?? packManifest?.foodCount ?? 0, locale)}</strong>tên tiếng Việt đã duyệt</span><span><strong>{formatNumber(packRecord.activeRecipeCount ?? packManifest?.activeRecipeCount ?? packManifest?.vietnameseRecipeCount ?? 0, locale)}</strong>món Việt–Á</span><span><strong>{formatNumber(packRecord.recipeStepCount ?? packManifest?.recipeStepCount ?? 0, locale)}</strong>bước chế biến</span></div>
        <div className="nutrition-pack-card__action">
          {packRecord.status === "ready" ? <><span className="pack-ready"><ShieldCheck size={16} />Đã cài v{packRecord.version}</span>{packUpdateAvailable ? <Button size="sm" onClick={() => void installPack()}><Download size={17} />Cập nhật kho {packManifest?.version}</Button> : null}<Button size="sm" variant="ghost" onClick={() => void removePack()}>Xóa gói</Button></> : <Button disabled={!packManifest || packRecord.status === "downloading" || packRecord.status === "installing"} onClick={() => void installPack()}><Download size={17} />{packRecord.status === "downloading" ? "Đang tải…" : `Tải và cài ${packManifest ? formatBytes(packManifest.sizeBytes, locale) : ""}`}</Button>}
          {packRecord.status === "downloading" ? <div className="pack-progress"><ProgressBar value={(packRecord.bytesDownloaded / Math.max(1, packRecord.totalBytes ?? 1)) * 100} /><small>{formatBytes(packRecord.bytesDownloaded, locale)} / {packRecord.totalBytes ? formatBytes(packRecord.totalBytes, locale) : "—"}</small></div> : null}
          {packError || nutritionError ? <small className="pack-error" role="alert">{nutritionError ?? packError}</small> : null}
        </div>
      </Card>

      <PantryMenuSection />
      <MealPlanSection />

      <div className="meal-layout">
        <section>
          <SectionTitle eyebrow={`${dayMeals.length} ${locale === "vi" ? "món đã ghi" : "entries"}`} title={locale === "vi" ? "Nhật ký ăn uống" : "Food diary"} action={<Button size="sm" variant="secondary" disabled={!meals.some((entry) => entry.date !== date)} onClick={() => openCopy()}><Copy size={16} />Sao chép ngày trước</Button>} />
          <div className="meal-groups">
            {(Object.keys(mealLabels) as MealEntry["meal"][]).map((meal) => {
              const entries = dayMeals.filter((entry) => entry.meal === meal);
              const calories = entries.reduce((sum, entry) => sum + entry.nutrientsSnapshot.calories, 0);
              return (
                <Card className="meal-card" key={meal}>
                  <header><span className="meal-card__icon"><Utensils size={18} /></span><div><h3>{mealLabels[meal][locale]}</h3><p>{calories} kcal</p></div><span className="meal-card__actions">{meals.some((entry) => entry.meal === meal && entry.date !== date) ? <button type="button" className="icon-button" onClick={() => openCopy(meal)} aria-label={`Sao chép ${mealLabels[meal].vi.toLocaleLowerCase("vi")} từ ngày trước`}><Copy size={17} /></button> : null}<button type="button" className="icon-button" onClick={() => openAdd(meal)} aria-label={`Add ${meal}`}><Plus size={20} /></button></span></header>
                  {entries.length ? <ul>{entries.map((entry) => <li key={entry.id}><div><strong>{localize(entry.foodNameSnapshot, locale)}</strong><small>{entry.grams}g · Đạm {entry.nutrientsSnapshot.protein}g · Bột đường {entry.nutrientsSnapshot.carbs}g · Béo {entry.nutrientsSnapshot.fat}g</small></div><span>{entry.nutrientsSnapshot.calories} kcal</span><span className="meal-entry-actions"><button type="button" onClick={() => editMealEntry(entry)} aria-label={locale === "vi" ? `Sửa ${localize(entry.foodNameSnapshot, locale)}` : `Edit ${localize(entry.foodNameSnapshot, locale)}`}><Pencil size={15} /></button><button type="button" onClick={() => void removeMealEntry(entry.id)} aria-label={locale === "vi" ? `Xóa ${localize(entry.foodNameSnapshot, locale)}` : `Delete ${localize(entry.foodNameSnapshot, locale)}`}><Trash2 size={15} /></button></span></li>)}</ul> : <button className="meal-card__empty" type="button" onClick={() => openAdd(meal)}><Plus size={16} />{locale === "vi" ? "Thêm món" : "Add food"}</button>}
                </Card>
              );
            })}
          </div>
        </section>

        <aside className="nutrition-aside">
          <Card className="water-card water-card--interactive"><span className="water-card__icon"><Droplets size={26} /></span><div><span>{locale === "vi" ? "Nước hôm nay" : "Water today"}</span><strong>{formatNumber(dayWaterMl / 1000, locale)} L {target ? <small>/ {formatNumber(target.waterMl / 1000, locale)} L</small> : null}</strong><p>{locale === "vi" ? "Mục tiêu chỉ là ước tính khởi đầu." : "The target is only a starting estimate."}</p></div><div className="water-controls"><input aria-label={locale === "vi" ? "Lượng nước ml" : "Water amount in ml"} inputMode="numeric" value={waterAmount} onChange={(event) => setWaterAmount(event.target.value.replace(/\D/g, ""))} /><Button size="sm" onClick={() => void logWater()}><Plus size={15} />ml</Button></div>{dayWaterEntries.length ? <ul aria-label={locale === "vi" ? "Nước đã ghi" : "Logged water"}>{dayWaterEntries.map((entry) => <li key={entry.id}><span>{entry.amountMl} ml</span><button type="button" onClick={() => void removeWater(entry.id)} aria-label={locale === "vi" ? `Xóa ${entry.amountMl} ml nước` : `Delete ${entry.amountMl} ml water`}><Trash2 size={14} /></button></li>)}</ul> : null}</Card>
          <Card className="barcode-card"><div className="barcode-art"><Barcode size={56} /></div><span className="eyebrow"><a href="https://world.openfoodfacts.org/" target="_blank" rel="noreferrer">Open Food Facts</a> · <a href="https://opendatacommons.org/licenses/odbl/1.0/" target="_blank" rel="noreferrer">ODbL</a></span><h3>{locale === "vi" ? "Quét mã, nhập nhanh" : "Scan it, log it"}</h3><p>{locale === "vi" ? "Tra cứu ngoại tuyến cho sản phẩm bán tại Việt Nam; nếu không có kết quả, ứng dụng sẽ tra cứu trực tuyến. Hãy đối chiếu với nhãn sản phẩm." : "Look up products sold in Vietnam offline. If there is no local match, the app looks online. Check values against the package label."}</p><Button full variant="secondary" onClick={() => { if (!addOpen) openAdd(mealType); setScannerOpen(true); }}><ScanLine size={18} />{locale === "vi" ? "Quét mã vạch" : "Scan barcode"}</Button></Card>
        </aside>
      </div>

      <Modal open={addOpen && !scannerOpen} title={`${editingMealId ? (locale === "vi" ? "Sửa món trong" : "Edit food in") : (locale === "vi" ? "Thêm vào" : "Add to")} ${mealLabels[mealType][locale].toLocaleLowerCase(locale)}`} onClose={closeAdd} className="modal--wide">
        <div className="food-picker">
          <div className="food-picker__tabs">
            <div className="search-box"><Search size={18} /><input value={foodQuery} type="search" enterKeyHint="search" autoComplete="off" aria-label="Tìm thực phẩm" onChange={(event) => { setFoodQuery(event.target.value); if (normalizeFoodSearchText(event.target.value).length < OFFLINE_SEARCH_MIN_LENGTH) setOfflineResults([]); }} placeholder={packReady ? "Gõ tên món, có dấu hoặc không dấu…" : "Tìm thực phẩm đã lưu…"} />{offlineSearchBusy ? <span className="search-box__status" role="status">Đang tìm…</span> : null}</div>
            <Button variant="secondary" onClick={() => setScannerOpen(true)}><ScanLine size={17} />{locale === "vi" ? "Quét mã" : "Scan"}</Button>
            <Button variant="ghost" onClick={() => { setFormErrors([]); setCustomOpen(true); }}><Plus size={17} />{locale === "vi" ? "Tự tạo" : "Custom"}</Button>
          </div>

          <div className="barcode-manual"><Field label={locale === "vi" ? "Hoặc nhập mã vạch" : "Or enter a barcode"}><div className="input-action"><input inputMode="numeric" value={barcode} onChange={(event) => setBarcode(event.target.value.replace(/\D/g, ""))} placeholder="893…" /><Button size="sm" disabled={lookupBusy || barcode.length < 8} onClick={() => void lookup()}>{lookupBusy ? "…" : (locale === "vi" ? "Tra cứu" : "Look up")}</Button></div></Field>{lookupError ? <Notice tone="warning">{lookupError}</Notice> : null}</div>
          <details className="barcode-provider">
            <summary>{locale === "vi" ? "Thêm nguồn USDA FoodData Central (không bắt buộc)" : "Add USDA FoodData Central (optional)"}</summary>
            <p>{locale === "vi" ? "Tra cứu thêm khi Open Food Facts trực tuyến không có kết quả hoặc thiếu dữ liệu. Khóa chỉ gửi đến USDA và không được lưu." : "Try USDA when an online Open Food Facts lookup has no match or incomplete data. The key is only sent to USDA and is not saved."}{" "}<a href="https://fdc.nal.usda.gov/api-key-signup" target="_blank" rel="noreferrer">{locale === "vi" ? "Lấy khóa miễn phí" : "Get a free key"}</a></p>
            <Field label={locale === "vi" ? "Khóa API USDA" : "USDA API key"}><input type="password" autoComplete="off" value={usdaApiKey} onChange={(event) => setUsdaApiKey(event.target.value)} /></Field>
          </details>

          {lookupCandidate ? <div className="custom-food-form"><strong>{localize(lookupCandidate.name, locale)}</strong><BarcodeProductDetails food={lookupCandidate} /><Notice tone="warning">{locale === "vi" ? "Chỉ lưu được sau khi tất cả calories và macro trên 100g đã có giá trị." : "This food can only be saved after all per-100g calories and macros have values."}</Notice><div className="form-grid form-grid--4">{(["calories", "protein", "carbs", "fat"] as const).map((field) => <Field key={field} label={field === "calories" ? "kcal" : `${field} (g)`}><input inputMode="decimal" value={lookupValues[field]} onChange={(event) => setLookupValues((current) => ({ ...current, [field]: event.target.value }))} aria-invalid={formErrors.some((error) => error.field === field)} /></Field>)}</div><Button size="sm" onClick={() => void completeLookup()}>{locale === "vi" ? "Xác nhận dữ liệu" : "Confirm nutrition"}</Button></div> : null}

          {formErrors.length ? <Notice tone="warning"><ul>{formErrors.map((error, index) => <li key={`${error.field}-${error.code}-${index}`}>{error.message}</li>)}</ul></Notice> : null}

          {!editingMealId && !foodQuery.trim() && filteredFoods.some((food) => preferenceByFoodId.get(food.id)?.lastUsedAt) ? <p className="food-results__label">Dùng gần đây ở trên cùng · bấm + để ghi ngay lượng lần trước</p> : null}
          <div className="food-results">
            {visibleFoods.length ? visibleFoods.map((food) => {
              const preference = preferenceByFoodId.get(food.id);
              const favorite = Boolean(preference?.favorite);
              const name = localize(food.name, locale);
              const quickGrams = !editingMealId && preference?.lastUsedAt ? preference.defaultServingGrams : undefined;
              const selected = selectedFood?.id === food.id;
              const sourceLabel = preference?.lastUsedAt ? "gần đây" : food.source === "vietnamese_recipe" ? "món ước tính" : food.source === "usda_fdc" ? "USDA" : "đã lưu";
              return (
                <div className={`food-result${selected ? " food-result--selected" : ""}${quickGrams ? " food-result--quick" : ""}`} key={food.id}>
                  <button type="button" className="food-result__select" onClick={() => { setSelectedFood(food); setGrams(String(preference?.defaultServingGrams ?? food.servingGrams ?? 100)); }}>
                    <span className="food-result__icon"><Salad size={19} /></span>
                    <span><strong>{name}</strong><small>{food.brand ? `${food.brand} · ` : ""}{formatNumber(food.per100g.calories, locale, 1)} kcal / 100g · {sourceLabel}</small></span>
                    {selected ? <Check size={18} /> : <ChevronRight size={18} />}
                  </button>
                  {quickGrams ? <button type="button" className="quick-add-button" aria-label={`Ghi nhanh ${formatNumber(quickGrams, locale, 1)}g ${name}`} onClick={() => void quickAddFood(food, quickGrams)}><Plus size={14} />{formatNumber(quickGrams, locale, 1)}g</button> : null}
                  {foods.some((saved) => saved.id === food.id) ? <button type="button" className="favorite-button" aria-pressed={favorite} aria-label={favorite ? `Bỏ yêu thích ${name}` : `Yêu thích ${name}`} onClick={() => void toggleFavorite(food)}><Heart size={16} fill={favorite ? "currentColor" : "none"} /></button> : null}
                </div>
              );
            }) : <EmptyState title={offlineSearchBusy ? "Đang tìm…" : "Chưa có kết quả"} body={packReady ? "Gõ ít nhất 2 ký tự để tìm trong kho offline, hoặc quét mã vạch." : "Cài kho offline, quét mã vạch hoặc tạo thực phẩm thủ công."} />}
          </div>

          {selectedFood ? <><div className="food-selection"><div><span>{locale === "vi" ? "Đã chọn" : "Selected"}</span><strong>{localize(selectedFood.name, locale)}</strong></div><Field label={locale === "vi" ? "Khối lượng (g)" : "Amount (g)"}><input inputMode="decimal" value={grams} onChange={(event) => { setGrams(event.target.value); setFormErrors([]); }} aria-invalid={formErrors.some((error) => error.field === "grams")} /></Field><div className="food-selection__calories"><strong>{gramsPreview.ok ? Math.round(selectedFood.per100g.calories * gramsPreview.value / 100) : "—"}</strong><span>kcal</span></div></div><BarcodeProductDetails food={selectedFood} /><NutrientDetails food={selectedFood} locale={locale} /></> : null}
          <div className="modal-actions"><Button variant="ghost" onClick={closeAdd}>{locale === "vi" ? "Hủy" : "Cancel"}</Button><Button disabled={!selectedFood || !gramsPreview.ok} onClick={() => void submitMeal()}>{editingMealId ? (locale === "vi" ? "Lưu thay đổi" : "Save changes") : (locale === "vi" ? "Thêm vào nhật ký" : "Add to diary")}</Button></div>
        </div>
      </Modal>

      <Modal open={copyOpen} title="Sao chép bữa ăn" onClose={() => setCopyOpen(false)}>
        <div className="copy-meals">
          <Field label="Sao chép từ ngày"><input type="date" value={copyFromDate} onChange={(event) => { setCopyFromDate(event.target.value); setCopyError(undefined); copyQueueRef.current = undefined; }} /></Field>
          <p className="copy-meals__target">Thêm vào nhật ký ngày {formatDiaryDate(date)}. Các món đã ghi được giữ nguyên.</p>
          {copyFromDate === date ? <Notice tone="warning">Hãy chọn một ngày khác với ngày đang xem.</Notice> : copySourceMeals.length ? (
            <ul className="copy-meals__list">
              {mealOrder.map((meal) => {
                const entries = copySourceMeals.filter((entry) => entry.meal === meal);
                if (!entries.length) return null;
                const calories = entries.reduce((sum, entry) => sum + entry.nutrientsSnapshot.calories, 0);
                const checked = copyMeals.includes(meal);
                return (
                  <li key={meal}>
                    <label>
                      <input type="checkbox" checked={checked} onChange={() => { copyQueueRef.current = undefined; setCopyMeals((current) => checked ? current.filter((item) => item !== meal) : [...current, meal]); }} />
                      <span><strong>{mealLabels[meal].vi} · {calories} kcal</strong><small>{entries.map((entry) => `${localize(entry.foodNameSnapshot, locale)} ${formatNumber(entry.grams, locale, 1)}g`).join(", ")}</small></span>
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : <Notice>Ngày {formatDiaryDate(copyFromDate)} chưa ghi món nào.</Notice>}
          {copyError ? <Notice tone="warning">{copyError}</Notice> : null}
          <div className="modal-actions"><Button variant="ghost" onClick={() => setCopyOpen(false)}>Hủy</Button><Button disabled={copyBusy || copyFromDate === date || !copySelection.length} onClick={() => void submitCopy()}><Copy size={16} />{copySelection.length ? `Sao chép ${copySelection.length} món · ${copySelectionCalories} kcal` : "Sao chép"}</Button></div>
        </div>
      </Modal>

      <Modal open={customOpen} title={locale === "vi" ? "Tạo thực phẩm" : "Create food"} onClose={() => setCustomOpen(false)}>
        <div className="custom-food-form">
          <Notice>{locale === "vi" ? "Nhập các giá trị trên 100g theo nhãn dinh dưỡng." : "Enter per-100g values from the nutrition label."}</Notice>
          <Field label={locale === "vi" ? "Tên thực phẩm" : "Food name"}><input value={custom.name} onChange={(event) => setCustom((value) => ({ ...value, name: event.target.value }))} autoFocus /></Field>
          <div className="form-grid form-grid--4"><Field label="Năng lượng (kcal)"><input inputMode="decimal" value={custom.calories} onChange={(event) => setCustom((value) => ({ ...value, calories: event.target.value }))} /></Field><Field label="Chất đạm (g)"><input inputMode="decimal" value={custom.protein} onChange={(event) => setCustom((value) => ({ ...value, protein: event.target.value }))} /></Field><Field label="Chất bột đường (g)"><input inputMode="decimal" value={custom.carbs} onChange={(event) => setCustom((value) => ({ ...value, carbs: event.target.value }))} /></Field><Field label="Chất béo (g)"><input inputMode="decimal" value={custom.fat} onChange={(event) => setCustom((value) => ({ ...value, fat: event.target.value }))} /></Field></div>
          {formErrors.length ? <Notice tone="warning"><ul>{formErrors.map((error, index) => <li key={`${error.field}-${error.code}-${index}`}>{error.message}</li>)}</ul></Notice> : null}
          <div className="modal-actions"><Button variant="ghost" onClick={() => setCustomOpen(false)}>{locale === "vi" ? "Hủy" : "Cancel"}</Button><Button disabled={!custom.name.trim()} onClick={() => void submitCustom()}>{locale === "vi" ? "Lưu & chọn" : "Save & select"}</Button></div>
        </div>
      </Modal>

      <Modal open={recipeOpen} title={editingRecipeId ? (locale === "vi" ? "Sửa công thức" : "Edit recipe") : (locale === "vi" ? "Tạo công thức" : "Create recipe")} onClose={() => setRecipeOpen(false)} className="modal--wide">
        <div className="recipe-editor">
          <div className="form-grid form-grid--3"><Field label={locale === "vi" ? "Tên món" : "Recipe name"}><input value={recipeName} onChange={(event) => setRecipeName(event.target.value)} autoFocus /></Field><Field label={locale === "vi" ? "Khối lượng thành phẩm (g)" : "Finished yield (g)"}><input inputMode="decimal" value={recipeYield} onChange={(event) => setRecipeYield(event.target.value)} /></Field><Field label={locale === "vi" ? "Số khẩu phần" : "Servings"}><input inputMode="decimal" value={recipeServings} onChange={(event) => setRecipeServings(event.target.value)} /></Field></div>
          <div className="recipe-ingredients"><strong>{locale === "vi" ? "Nguyên liệu" : "Ingredients"}</strong>{recipeIngredients.map((ingredient, index) => <div className="recipe-ingredient" key={`${ingredient.foodId}-${index}`}><select aria-label={`${locale === "vi" ? "Nguyên liệu" : "Ingredient"} ${index + 1}`} value={ingredient.foodId} onChange={(event) => setRecipeIngredients((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, foodId: event.target.value } : item))}>{foods.map((food) => <option key={food.id} value={food.id}>{localize(food.name, locale)}</option>)}</select><input aria-label={`${locale === "vi" ? "Khối lượng nguyên liệu" : "Ingredient amount"} ${index + 1}`} inputMode="decimal" value={ingredient.grams} onChange={(event) => setRecipeIngredients((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, grams: event.target.value } : item))} /><span>g</span><button type="button" disabled={recipeIngredients.length === 1} onClick={() => setRecipeIngredients((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={locale === "vi" ? `Xóa nguyên liệu ${index + 1}` : `Remove ingredient ${index + 1}`}><Trash2 size={15} /></button></div>)}</div>
          <Button size="sm" variant="secondary" onClick={() => setRecipeIngredients((current) => [...current, { foodId: foods[0]?.id ?? "", grams: "100" }])}><Plus size={15} />{locale === "vi" ? "Thêm nguyên liệu" : "Add ingredient"}</Button>
          {nutritionError ? <Notice tone="warning">{nutritionError}</Notice> : null}
          <div className="modal-actions"><Button variant="ghost" onClick={() => setRecipeOpen(false)}>{locale === "vi" ? "Hủy" : "Cancel"}</Button><Button disabled={!recipeName.trim() || !recipeIngredients.length} onClick={() => void submitRecipe()}>{locale === "vi" ? "Lưu công thức" : "Save recipe"}</Button></div>
        </div>
      </Modal>

      {scannerOpen ? <BarcodeScanner locale={locale} onClose={() => setScannerOpen(false)} onResult={(value) => { setBarcode(value); setScannerOpen(false); void lookup(value); }} /> : null}
    </div>
  );
}

function BarcodeProductDetails({ food }: { food: FoodItem | FoodLookupCandidate }) {
  if (!food.barcode) return null;
  const url = food.sourceUrl;
  const source = url && (
    food.source === "open_food_facts" && /^https:\/\/world\.openfoodfacts\.org\/product\/\d+$/.test(url) ? "Open Food Facts"
      : food.source === "usda_fdc" && /^https:\/\/fdc\.nal\.usda\.gov\/food-details\/\d+\/nutrients$/.test(url) ? "USDA FoodData Central"
        : undefined
  );
  const details = [food.brand, food.servingLabel].filter(Boolean).join(" · ");
  if (!source && !details) return null;
  return <small className="barcode-product-details">{details}{details && source ? " · " : null}{source ? <a href={url} target="_blank" rel="noreferrer">{source}</a> : null}</small>;
}

function NutrientDetails({ food, locale }: { food: FoodItem; locale: "vi" | "en" }) {
  const nutrients = [
    [locale === "vi" ? "Chất xơ" : "Fiber", food.per100g.fiber, "g"],
    [locale === "vi" ? "Đường" : "Sugar", food.per100g.sugar, "g"],
    ["Natri", food.per100g.sodiumMg, "mg"],
    ["Canxi", food.per100g.calciumMg, "mg"],
    ["Sắt", food.per100g.ironMg, "mg"],
    ["Kali", food.per100g.potassiumMg, "mg"],
    ["Magiê", food.per100g.magnesiumMg, "mg"],
    ["Kẽm", food.per100g.zincMg, "mg"],
    ["Vitamin A", food.per100g.vitaminAMcg, "µg"],
    ["Vitamin C", food.per100g.vitaminCMg, "mg"],
    ["Vitamin D", food.per100g.vitaminDMcg, "µg"],
    ["Vitamin E", food.per100g.vitaminEMg, "mg"],
    ["Vitamin K", food.per100g.vitaminKMcg, "µg"],
    ["Vitamin B6", food.per100g.vitaminB6Mg, "mg"],
    ["Vitamin B12", food.per100g.vitaminB12Mcg, "µg"],
    [locale === "vi" ? "Axit folic" : "Folate", food.per100g.folateMcg, "µg"]
  ].filter((entry) => entry[1] !== null && entry[1] !== undefined) as Array<[string, number, string]>;
  return <div className="nutrient-details"><header><strong>{locale === "vi" ? "Vi chất trên 100g" : "Micronutrients per 100g"}</strong><small>{food.dataQuality === "estimated_recipe" ? (locale === "vi" ? "Ước tính từ nguyên liệu USDA" : "Estimated from USDA ingredients") : food.source === "usda_fdc" ? "USDA FoodData Central · CC0" : (locale === "vi" ? "Có thể thiếu dữ liệu" : "Some values may be missing")}</small></header>{nutrients.length ? <div>{nutrients.map(([label, value, unit]) => <span key={label}><small>{label}</small><strong>{formatNumber(value, locale, value < 10 ? 2 : 1)} {unit}</strong></span>)}</div> : <p>{locale === "vi" ? "Nguồn này chưa cung cấp vi chất; không tự gán bằng 0." : "This source does not provide micronutrients; missing values are not shown as zero."}</p>}</div>;
}

const scannerErrors = {
  library: {
    vi: "Không tải được trình quét mã vạch. Hãy thử lại hoặc nhập mã thủ công.",
    en: "The barcode scanner could not load. Try again or enter the barcode manually."
  },
  denied: {
    vi: "Camera chưa được cấp quyền. Trên iPhone, vào Cài đặt → Safari (hoặc ứng dụng) → Camera để cấp quyền. Bạn cũng có thể đóng hẳn ứng dụng trên màn hình chính rồi mở lại và thử lại.",
    en: "Camera access was denied. On iPhone, allow access in Settings → Safari (or the app) → Camera. You can also fully close and reopen the Home Screen app, then try again."
  },
  unavailable: {
    vi: "Không tìm thấy camera phù hợp hoặc trình duyệt không hỗ trợ camera. Bạn có thể nhập mã thủ công.",
    en: "No compatible camera was found, or this browser does not support camera access. You can enter the barcode manually."
  },
  busy: {
    vi: "Không mở được camera. Nếu ứng dụng hoặc tab khác đang dùng camera, hãy đóng chúng rồi thử lại.",
    en: "The camera could not be opened. If another app or tab is using it, close that app or tab and try again."
  },
  camera: {
    vi: "Không thể kết nối với camera. Hãy thử lại hoặc nhập mã thủ công.",
    en: "The scanner could not connect to the camera. Try again or enter the barcode manually."
  },
  preview: {
    vi: "Đã cấp quyền camera nhưng không hiển thị được hình ảnh xem trước. Hãy thử lại hoặc nhập mã thủ công.",
    en: "Camera access was granted, but the preview could not start. Try again or enter the barcode manually."
  }
};

function cameraRequestError(error: unknown): keyof typeof scannerErrors {
  const name = typeof error === "object" && error !== null && "name" in error ? error.name : undefined;
  switch (name) {
    case "NotAllowedError":
    case "SecurityError": return "denied";
    case "NotFoundError":
    case "OverconstrainedError": return "unavailable";
    case "NotReadableError": return "busy";
    default: return "camera";
  }
}

function BarcodeScanner({ locale, onClose, onResult }: { locale: "vi" | "en"; onClose: () => void; onResult: (value: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const cancelRef = useRef<(() => void) | undefined>(undefined);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState<keyof typeof scannerErrors>();
  const [starting, setStarting] = useState(false);

  useEffect(() => () => cancelRef.current?.(), []);

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("unavailable");
      return;
    }

    setStarting(true);
    setError(undefined);
    let stage: "library" | "camera" | "preview" = "library";
    let canceled = false;
    let stop: (() => void) | undefined;
    const cancel = () => {
      if (canceled) return;
      canceled = true;
      stop?.();
    };
    cancelRef.current = cancel;

    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      if (canceled) return;
      const reader = new BrowserMultiFormatReader();

      stage = "camera";
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      stop = () => stream.getTracks().forEach((track) => track.stop());
      if (canceled) {
        stop();
        return;
      }

      stage = "preview";
      const video = videoRef.current;
      if (!video) throw new Error("Missing camera preview");
      const controls = await reader.decodeFromStream(stream, video, (result) => {
        if (!result || canceled) return;
        cancel();
        onResult(result.getText());
      });
      if (canceled) {
        controls.stop();
        return;
      }
      stop = () => controls.stop();
      if (video.paused) throw new Error("Camera preview did not play");
      setEnabled(true);
    } catch (cause) {
      if (canceled) return;
      stop?.();
      cancelRef.current = undefined;
      setError(stage === "camera" ? cameraRequestError(cause) : stage);
    } finally {
      if (!canceled) setStarting(false);
    }
  };

  return (
    <Modal open title={locale === "vi" ? "Quét mã vạch" : "Scan barcode"} onClose={onClose}>
      <div className="scanner">
        {!enabled && !starting ? <div className="permission-gate"><span><Camera size={32} /></span><h3>{locale === "vi" ? "Cho phép dùng camera?" : "Allow camera access?"}</h3><p>{locale === "vi" ? "Camera chỉ dùng trực tiếp trong trình duyệt để đọc mã. App không chụp, tải lên hay lưu video." : "The camera is used in-browser only to read the code. No photo or video is captured, uploaded, or saved."}</p><Button onClick={() => void startCamera()}><Camera size={17} />{locale === "vi" ? "Tiếp tục & xin quyền" : "Continue & request access"}</Button><Button variant="ghost" onClick={onClose}>{locale === "vi" ? "Không dùng camera" : "Don't use camera"}</Button></div> : null}
        <div className={starting || enabled ? "scanner__viewport scanner__viewport--active" : "scanner__viewport"}><video ref={videoRef} muted playsInline /><span className="scanner__line" /></div>
        {starting ? <p role="status">{locale === "vi" ? "Đang mở camera…" : "Starting camera…"}</p> : null}
        {enabled ? <p><ScanLine size={16} />{locale === "vi" ? "Đưa mã vạch vào giữa khung hình." : "Center the barcode in the frame."}</p> : null}
        {error ? <Notice tone="warning"><span role="alert">{scannerErrors[error][locale]}</span></Notice> : null}
      </div>
    </Modal>
  );
}

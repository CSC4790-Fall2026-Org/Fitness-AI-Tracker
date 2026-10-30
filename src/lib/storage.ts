import AsyncStorage from '@react-native-async-storage/async-storage';

const SAVED_FOODS_KEY = 'fitness_ai_saved_foods';
const NUTRITION_GOALS_KEY = 'fitness_ai_nutrition_goals';
const DAILY_INSIGHT_CACHE_KEY = 'fitness_ai_daily_insight';

export type SavedFood = {
  id: string;
  barcode: string;
  productName: string;
  brand: string;
  servingSize: string | null;

  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;

  imageUrl: string | null;

  aiScore: number | null;
  aiVerdict: string | null;

  savedAt: string;
};

export type NutritionTotals = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type NutritionGoals = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;

  explanation: string;

  generatedAt: string;
};

export type RemainingNutrition = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type DailyInsightCache = {
  insight: string;

  // Used to tell whether today's foods/goals changed.
  signature: string;

  // Local date such as 2026-10-30.
  date: string;

  generatedAt: string;
};

/*
 * SAVED FOODS
 */

export async function getSavedFoods(): Promise<SavedFood[]> {
  try {
    const stored =
      await AsyncStorage.getItem(
        SAVED_FOODS_KEY
      );

    if (!stored) {
      return [];
    }

    const foods: SavedFood[] =
      JSON.parse(stored);

    return Array.isArray(foods)
      ? foods
      : [];
  } catch (error) {
    console.error(
      'Could not load saved foods:',
      error
    );

    return [];
  }
}

export async function saveFood(
  food: Omit<
    SavedFood,
    'id' | 'savedAt'
  >
): Promise<SavedFood> {
  const foods =
    await getSavedFoods();

  const newFood: SavedFood = {
    ...food,

    id: `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}`,

    savedAt:
      new Date().toISOString(),
  };

  const updatedFoods = [
    newFood,
    ...foods,
  ];

  await AsyncStorage.setItem(
    SAVED_FOODS_KEY,
    JSON.stringify(
      updatedFoods
    )
  );

  return newFood;
}

export async function deleteSavedFood(
  id: string
): Promise<void> {
  const foods =
    await getSavedFoods();

  const updatedFoods =
    foods.filter(
      (food) =>
        food.id !== id
    );

  await AsyncStorage.setItem(
    SAVED_FOODS_KEY,
    JSON.stringify(
      updatedFoods
    )
  );
}

export async function clearSavedFoods(): Promise<void> {
  await AsyncStorage.removeItem(
    SAVED_FOODS_KEY
  );
}

/*
 * DATE HELPERS
 */

function isSameLocalDay(
  firstDate: Date,
  secondDate: Date
) {
  return (
    firstDate.getFullYear() ===
      secondDate.getFullYear() &&
    firstDate.getMonth() ===
      secondDate.getMonth() &&
    firstDate.getDate() ===
      secondDate.getDate()
  );
}

export function getLocalDateKey(
  date = new Date()
) {
  const year =
    date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, '0');

  const day = String(
    date.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/*
 * TODAY'S FOODS
 */

export async function getTodaysFoods(): Promise<SavedFood[]> {
  const foods =
    await getSavedFoods();

  const today =
    new Date();

  return foods.filter(
    (food) => {
      const savedDate =
        new Date(
          food.savedAt
        );

      return isSameLocalDay(
        savedDate,
        today
      );
    }
  );
}

/*
 * TODAY'S TOTALS
 */

export async function getTodaysNutrition(): Promise<NutritionTotals> {
  const foods =
    await getTodaysFoods();

  return foods.reduce<NutritionTotals>(
    (totals, food) => {
      totals.calories +=
        Number(
          food.calories
        ) || 0;

      totals.protein +=
        Number(
          food.protein
        ) || 0;

      totals.carbs +=
        Number(
          food.carbs
        ) || 0;

      totals.fat +=
        Number(
          food.fat
        ) || 0;

      return totals;
    },
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
    }
  );
}

/*
 * RECENT FOOD SUMMARY
 *
 * This keeps AI context small instead of sending
 * the entire saved-food database.
 */

export async function getRecentFoodSummary(
  limit = 10
) {
  const foods =
    await getSavedFoods();

  return foods
    .slice(0, limit)
    .map(
      (food) => ({
        productName:
          food.productName,

        calories:
          food.calories,

        protein:
          food.protein,

        carbs:
          food.carbs,

        fat:
          food.fat,

        savedAt:
          food.savedAt,
      })
    );
}

/*
 * NUTRITION GOALS
 */

export async function saveNutritionGoals(
  goals: Omit<
    NutritionGoals,
    'generatedAt'
  >
): Promise<NutritionGoals> {
  const savedGoals:
    NutritionGoals = {
      ...goals,

      generatedAt:
        new Date().toISOString(),
    };

  await AsyncStorage.setItem(
    NUTRITION_GOALS_KEY,
    JSON.stringify(
      savedGoals
    )
  );

  return savedGoals;
}

export async function getNutritionGoals(): Promise<NutritionGoals | null> {
  try {
    const stored =
      await AsyncStorage.getItem(
        NUTRITION_GOALS_KEY
      );

    if (!stored) {
      return null;
    }

    const parsed:
      NutritionGoals =
        JSON.parse(stored);

    return parsed;
  } catch (error) {
    console.error(
      'Could not load nutrition goals:',
      error
    );

    return null;
  }
}

export async function clearNutritionGoals(): Promise<void> {
  await AsyncStorage.removeItem(
    NUTRITION_GOALS_KEY
  );
}

/*
 * REMAINING DAILY NUTRITION
 */

export async function getRemainingNutrition(): Promise<RemainingNutrition | null> {
  const goals =
    await getNutritionGoals();

  if (!goals) {
    return null;
  }

  const totals =
    await getTodaysNutrition();

  return {
    calories:
      Math.max(
        goals.calories -
          totals.calories,
        0
      ),

    protein:
      Math.max(
        goals.protein -
          totals.protein,
        0
      ),

    carbs:
      Math.max(
        goals.carbs -
          totals.carbs,
        0
      ),

    fat:
      Math.max(
        goals.fat -
          totals.fat,
        0
      ),
  };
}

/*
 * COMPACT AI CONTEXT
 */

export async function getNutritionContextForAI() {
  const [
    goals,
    totals,
    remaining,
    recentFoods,
  ] =
    await Promise.all([
      getNutritionGoals(),
      getTodaysNutrition(),
      getRemainingNutrition(),
      getRecentFoodSummary(8),
    ]);

  return {
    goals,
    today: totals,
    remaining,
    recentFoods,
  };
}

/*
 * DAILY AI INSIGHT CACHE
 */

export async function getDailyInsightCache(): Promise<DailyInsightCache | null> {
  try {
    const stored =
      await AsyncStorage.getItem(
        DAILY_INSIGHT_CACHE_KEY
      );

    if (!stored) {
      return null;
    }

    const cache:
      DailyInsightCache =
        JSON.parse(stored);

    // Never reuse yesterday's insight.
    if (
      cache.date !==
      getLocalDateKey()
    ) {
      return null;
    }

    return cache;
  } catch (error) {
    console.error(
      'Could not load daily insight cache:',
      error
    );

    return null;
  }
}

export async function saveDailyInsightCache(
  insight: string,
  signature: string
): Promise<DailyInsightCache> {
  const cache:
    DailyInsightCache = {
      insight,
      signature,

      date:
        getLocalDateKey(),

      generatedAt:
        new Date().toISOString(),
    };

  await AsyncStorage.setItem(
    DAILY_INSIGHT_CACHE_KEY,
    JSON.stringify(
      cache
    )
  );

  return cache;
}

export async function clearDailyInsightCache(): Promise<void> {
  await AsyncStorage.removeItem(
    DAILY_INSIGHT_CACHE_KEY
  );
}

/*
 * CREATE A SIGNATURE FOR TODAY'S DATA
 *
 * If foods or goals change, this string changes.
 * That tells the Home screen it needs a fresh AI insight.
 */

export async function getDailyInsightSignature(): Promise<string> {
  const [
    foods,
    goals,
    totals,
  ] =
    await Promise.all([
      getTodaysFoods(),
      getNutritionGoals(),
      getTodaysNutrition(),
    ]);

  const foodSignature =
    foods.map(
      (food) => ({
        id: food.id,
        savedAt:
          food.savedAt,

        calories:
          food.calories,

        protein:
          food.protein,

        carbs:
          food.carbs,

        fat:
          food.fat,
      })
    );

  return JSON.stringify({
    date:
      getLocalDateKey(),

    goals:
      goals
        ? {
            calories:
              goals.calories,

            protein:
              goals.protein,

            carbs:
              goals.carbs,

            fat:
              goals.fat,

            generatedAt:
              goals.generatedAt,
          }
        : null,

    totals,

    foods:
      foodSignature,
  });
}
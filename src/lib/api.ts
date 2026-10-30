const API_URL = process.env.EXPO_PUBLIC_AI_SERVER_URL;

export type FoodAnalysis = {
  score: number;
  verdict: string;
  allergenWarning: string[];
  explanation: string;
  suggestions: string[];
};

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type GeneratedNutritionGoals = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  explanation: string;
};

async function callAIServer(body: object) {
  if (!API_URL) {
    throw new Error(
      'EXPO_PUBLIC_AI_SERVER_URL is missing from .env'
    );
  }

  const response = await fetch(`${API_URL}/api/ai`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const message =
      await response.text();

    throw new Error(
      `AI server error ${response.status}: ${message}`
    );
  }

  return response.json();
}

/*
 * FOOD ANALYSIS
 */

export async function analyzeFood(
  productData: any,
  profile: any
): Promise<FoodAnalysis> {
  const nutriments =
    productData?.nutriments ?? {};

  const simplifiedFood = {
    name:
      productData?.product_name ||
      productData?.product_name_en ||
      'Unknown product',

    brand:
      productData?.brands ||
      'Unknown brand',

    servingSize:
      productData?.serving_size ||
      null,

    ingredients:
      productData?.ingredients_text_en ||
      productData?.ingredients_text ||
      null,

    allergens:
      productData?.allergens ||
      productData?.allergens_tags ||
      [],

    categories:
      productData?.categories ||
      null,

    nutrition: {
      caloriesPer100g:
        nutriments[
          'energy-kcal_100g'
        ] ?? null,

      caloriesPerServing:
        nutriments[
          'energy-kcal_serving'
        ] ?? null,

      proteinPer100g:
        nutriments.proteins_100g ??
        null,

      proteinPerServing:
        nutriments.proteins_serving ??
        null,

      carbsPer100g:
        nutriments.carbohydrates_100g ??
        null,

      carbsPerServing:
        nutriments.carbohydrates_serving ??
        null,

      fatPer100g:
        nutriments.fat_100g ??
        null,

      fatPerServing:
        nutriments.fat_serving ??
        null,

      saturatedFatPer100g:
        nutriments[
          'saturated-fat_100g'
        ] ?? null,

      sugarPer100g:
        nutriments.sugars_100g ??
        null,

      fiberPer100g:
        nutriments.fiber_100g ??
        null,

      sodiumPer100g:
        nutriments.sodium_100g ??
        null,
    },

    nutritionGrade:
      productData?.nutrition_grades ||
      null,

    novaGroup:
      productData?.nova_group ||
      null,
  };

  const simplifiedProfile = profile
    ? {
        birthday:
          profile.birthday ??
          null,

        age:
          profile.age ??
          null,

        weight:
          profile.weight ??
          null,

        heightFeet:
          profile.heightFeet ??
          profile.heightFt ??
          null,

        heightInches:
          profile.heightInches ??
          profile.heightIn ??
          null,

        healthGoal:
          profile.healthGoal ??
          profile.goal ??
          null,

        conditions:
          profile.conditions ??
          [],

        allergies:
          profile.allergies ??
          [],

        diet:
          profile.diet ??
          [],
      }
    : null;

  const prompt = `
You are a nutrition assistant inside a fitness and food tracking app.

Analyze this food based on the user's health profile.

FOOD:
${JSON.stringify(simplifiedFood, null, 2)}

USER PROFILE:
${JSON.stringify(simplifiedProfile, null, 2)}

Return ONLY valid JSON in exactly this format:

{
  "score": 0,
  "verdict": "string",
  "allergenWarning": [],
  "explanation": "string",
  "suggestions": []
}

Scoring:
- 0 = very poor fit for this user
- 100 = excellent fit for this user

Consider:
- calories
- protein
- carbohydrates
- fat
- sugar
- sodium
- ingredients
- allergens
- dietary preferences
- the user's fitness and health goals

Keep the explanation concise.

If there are no known allergen concerns,
return an empty allergenWarning array.
`;

  const data =
    await callAIServer({
      type: 'food-analysis',
      prompt,
    });

  if (!data.response) {
    throw new Error(
      'AI server returned no response'
    );
  }

  const cleanedResponse =
    data.response
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();

  const analysis:
    FoodAnalysis =
      JSON.parse(
        cleanedResponse
      );

  return {
    score:
      Number(
        analysis.score
      ),

    verdict:
      analysis.verdict,

    allergenWarning:
      Array.isArray(
        analysis.allergenWarning
      )
        ? analysis.allergenWarning
        : [],

    explanation:
      analysis.explanation,

    suggestions:
      Array.isArray(
        analysis.suggestions
      )
        ? analysis.suggestions
        : [],
  };
}

/*
 * CHATBOT
 */

export async function chatWithAI(
  messages: ChatMessage[],
  profile?: any
): Promise<string> {
  const recentMessages =
    messages.slice(-12);

  const data =
    await callAIServer({
      type: 'chat',
      messages:
        recentMessages,

      profile:
        profile ?? null,
    });

  if (!data.response) {
    throw new Error(
      'AI server returned no response'
    );
  }

  return data.response;
}

/*
 * AI NUTRITION GOALS
 */

export async function generateNutritionGoals(
  profile: any
): Promise<GeneratedNutritionGoals> {
  const simplifiedProfile = {
    birthday:
      profile?.birthday ??
      null,

    age:
      profile?.age ??
      null,

    weight:
      profile?.weight ??
      null,

    heightFeet:
      profile?.heightFeet ??
      profile?.heightFt ??
      null,

    heightInches:
      profile?.heightInches ??
      profile?.heightIn ??
      null,

    healthGoal:
      profile?.healthGoal ??
      profile?.goal ??
      null,

    conditions:
      profile?.conditions ??
      [],

    allergies:
      profile?.allergies ??
      [],

    diet:
      profile?.diet ??
      [],
  };

  const data =
    await callAIServer({
      type:
        'nutrition-goals',

      profile:
        simplifiedProfile,
    });

  if (!data.response) {
    throw new Error(
      'AI server returned no response'
    );
  }

  const cleanedResponse =
    data.response
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();

  const goals:
    GeneratedNutritionGoals =
      JSON.parse(
        cleanedResponse
      );

  const calories =
    Math.round(
      Number(
        goals.calories
      )
    );

  const protein =
    Math.round(
      Number(
        goals.protein
      )
    );

  const carbs =
    Math.round(
      Number(
        goals.carbs
      )
    );

  const fat =
    Math.round(
      Number(
        goals.fat
      )
    );

  if (
    !Number.isFinite(
      calories
    ) ||
    !Number.isFinite(
      protein
    ) ||
    !Number.isFinite(
      carbs
    ) ||
    !Number.isFinite(
      fat
    )
  ) {
    throw new Error(
      'AI returned invalid nutrition goals'
    );
  }

  return {
    calories,
    protein,
    carbs,
    fat,

    explanation:
      goals.explanation ||
      'AI-generated daily nutrition targets based on the saved health profile.',
  };
}

/*
 * AUTOMATIC DAILY AI INSIGHT
 */

export async function generateDailyInsight(
  profile: any,
  nutritionContext: any
): Promise<string> {
  const simplifiedProfile =
    profile
      ? {
          age:
            profile.age ??
            null,

          weight:
            profile.weight ??
            null,

          heightFeet:
            profile.heightFeet ??
            profile.heightFt ??
            null,

          heightInches:
            profile.heightInches ??
            profile.heightIn ??
            null,

          healthGoal:
            profile.healthGoal ??
            profile.goal ??
            null,

          conditions:
            profile.conditions ??
            [],

          allergies:
            profile.allergies ??
            [],

          diet:
            profile.diet ??
            [],
        }
      : null;

  const data =
    await callAIServer({
      type:
        'daily-insight',

      profile:
        simplifiedProfile,

      nutritionContext,
    });

  if (!data.response) {
    throw new Error(
      'AI server returned no response'
    );
  }

  return String(
    data.response
  ).trim();
}
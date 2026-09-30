const API_URL = "http://10.4.8.143:3002";

export type FoodAnalysis = {
  score: number;
  verdict: string;
  allergenWarning: string[];
  explanation: string;
  suggestions: string[];
};

export async function analyzeFood(
  productData: any,
  profile: any
): Promise<FoodAnalysis> {
  const prompt = `
You are a nutrition assistant inside a fitness and food tracking app.

Analyze this food based on the user's health profile.

FOOD:
${JSON.stringify(productData, null, 2)}

USER PROFILE:
${JSON.stringify(profile, null, 2)}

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

The score should consider the user's profile, nutrition information, allergens,
dietary preferences, and goals.

If there are no known allergen concerns, return an empty allergenWarning array.

Give a short explanation and a few practical suggestions.
`;

  try {
    const response = await fetch(`${API_URL}/api/ai`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt,
      }),
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.response) {
      throw new Error("AI server returned no response");
    }

    // Gemini may occasionally wrap JSON in ```json ... ```
    const cleanedResponse = data.response
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const analysis: FoodAnalysis = JSON.parse(cleanedResponse);

    return {
      score: Number(analysis.score),
      verdict: analysis.verdict,
      allergenWarning: Array.isArray(analysis.allergenWarning)
        ? analysis.allergenWarning
        : [],
      explanation: analysis.explanation,
      suggestions: Array.isArray(analysis.suggestions)
        ? analysis.suggestions
        : [],
    };
  } catch (error) {
    console.error("Food analysis error:", error);
    throw error;
  }
}
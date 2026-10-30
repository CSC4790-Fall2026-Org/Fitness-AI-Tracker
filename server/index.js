const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const OpenAI = require("openai");
const path = require("path");

// Load .env from the Fitness-AI-Tracker root directory
dotenv.config({
  path: path.join(__dirname, "..", ".env"),
});

const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.FREELLMAPI_API_KEY,
  baseURL: "http://127.0.0.1:31415/v1",
});

const FITNESS_SYSTEM_PROMPT = `
You are Fitness AI Coach, an assistant inside a fitness and nutrition app.

You help users with:
- exercise
- workout routines
- building muscle
- gaining strength
- fat loss
- nutrition
- calories
- protein and macronutrients
- recovery
- sleep
- general fitness questions

Give practical, understandable answers.

Keep responses reasonably concise unless the user asks for more detail.

When the user's health profile is provided, use relevant information from it
to personalize your answer.

Never invent information about the user that is not contained in their profile.

You are not a doctor. Do not diagnose medical conditions or present your
responses as professional medical advice. If a question involves potentially
serious symptoms or an emergency, advise the user to seek appropriate
professional medical care.
`;

const NUTRITION_GOALS_SYSTEM_PROMPT = `
You generate estimated daily nutrition targets for a fitness tracking app.

Use only the health profile that is provided.

Return ONLY valid JSON.
Do not use markdown.
Do not wrap the JSON in code fences.
Do not include any text before or after the JSON.

Return exactly this shape:

{
  "calories": 0,
  "protein": 0,
  "carbs": 0,
  "fat": 0,
  "explanation": "string"
}

The values represent DAILY targets:
- calories in kcal
- protein in grams
- carbs in grams
- fat in grams

Use the user's age, body weight, height, stated fitness goal,
dietary preferences, and relevant health information when available.

If important information is missing, make a reasonable conservative estimate
rather than inventing detailed facts.

Keep the explanation short and understandable.

Use reasonable target ranges for a typical adult:
- calories: 1200 to 5000 kcal
- protein: 40 to 300 g
- carbs: 50 to 700 g
- fat: 30 to 200 g

The calorie target and macros should be reasonably consistent with each other.

These are general fitness estimates, not medical nutrition therapy.
`;

const DAILY_INSIGHT_SYSTEM_PROMPT = `
You are Fitness AI Coach.

Create ONE short, practical daily nutrition insight.

Use:
- the user's saved health profile when relevant
- daily nutrition goals
- today's logged nutrition totals
- remaining calories and macros
- recent logged foods

Rules:
- Do not invent foods.
- Do not invent health conditions.
- Do not invent measurements.
- Base the advice only on the provided profile and nutrition context.
- Keep the answer to 1 to 3 short sentences.
- Do not use markdown headings.
- Do not return JSON.
- Do not repeat every number unless useful.

Useful insight examples:
- mention if protein is notably low
- mention if calories are almost used up
- mention if the user is generally on track
- suggest what kind of next meal would help
- point out if a macro target is already met
- keep recommendations practical

This is general fitness guidance, not medical advice.
`;

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
  });
});

app.post("/api/ai", async (req, res) => {
  try {
    const {
      type,
      prompt,
      messages,
      profile,
      nutritionContext,
    } = req.body;

    let aiMessages;

    // -------------------------
    // CHATBOT MODE
    // -------------------------
    if (type === "chat") {
      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({
          error: "Messages are required for chat.",
        });
      }

      let systemPrompt = FITNESS_SYSTEM_PROMPT;

      if (profile) {
        systemPrompt += `

Here is the user's saved health profile:

${JSON.stringify(profile, null, 2)}

Only use profile information when it is relevant to the user's question.
`;
      }

      const validMessages = messages
        .filter(
          (message) =>
            message &&
            (message.role === "user" ||
              message.role === "assistant") &&
            typeof message.content === "string"
        )
        .map((message) => ({
          role: message.role,
          content: message.content,
        }));

      aiMessages = [
        {
          role: "system",
          content: systemPrompt,
        },
        ...validMessages,
      ];
    }

    // -------------------------
    // NUTRITION GOALS MODE
    // -------------------------
    else if (type === "nutrition-goals") {
      if (!profile) {
        return res.status(400).json({
          error: "Profile is required for nutrition goals.",
        });
      }

      aiMessages = [
        {
          role: "system",
          content: NUTRITION_GOALS_SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: `
Generate daily nutrition targets for this user.

USER PROFILE:
${JSON.stringify(profile, null, 2)}
`,
        },
      ];
    }

    // -------------------------
    // DAILY INSIGHT MODE
    // -------------------------
    else if (type === "daily-insight") {
      if (!nutritionContext) {
        return res.status(400).json({
          error: "Nutrition context is required.",
        });
      }

      aiMessages = [
        {
          role: "system",
          content: DAILY_INSIGHT_SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: `
USER PROFILE:
${JSON.stringify(profile ?? null, null, 2)}

TODAY'S NUTRITION CONTEXT:
${JSON.stringify(nutritionContext, null, 2)}
`,
        },
      ];
    }

    // -------------------------
    // FOOD ANALYSIS / STANDARD PROMPT MODE
    // -------------------------
    else {
      if (!prompt) {
        return res.status(400).json({
          error: "Prompt is required.",
        });
      }

      aiMessages = [
        {
          role: "user",
          content: prompt,
        },
      ];
    }

    const response = await client.chat.completions.create({
      model: "auto",
      messages: aiMessages,
    });

    const content = response.choices?.[0]?.message?.content;

    if (!content) {
      return res.status(500).json({
        error: "AI returned an empty response.",
      });
    }

    res.json({
      response: content,
    });
  } catch (error) {
    console.error("AI Error:", error);

    res.status(500).json({
      error: "Failed to get AI response.",
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`AI server running on port ${PORT}`);
});
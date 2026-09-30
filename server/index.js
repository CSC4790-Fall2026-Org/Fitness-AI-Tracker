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
  baseURL: "http://localhost:3001/v1",
});

app.post("/api/ai", async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({
        error: "Prompt is required",
      });
    }

    const response = await client.chat.completions.create({
      model: "auto",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    res.json({
      response: response.choices[0].message.content,
    });
  } catch (error) {
    console.error("AI Error:", error);

    res.status(500).json({
      error: "Failed to get AI response",
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`AI server running on port ${PORT}`);
});
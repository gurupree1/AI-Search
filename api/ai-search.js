import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method not allowed",
    });
  }

  try {
    const { query } = req.body;

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: query,
    });

    const text = response.text;

    res.status(200).json({
      result: {
        title: query,
        confidence: 95,
        summary: text,
        points: [text],
        sources: [
          {
            name: "Google Gemini",
            type: "AI",
          },
        ],
      },
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
}
const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || "gemini-3.6-flash";
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";

function json(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

async function geminiGenerate(model, body) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not configured on the server.");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key
      },
      body: JSON.stringify(body)
    }
  );

  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || "Gemini API request failed.";
    throw new Error(message);
  }
  return data;
}

function extractText(data) {
  return (data?.candidates || [])
    .flatMap(c => c?.content?.parts || [])
    .map(p => p?.text || "")
    .filter(Boolean)
    .join("\n");
}

function extractImage(data) {
  const part = (data?.candidates || [])
    .flatMap(c => c?.content?.parts || [])
    .find(p => p?.inlineData?.data || p?.inline_data?.data);

  if (!part) return null;
  const inline = part.inlineData || part.inline_data;
  const mime = inline.mimeType || inline.mime_type || "image/png";
  return `data:${mime};base64,${inline.data}`;
}

function safeJSON(text) {
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "POST only." });

  try {
    const { action, ingredients = [], mood = "balanced", time = 30, taste = "balanced", dish, description } = req.body || {};

    if (action === "recommend") {
      if (!Array.isArray(ingredients) || ingredients.length < 1) {
        return json(res, 400, { error: "Please provide at least one ingredient." });
      }

      const prompt = `
You are ChefPrashant AI, a practical food discovery assistant.
The user wants dishes they can make primarily from ingredients they already have.

Available ingredients: ${ingredients.join(", ")}
Mood: ${mood}
Maximum cooking time: ${time} minutes
Taste preference: ${taste}

Return ONLY valid JSON, with this exact shape:
{
  "foods": [
    {
      "name": "dish name",
      "match_score": 94,
      "ingredient_match": "5/6 available",
      "time_minutes": 20,
      "difficulty": "Easy",
      "description": "short useful description",
      "ingredients": ["quantity + ingredient"],
      "good_about_it": ["balanced general benefit", "another positive"],
      "things_to_consider": ["practical consideration"],
      "steps": ["step 1", "step 2", "step 3"]
    }
  ]
}

Rules:
- Return exactly 4 distinct dishes.
- Prioritize dishes that use the user's existing ingredients.
- Do not invent that an ingredient is available.
- Missing ingredients are allowed, but keep them minimal and clearly include them in ingredients.
- Respect the maximum cooking time.
- Do not make medical claims or promise health outcomes.
- "good_about_it" and "things_to_consider" should be general food/nutrition observations, not diagnoses.
- Make the dishes realistic and culturally varied when appropriate.
- Match score should reflect how many key ingredients the user already has.
`;

      const data = await geminiGenerate(TEXT_MODEL, {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: "application/json"
        }
      });

      const parsed = safeJSON(extractText(data));
      return json(res, 200, parsed);
    }

    if (action === "challenge") {
      const prompt = `
Create one fun, safe cooking challenge for a user.
Available ingredients: ${ingredients.join(", ")}
Time limit: ${time} minutes
Taste preference: ${taste}

Return ONLY valid JSON:
{
  "title": "short challenge title",
  "challenge": "clear challenge description",
  "time_limit": 30,
  "bonus": "creative bonus goal"
}
Do not require dangerous techniques or unsafe food handling.
`;
      const data = await geminiGenerate(TEXT_MODEL, {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.9,
          responseMimeType: "application/json"
        }
      });
      return json(res, 200, safeJSON(extractText(data)));
    }

    if (action === "image") {
      if (!dish) return json(res, 400, { error: "Dish name is required." });

      const prompt = `
Create a realistic, appetizing food photograph of "${dish}".
Dish description: ${description || dish}.
Professional restaurant food photography, natural lighting, appetizing plating,
realistic ingredients, shallow depth of field, clean background, no text, no logos,
single finished dish centered in the frame.
`;

      const data = await geminiGenerate(IMAGE_MODEL, {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ["IMAGE"],
          responseFormat: {
            image: {
              aspectRatio: "4:3",
              imageSize: "1K"
            }
          }
        }
      });

      const image = extractImage(data);
      if (!image) return json(res, 502, { error: "The image model did not return an image." });
      return json(res, 200, { image });
    }

    return json(res, 400, { error: "Unknown action." });
  } catch (error) {
    console.error(error);
    return json(res, 500, { error: error.message || "Something went wrong." });
  }
};

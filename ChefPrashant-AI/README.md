# ChefPrashant AI

ChefPrashant AI is a database-free AI food discovery web app.

## What it does

- Takes ingredients the user already has
- Considers mood, taste and cooking time
- Generates four personalized food ideas
- Shows ingredient match score
- Provides ingredients, preparation steps, good aspects and things to consider
- Generates an AI food photo for a selected dish
- Creates a fun Chef Challenge
- Uses browser-side state only; no database is required

## Stack

- HTML
- CSS
- JavaScript
- Vercel Serverless Function
- Google Gemini API
- GitHub for source control

## Project structure

```text
ChefPrashant-AI/
├── index.html
├── css/style.css
├── js/app.js
├── api/generate.js
├── package.json
├── vercel.json
├── .env.example
├── .gitignore
└── README.md
```

## Deploy

1. Create a GitHub repository named `ChefPrashant-AI`.
2. Upload all files from this project.
3. Import the repository into Vercel.
4. In Vercel Project Settings -> Environment Variables, add:
   `GEMINI_API_KEY` = your Google Gemini API key.
5. Optionally set:
   `GEMINI_TEXT_MODEL` and `GEMINI_IMAGE_MODEL` if you want different models.
6. Deploy.

The Gemini key stays in the serverless function and is never placed in browser JavaScript.

## Local development

Install Node.js 18+ and Vercel CLI:

```bash
npm install -g vercel
vercel dev
```

Then open the local URL shown by Vercel.

Do not put your API key into `js/app.js`, `index.html`, or any file committed to GitHub.

## Notes

ChefPrashant provides general food information. Nutrition and health-related notes are intentionally phrased as general considerations, not medical advice.

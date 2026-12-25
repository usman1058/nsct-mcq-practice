# NSCT Practice

Free NSCT 2027 preparation for computing students in Pakistan. Practice **1,330 multiple-choice questions**, review subject and topic guides, take timed quizzes, and prepare for the Part B prompt-writing task.

## Study tools

- **MCQ practice:** browse questions by subject and topic, or take timed mock quizzes with scores and answer feedback.
- **Voice Coach:** listen to questions and answer aloud or by tapping an option.
- **Prompt Lab:** draft a Part B style prompt and get structured, formative self-review.
- **Optional AI tutor:** ask follow-up questions about an MCQ using your own OpenAI, Google Gemini, or Anthropic API key. Written quizzes, scores, Voice Coach questions, and Prompt Lab self-review are available without an API key.

## Subjects

The question bank covers computer networks and cloud computing, cyber security, AI and machine learning, programming in C++, Java and Python, databases, web development, data structures and algorithms, operating systems, and software engineering.

## Run locally

Requirements: Node.js and npm.

```sh
npm install
npm run build
```

The static site is generated in `public/`. To run the site with its serverless API routes locally, use the Vercel CLI:

```sh
npx vercel dev
```

Voice input requires localhost or HTTPS, microphone permission, and browser speech recognition support.

## Optional question reports

The question-report endpoint stores reports in a Neon database. Set `DATABASE_URL` in the Vercel project’s production environment to the pooled Neon connection string. Reports use the `question_reports` table.

## Deploy on Vercel

This repository is configured for Vercel. Import it from GitHub and use `main` as the production branch. The build command is `node build.js` and the output directory is `public`; these settings are also declared in `vercel.json`.

Set `SITE_URL` to the canonical HTTPS site origin for production. The build uses that origin to generate canonical URLs, social sharing metadata, and `sitemap.xml`. When `SITE_URL` is unset, Vercel’s production domain is used when available.

## Search engine setup

The production build creates a sitemap and canonical metadata for published pages, plus `robots.txt`. After the public production domain is available:

1. Set `SITE_URL` to that domain and redeploy.
2. Verify the domain in Google Search Console.
3. Submit `https://your-domain.example/sitemap.xml` in Search Console.
4. Confirm that `/robots.txt` and `/sitemap.xml` are reachable on the public domain.

Use the canonical custom domain for Search Console when one is configured, rather than a temporary deployment URL.

## Project layout

- `src/` — HTML pages, styles, browser scripts, and static assets.
- `api/` — serverless endpoints for question reports and the optional tutor.
- `lib/` — shared server-side helpers.
- `build.js` — copies the site into `public/` and generates SEO metadata and the sitemap.
- `vercel.json` — Vercel build, output, function, and route settings.

## Privacy and API keys

AI provider keys are entered by the visitor and held in page memory; they are cleared when the page is reloaded or left. Requests to the optional tutor are sent to the selected AI provider. Do not commit API keys or production secrets to this repository.


# NSCT Practice

Run `npm run build` to generate the static site in `public/`. For local development with the question-report and AI routes, run `npx vercel dev`. Voice Coach needs HTTPS or localhost, browser microphone permission, and a browser with speech recognition for spoken answers. The operating system selects the headset input and output. Use **Preview voice** and **Check microphone** before starting a round.

The **Optional API tutor** accepts OpenAI, Google AI Studio (Gemini), and Anthropic Claude keys. Select the provider that issued your key. A key stays in page memory and clears when you leave or reload. The optional Studio voice uses an OpenAI key and falls back to browser speech if it cannot play a matching response. Written quizzes, Voice Coach questions, answer feedback, scores, and Prompt Lab self-review work without a key.

## Production and search indexing

1. Import the GitHub repository into Vercel and select `main` as the production branch. Vercel reads the build settings from `vercel.json`.
2. For question reports, set the production `DATABASE_URL` to the pooled connection string for the Neon database. Reports are stored in `question_reports`.
3. Use the public production domain as the Google Search Console URL-prefix property and submit `sitemap.xml` after verifying ownership.

The build generates the sitemap, canonical URLs, and share metadata from the production origin. If a custom domain should be canonical, set the production `SITE_URL` to that HTTPS origin and redeploy. Verify that the public domain serves `robots.txt` and `sitemap.xml`; use the production domain for Search Console rather than the unique deployment URL.


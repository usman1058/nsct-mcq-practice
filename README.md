# NSCT 2027 Test Preparation — Free MCQs and Mock Tests

**Prepare for Pakistan’s HEC National Skill Competency Test (NSCT) 2027** with free subject-wise computing MCQs, online practice quizzes, timed mock tests, an exam-pattern guide, and Part B prompt-writing practice for 7th- and 8th-semester students.

🌐 **Live site:** [nsct.unifexsolutions.com](https://nsct.unifexsolutions.com/)

📘 **2027 syllabus and test pattern:** [NSCT 2027 exam guide](https://nsct.unifexsolutions.com/nsct-2027/)

🧪 **Start MCQ practice:** [Online quiz and mock tests](https://nsct.unifexsolutions.com/practice/)

This is an independent student study project and is not affiliated with HEC. Always confirm exam dates, eligibility, registration, and the final framework with [HEC](https://www.hec.gov.pk/english/HECAnnouncements/Pages/NSCT-2027.aspx) and your university.

## Prepare for NSCT 2027

- **1,330 computing MCQs** grouped by subject and topic.
- **Timed quizzes and mock tests** with scores and answer feedback.
- **Part B Prompt Lab** for timed scenario-based prompt-writing practice.
- **Voice Coach** for spoken question practice.
- **Optional AI tutor** for follow-up questions using a visitor’s own OpenAI, Google Gemini, or Anthropic API key. The core quiz, scoring, Voice Coach, and Prompt Lab work without an API key.

The question bank covers computer networks and cloud computing, cyber security, AI and machine learning, programming in C++, Java and Python, databases, web development, data structures and algorithms, operating systems, and software engineering.

## NSCT search topics covered

The site uses the official name **National Skill Competency Test (NSCT)** and answers common student searches with clear, useful pages:

- NSCT 2027 test preparation in Pakistan
- NSCT 2027 syllabus, exam date, and paper pattern
- NSCT MCQ practice online and timed mock tests
- NSCT Part A computing core and Part B prompt-writing practice
- NSCT preparation for 7th- and 8th-semester computing and IT students

Some students may search “NST test” or “NSC preparation.” HEC’s computing assessment is officially called **NSCT**; the site clarifies the acronym rather than presenting unrelated tests as the same exam. Practice questions are original study material, not official questions or past papers.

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

Voice input requires localhost or HTTPS, microphone permission, and browser speech-recognition support.

## Optional question reports

The question-report endpoint stores reports in a Neon database. Set `DATABASE_URL` in the Vercel project’s production environment to the pooled Neon connection string. Reports use the `question_reports` table.

## Deploy on Vercel

Import this repository into Vercel and use `main` as the production branch. The build command is `node build.js`, and the output directory is `public`; both are declared in `vercel.json`.

Set `SITE_URL` to the canonical HTTPS origin for production. The build uses it for canonical URLs, social-sharing metadata, structured data, and `sitemap.xml`. When `SITE_URL` is unset, Vercel’s production URL is used when available.

## Search engine setup

The production build writes canonical metadata, structured data, a sitemap, and `robots.txt` for published pages. For a new production domain:

1. Set `SITE_URL` to the canonical domain and deploy the production branch.
2. Verify the domain property in Google Search Console.
3. Submit `https://your-domain.example/sitemap.xml` in Search Console.
4. Inspect the homepage URL and request indexing after checking that the live test passes.
5. Review the Pages and Performance reports as Google crawls the site.

The NSCT sitemap currently contains 147 page URLs. A sitemap submission and indexing request help Google discover pages; they do not guarantee indexing or a particular ranking. Keep exam details current, link to official HEC material, and add genuinely useful practice content over time.

## Project layout

- `src/` — HTML pages, styles, browser scripts, and static assets.
- `api/` — serverless endpoints for question reports and the optional tutor.
- `lib/` — shared server-side helpers.
- `build.js` — copies the site into `public/` and generates canonical metadata and the sitemap.
- `vercel.json` — Vercel build, output, function, and route settings.

## Privacy and API keys

AI provider keys are entered by the visitor and held in page memory; they are cleared when the page is reloaded or left. Requests to the optional tutor are sent to the selected AI provider. Do not commit API keys or production secrets to this repository.


# Resume Prompt Builder

**Live at [resume.mentorship.bd](https://resume.mentorship.bd)**

A free tool by [Oritro's Mentorship](https://mentorship.bd). It is not a resume builder: it is a
**prompt builder for a resume**. Engineers answer a short chain of questions (target role, experience,
market, stack, how they work with people, which resume patterns fit, and optionally how it should look),
and get one precise prompt to paste into any AI. The prompt makes the AI interview them for missing
detail, write only from their facts, and check every bullet against a quality bar.

Everything runs in the browser, and answers are never saved or sent. See [Privacy and analytics](#privacy-and-analytics).

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # prompt and selection logic
npm run build      # type-check + static build into dist/
```

## Where things live

| Path | What |
| --- | --- |
| `src/content/sections/*.json` | The 14 resume sections and their variant cards (template, why, watch, evidence grade, sources) |
| `src/content/rules.json` | Single-choice sections, mutually exclusive cards, AI-policy and situation mappings, section order |
| `src/content/stack.json` | Languages, platforms, frameworks and tools, with the job types each is common for |
| `src/content/communication.json` | Collaboration signals: an example of the evidence, and the question the AI must ask |
| `src/content/look.json` | Markets (photo norms, spelling, date format), photo, colour, typeface and bullet-length options, length text |
| `src/content/playbook.json` | The interview playbook and question bank, finding-the-numbers tactics, human-voice rules and word swaps, level guidance |
| `src/content/examples.json` | Weak-to-strong bullet examples shown on the Experience screen |
| `src/logic/` | Pure functions: defaults and selection, the result model, the prompt and checklist builders |
| `src/ui/` | Screens, step definitions and icons |
| `public/_headers` | Cloudflare Pages security headers |

Content edits never need code changes: cards are referred to by their stable numeric `id`, and
behaviour such as "projects before experience" is an `effects` flag on the card.

## The prompt

The prompt is assembled from named sections (`src/logic/prompt.ts`). People can send it as one message
or as two: part 1 ends by telling the AI to reply only "Got part 1 of 2. Paste part 2." and wait; part 2
always carries the job posting, the facts and the start instruction, so the AI never begins before it
has the whole brief.

## Privacy and analytics

The builder keeps every answer in memory inside the browser tab; nothing is stored or sent. The only
network request is privacy-friendly, self-hosted visitor analytics: page views, referrer, screen size,
browser language and button clicks, so we can count how many people use the tool. No cookies, no form
contents, no session recording, and the data is never sold or shared with marketers. The page also stops
copied text from reaching the analytics script, and marks text fields and the prompt preview as blocked
from recording. The Content-Security-Policy in `public/_headers` allows that one analytics host and
nothing else.

## SEO and social sharing

`index.html` carries the title, description, canonical URL, Open Graph and Twitter card tags, and
`WebApplication` structured data, plus a short crawlable summary that the app replaces on load.
`public/` holds `og-image.png` (1200×630), the app icons, `site.webmanifest`, `robots.txt` and
`sitemap.xml`. `tests/seo.test.ts` fails if any of these go missing.

The share image and icons are rendered from `scripts/social-card.html`. After editing it:

```bash
NODE_PATH=$(npm root -g) node scripts/make-social-images.mjs
```

The site's URL (`https://resume.mentorship.bd/`) is written into `index.html`, `robots.txt`,
`sitemap.xml` and the tests; change all four if the domain changes.

## Credits

The playbooks adapt ideas from three MIT-licensed projects:

- [mzupan/tech-resume](https://github.com/mzupan/tech-resume): interview question bank, level guidance,
  human-voice rules and word swaps, company context line
- [Paramchoudhary/ResumeSkills](https://github.com/Paramchoudhary/ResumeSkills): finding numbers when you
  think you have none, weak-to-strong bullet teaching
- [salehabbaas/resume-builder](https://github.com/salehabbaas/resume-builder): market spelling and date
  rules, bullet length styles, the decisions report

## Deploy (Cloudflare Pages)

- Build command: `npm run build`
- Build output directory: `dist`
- Node version: 20 or later
- Custom domain: `resume.mentorship.bd`

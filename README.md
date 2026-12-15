# Resume Prompt Builder

A free tool by [Oritro's Mentorship](https://mentorship.bd). It is not a resume builder: it is a
**prompt builder for a resume**. Engineers answer a short chain of questions (target role, experience,
market, stack, how they work with people, which resume patterns fit, and optionally how it should look),
and get one precise prompt to paste into any AI. The prompt makes the AI interview them for missing
detail, write only from their facts, and check every bullet against a quality bar.

Everything runs in the browser. Nothing is saved or sent: no storage, no analytics, and the production
Content-Security-Policy blocks all network requests (`connect-src 'none'`).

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
| `src/content/look.json` | Markets (and their photo norms), photo, colour and typeface options, length text |
| `src/logic/` | Pure functions: defaults and selection, the result model, the prompt and checklist builders |
| `src/ui/` | Screens, step definitions and icons |
| `public/_headers` | Cloudflare Pages security headers |

Content edits never need code changes: cards are referred to by their stable numeric `id`, and
behaviour such as "projects before experience" is an `effects` flag on the card.

## Deploy (Cloudflare Pages)

- Build command: `npm run build`
- Build output directory: `dist`
- Node version: 20 or later
- Custom domain: `resume.mentorship.bd`

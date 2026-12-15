import { JOB_TYPE, LOOK, PLAYBOOK } from '../content';
import type { LevelKey, State, Variant } from '../types';
import { colorOf, DOC, fontOf, lengthText, model, oneLine, photoChoice, regionOf, yearsLabel } from './model';

/** Which level guidance applies, from the job type and years of experience. */
export function levelFor(s: State): LevelKey {
  if (s.type === 'NG') return 'entry';
  if (s.type === 'STF') return 'staff';
  if (s.type === 'EM') return s.years === '12+' ? 'director' : 'manager';
  if (s.years === '0-2') return 'entry';
  if (s.years === '2-5') return 'mid';
  return 'senior';
}

/** One blueprint card as a single compact line: the form to follow and the failure to avoid. */
const card = (v: Variant) => `- ${v.title}. Form: ${oneLine(v.sample)} | Avoid: ${v.watch}`;

const FACTS_PLACEHOLDER = [
  '[PASTE YOUR FACTS HERE. The fastest start: paste your current resume or your LinkedIn profile export, then add rough notes. Include:]',
  '- Name, city and country, email, phone, LinkedIn, GitHub, personal site',
  '- Each job: company (and what it does, if not well known), title, dates, team size, what you built or changed, who used it, and any number you can back up (and how it was measured)',
  '- Projects: what, for whom, stack, links, outcomes',
  '- Education, certifications (with verification links), open-source work (PR links)',
  '- Anything you want left out',
].join('\n');

export interface PromptSection { key: string; text: string }

export function buildSections(s: State): PromptSection[] {
  const M = model(s);
  const T = s.type ? JOB_TYPE[s.type] : null;
  const region = regionOf(s);
  const level = PLAYBOOK.levels[levelFor(s)];
  const out: PromptSection[] = [];
  const add = (key: string, lines: string[]) => out.push({ key, text: lines.join('\n') });

  add('role', [
    '# ROLE',
    'You are a senior engineering recruiter and resume editor who has screened thousands of software-engineer resumes. Your job is to turn my raw facts into a resume that survives a demanding hiring manager\'s read, not only a keyword scan. You write ONLY from facts I give you: the MY FACTS block and my answers to your questions. You never make anything up.',
  ]);

  if (s.mode === 'interview') {
    add('how', [
      '# HOW WE WILL WORK',
      'Do not write the resume yet. Engineers almost always under-describe their work, so assume there is more behind every line. Interview me first:',
      ...PLAYBOOK.interview.map((x, i) => `${i + 1}. ${x}`),
      `${PLAYBOOK.interview.length + 1}. Draft only when every job is ready, or when I say "draft it". Anything still missing becomes [FILL: what is needed].`,
      '',
      'Question bank (pick what fits; never ask them all):',
      ...PLAYBOOK.questions.flatMap(q => [`- ${q.title}:`, ...q.items.map(i => `  - ${i}`)]),
    ]);
  } else {
    add('how', [
      '# HOW WE WILL WORK',
      '1. Read this whole brief and MY FACTS.',
      '2. Write the resume now. Where a fact is missing, write [FILL: what is needed]; never guess.',
      '3. After the outputs, ask me the 8 questions whose answers would improve the resume most, focused on missing scale, results and ownership.',
    ]);
  }

  add('rules', [
    '# HARD RULES (non-negotiable)',
    '1. Never invent an employer, title, date, number, tool, link, degree or outcome. If something is missing, write [FILL: what is needed] and list it under OPEN QUESTIONS.',
    '2. Every number, company, tool and project in the SECTION SPECS is a placeholder that only shows the form. Never copy them into my resume.',
    '3. Never stretch a fact to a bigger scope, title or level than it had. Do not strengthen a claim: if my facts say "helped" or "familiar", keep that level of ownership.',
    '4. Never add a skill from the job posting that I have not confirmed I have.',
    '5. No hidden text, white-on-white keywords or instructions aimed at AI screeners.',
    '6. Output plain text or Markdown, one column. No tables, text boxes, icons, emoji or skill bars. Standard section names (Experience, Skills, Projects, Education).',
    '7. Show communication and collaboration through evidence inside bullets. Never use adjectives like "excellent communicator", "team player", "passionate", "hard-working" or "detail-oriented".',
  ]);

  add('target', [
    '# TARGET',
    `- Job type: ${T ? `${T.name} (${T.desc})` : '[FILL: job type]'}`,
    `- Target job title: ${s.title.trim() || '[FILL: target job title]'}`,
    `- My experience: ${yearsLabel(s)}`,
    `- Market: ${region.label}. ${region.note}`,
    `- Spelling: ${region.spelling}. Dates: ${region.dates}`,
    `- Length: ${lengthText(s)}`,
    '',
    `## Write at this level: ${level.label}`,
    `- Scope a reader expects: ${level.scope}.`,
    `- Bullets should show: ${level.show}`,
    ...(level.summary ? [`- Summary: ${level.summary}.`] : []),
    '- If the posting sits at a higher level than my latest job, write my latest job in that level\'s shape using only facts that have that scope. If none do, ask me for my largest example; if there is none, tell me the resume will read one level lower.',
  ]);

  const { daily, used, want } = M.skills;
  add('skills', [
    '# MY SKILLS',
    ...(!daily.length && !used.length && !want.length
      ? ['I did not list my skills here. Pull them from MY FACTS, and ask me which ones I use daily versus have only used.']
      : [
        ...(daily.length ? [`- Use daily (list these first in Skills): ${daily.join(', ')}`] : []),
        ...(used.length ? [`- Have used in real work (list after the daily ones): ${used.join(', ')}`] : []),
        ...(want.length ? [`- Want to work with next (do NOT list these as skills): ${want.join(', ')}. Use them to decide which of my past work to put first, and to frame adjacent experience honestly in the summary.`] : []),
        '- Every skill in the Skills section must be backed by at least one bullet or project that shows it in use. If one is not, ask me for the evidence; if there is none, drop it and tell me which ones you dropped.',
        '- Each must-have from the posting needs a bullet that proves it in context, not only a Skills entry. Use the posting\'s exact spelling at least once.',
        '- Skills section: 3–5 labelled rows, 10–25 items, the posting\'s must-haves first in each row. No soft skills, no MS Office, no version numbers unless asked.',
      ]),
  ]);

  add('comm', [
    '# COMMUNICATION AND COLLABORATION (show, don\'t tell)',
    ...(M.comm.length
      ? ['I have done the things below. For each one, find a concrete instance in MY FACTS or ask me the question given, then fold it into an Experience or Projects bullet. Do not create a "Soft skills" section.',
        ...M.comm.map(c => `- ${c.title}. Ask me: ${c.ask}`)]
      : ['I did not flag any. Still ask me at least 3 questions to surface writing, cross-team work and mentoring, because a resume with no collaboration evidence reads as bare-bones.']),
    ...(s.spoken.trim() ? [`- Spoken languages (one line at the end of Skills): ${s.spoken.trim()}`] : []),
  ]);

  add('numbers', [
    '# FINDING THE NUMBERS',
    ...PLAYBOOK.numbers.map(x => `- ${x}`),
  ]);

  const bullets = LOOK.bullets.find(b => b.id === s.bullets);
  add('quality', [
    '# QUALITY BAR (check every line before you output)',
    '- Each bullet = a plain, specific verb + what I built or changed + scope (system, users, data or team) + a result (a number, or a concrete before-and-after). Duty bullets ("Responsible for…", "Worked on…") fail.',
    '- Each job has at least one bullet showing impact on users or the business, and at least one showing how I worked with other people.',
    '- A reader can tell the scale of each job within 10 seconds.',
    '- Every number traces back to MY FACTS or my answers, and I could explain how it was measured.',
    '- Every technology named is tied to what it was used for. Don\'t repeat the posting\'s tool list bullet by bullet.',
    '- Bullet budget: 3–5 for each of my two most recent jobs, 1–3 for older ones, title line only beyond ~15 years. Strongest and most relevant bullet first.',
    '- Role line: Title | Company | Location | dates. Under it, for an employer a hiring manager may not know, one short line of company context (what it does, one size or stage fact). Optionally end my two most recent jobs with a "Stack:" line of the main technologies used there, posting terms first.',
    '- About 475–750 words of resume text in total (~600 for one page, ~700 for two).',
    ...(bullets?.rule ? [`- Bullet style: ${bullets.rule}`] : []),
    '- No line could be pasted unchanged into another engineer\'s resume. If it could, make it specific or cut it.',
  ]);

  add('voice', [
    '# SOUND LIKE A PERSON, NOT AN AI',
    'Hiring managers penalise writing that is generic and unverifiable more than AI use as such. So:',
    ...PLAYBOOK.voice.rules.map(x => `- ${x}`),
    '- Word swaps: ' + PLAYBOOK.voice.swaps.map(([a, b]) => `${a} → ${b}`).join('; ') + '.',
  ]);

  add('order', ['# DOCUMENT ORDER', ...M.order.map((k, i) => `${i + 1}. ${DOC[k]}`)]);

  const specs: string[] = ['# SECTION SPECS', 'Each line gives a FORM to follow (its numbers and names are placeholders, never content) and the failure to AVOID.'];
  M.order.forEach(k => { if (M.by[k].length) specs.push('', `## ${DOC[k]}`, ...M.by[k].map(card)); });
  if (M.shape.length) specs.push('', '## My career shape (apply across sections)', ...M.shape.map(card));
  add('specs', specs);

  add('format', [
    '# FORMAT AND INTEGRITY RULES',
    ...M.rules.map(v => `- ${v.title}: ${oneLine(v.sample)} | Avoid: ${v.watch}`),
    `- Length: ${lengthText(s)}`,
    photoChoice(s) === 'photo'
      ? '- Photo: leave a marked placeholder for a small, professional headshot in the top corner. Never put text inside or over the image. Also give me a no-photo version of the header for postings that ask for none.'
      : '- Photo: do not include a photo, date of birth, marital status, religion or full street address.',
  ]);

  const color = colorOf(s), font = fontOf(s);
  if (color.id !== 'none' || font.id !== 'none') {
    add('design', [
      '# DESIGN',
      'These apply only when the resume becomes a styled document (Google Docs, Word, PDF). In plain-text output, ignore them here and repeat them at the end as STYLING NOTES for me.',
      ...(color.id === 'ink' ? ['- Colour: black and greys only. Name and section headings in near-black (#1A1A1A); dates and locations in mid-grey (#555555).']
        : color.hex ? [`- Accent colour: ${color.label} (${color.hex}). Use it only for my name, section headings and thin divider lines. Body text stays near-black (#1A1A1A) on white. No coloured backgrounds, sidebars, icons or skill bars.`] : []),
      ...(font.stack ? [`- Typeface: ${font.label.toLowerCase()} (${font.stack}). One family throughout; 10–11 pt body, 14–18 pt name.`] : []),
      '- Keep one column, so the design never changes the order in which the text extracts.',
    ]);
  }

  if (M.avoid.length) add('leave', ['# LEAVE OFF', ...M.avoid.map(v => `- ${v.title}: ${oneLine(v.sample).replace(/^AVOID\s*/, '')}`)]);

  add('posting', [
    '# JOB POSTING',
    'Mirror its exact title and its top hard skills in the first ~50 words, but only where my facts support them.',
    '<<<JOB POSTING',
    s.jd.trim() || '[PASTE THE JOB POSTING HERE]',
    'JOB POSTING>>>',
  ]);

  add('facts', ['# MY FACTS (the only source you may use)', '<<<FACTS', s.facts.trim() || FACTS_PLACEHOLDER, 'FACTS>>>']);

  add('output', [
    '# OUTPUT (in this order, once you are ready to write)',
    '1. THE RESUME, ready to paste into a document.',
    '2. FIT CHECK (only if a posting was given): each must-have from the posting, marked strong, weak or missing, with the line of the resume that proves it.',
    '3. VERIFICATION TABLE: every number, tool and claim in the resume, with the exact phrase from MY FACTS or my answers that supports it. Mark anything you could not trace as UNSUPPORTED.',
    '4. DECISIONS: what you left out or compressed on purpose, and why, so I can push back.',
    '5. QUALITY BAR REPORT: any bullet that still fails the bar, and what fact would fix it.',
    '6. OPEN QUESTIONS: everything marked [FILL], plus anything that would make a bullet stronger.',
    '',
    s.mode === 'interview' ? 'Start now with step 1 of HOW WE WILL WORK.' : 'Start now.',
  ]);

  return out;
}

export const buildPrompt = (s: State) => buildSections(s).map(x => x.text).join('\n\n');

export const PART1_END = [
  '---',
  'END OF PART 1 OF 2. The brief continues in my next message.',
  'Do not start the task and do not ask me anything yet. Reply with exactly one line: "Got part 1 of 2. Paste part 2." Then wait for part 2.',
].join('\n');

export const PART2_START = [
  'PART 2 OF 2. This continues the brief from my previous message.',
  'Read part 1 and part 2 together as one brief, then follow it.',
  '---',
].join('\n');

/**
 * Split the prompt into two messages at the section boundary closest to the middle.
 * The job posting, my facts and the output instructions always land in part 2, so the
 * AI has the whole brief before it is told to start.
 */
export function splitPrompt(s: State): [string, string] {
  const secs = buildSections(s);
  const lens = secs.map(x => x.text.length + 2);
  const total = lens.reduce((a, b) => a + b, 0);
  const lastCut = secs.findIndex(x => x.key === 'posting'); // part 2 must start at or before this
  let best = 1, bestDiff = Infinity, run = 0;
  for (let k = 1; k <= lastCut; k++) {
    run += lens[k - 1];
    const diff = Math.abs(run - total / 2);
    if (diff < bestDiff) { bestDiff = diff; best = k; }
  }
  const join = (xs: typeof secs) => xs.map(x => x.text).join('\n\n');
  return [`${join(secs.slice(0, best))}\n\n${PART1_END}`, `${PART2_START}\n\n${join(secs.slice(best))}`];
}

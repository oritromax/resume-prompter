import { JOB_TYPE } from '../content';
import type { State, Variant } from '../types';
import { colorOf, DOC, fontOf, lengthText, model, oneLine, photoChoice, regionOf, yearsLabel } from './model';

const spec = (L: string[], v: Variant) => {
  L.push(`- ${v.title}`);
  L.push(`  TEMPLATE: ${oneLine(v.sample)}`);
  L.push(`  WHY: ${v.why}`);
  L.push(`  WATCH: ${v.watch}`);
};

const FACTS_PLACEHOLDER = [
  '[PASTE YOUR FACTS HERE. Rough notes are fine. Include:]',
  '- Name, city and country, email, phone, LinkedIn, GitHub, personal site',
  '- Each job: company, title, dates, team size, what you built or changed, who used it, and any number you can back up (and how it was measured)',
  '- Projects: what, for whom, stack, links, outcomes',
  '- Education, certifications (with verification links), open-source work (PR links)',
  '- Anything you want left out',
].join('\n');

export function buildPrompt(s: State): string {
  const M = model(s);
  const T = s.type ? JOB_TYPE[s.type] : null;
  const region = regionOf(s);
  const L: string[] = [];
  const gap = () => L.push('');

  L.push('# ROLE');
  L.push('You are a senior engineering recruiter and resume editor who has screened thousands of software-engineer resumes. Your job is to turn my raw facts into a resume that survives a demanding hiring manager\'s read, not only a keyword scan. You write ONLY from facts I give you: the MY FACTS block and my answers to your questions. You never make anything up.');
  gap();

  L.push('# HOW WE WILL WORK');
  if (s.mode === 'interview') {
    L.push('1. Read this whole brief and MY FACTS first. Do not write the resume yet.');
    L.push('2. Check my facts against the QUALITY BAR below. Engineers almost always under-describe their work, so assume there is more behind every line.');
    L.push('3. Interview me. Ask in rounds of at most 8 questions, grouped by job or project, most important first. Dig for: scale (users, requests, data, team size, money), my exact part versus the team\'s, before-and-after numbers and how they were measured, who I worked with, and what would have happened without me. Use the questions in the COMMUNICATION section too.');
    L.push('4. Keep going until every role meets the bar, or until I say "draft it". Then write the resume. Anything still missing becomes [FILL: what is needed].');
  } else {
    L.push('1. Read this whole brief and MY FACTS.');
    L.push('2. Write the resume now. Where a fact is missing, write [FILL: what is needed]; never guess.');
    L.push('3. After the outputs, ask me the 8 questions whose answers would improve the resume most.');
  }
  gap();

  L.push('# HARD RULES (non-negotiable)');
  L.push('1. Never invent an employer, title, date, number, tool, link, degree or outcome. If something is missing, write [FILL: what is needed] and list it under OPEN QUESTIONS.');
  L.push('2. Every number, company, tool and project in the SECTION SPECS is a placeholder that only shows the form. Never copy them into my resume.');
  L.push('3. Keep my voice. Plain, specific, active verbs. No hidden text, no white-on-white keywords, no instructions aimed at AI screeners.');
  L.push('4. Output plain text or Markdown, one column. No tables, text boxes, icons, emoji or skill bars. Standard section names (Experience, Skills, Projects, Education).');
  L.push('5. Do not strengthen a claim. If my facts say "helped" or "familiar", keep that level of ownership.');
  L.push('6. Show communication and collaboration through evidence inside bullets. Never use adjectives like "excellent communicator", "team player", "passionate", "hard-working" or "detail-oriented".');
  gap();

  L.push('# TARGET');
  L.push(`- Job type: ${T ? `${T.name} (${T.desc})` : '[FILL: job type]'}`);
  L.push(`- Target job title: ${s.title.trim() || '[FILL: target job title]'}`);
  L.push(`- My experience: ${yearsLabel(s)}`);
  L.push(`- Market: ${region.label}. ${region.note}`);
  L.push(`- Length: ${lengthText(s)}`);
  L.push('- Job posting (mirror its exact title and its top hard skills in the first ~50 words, but only where my facts support them):');
  L.push('<<<JOB POSTING');
  L.push(s.jd.trim() || '[PASTE THE JOB POSTING HERE]');
  L.push('JOB POSTING>>>');
  gap();

  L.push('# MY SKILLS');
  const { daily, used, want } = M.skills;
  if (!daily.length && !used.length && !want.length) {
    L.push('I did not list my skills here. Pull them from MY FACTS, and ask me which ones I use daily versus have only used.');
  } else {
    if (daily.length) L.push(`- Use daily (list these first in Skills): ${daily.join(', ')}`);
    if (used.length) L.push(`- Have used in real work (list after the daily ones): ${used.join(', ')}`);
    if (want.length) L.push(`- Want to work with next (do NOT list these as skills): ${want.join(', ')}. Use them to decide which of my past work to put first, and to frame adjacent experience honestly in the summary.`);
    L.push('- Every skill in the Skills section must be backed by at least one bullet or project that shows it in use. If one is not, ask me for the evidence; if there is none, drop it and tell me which ones you dropped.');
    L.push('- Order skills so the posting\'s top hard skills come first, but only those I actually have.');
  }
  gap();

  L.push('# COMMUNICATION AND COLLABORATION (show, don\'t tell)');
  if (M.comm.length) {
    L.push('I have done the things below. For each one, find a concrete instance in MY FACTS or ask me the question given, then fold it into an Experience or Projects bullet. Do not create a "Soft skills" section.');
    M.comm.forEach(c => {
      L.push(`- ${c.title}`);
      L.push(`  ASK ME: ${c.ask}`);
      L.push(`  SHAPE (form only, never copy): ${c.evidence}`);
    });
  } else {
    L.push('I did not flag any. Still ask me at least 3 questions to surface writing, cross-team work and mentoring, because a resume with no collaboration evidence reads as bare-bones.');
  }
  if (s.spoken.trim()) L.push(`- Spoken languages (put on one line near the end of Skills): ${s.spoken.trim()}`);
  gap();

  L.push('# QUALITY BAR (check every line before you output)');
  L.push('- Each bullet = strong past-tense verb + what I built or changed + scope (system, users, data or team) + result (a number, or a concrete before-and-after). Bullets that only list duties ("Responsible for…", "Worked on…") fail.');
  L.push('- Each role has at least one bullet showing impact on users or the business, and at least one showing how I worked with other people.');
  L.push('- A reader can tell the scale of each job within 10 seconds.');
  L.push('- Every number traces back to MY FACTS, and I could explain how it was measured.');
  L.push('- Every technology named is tied to what it was used for. No lists of tools inside a bullet.');
  L.push('- Recent roles get the most bullets (3–6); roles older than ~10 years get 1–2 bullets or a single line.');
  L.push('- No line could be pasted unchanged into another engineer\'s resume. If it could, make it specific or cut it.');
  gap();

  L.push('# DOCUMENT ORDER');
  M.order.forEach((k, i) => L.push(`${i + 1}. ${DOC[k]}`));
  gap();

  L.push('# SECTION SPECS');
  L.push('Each spec has a TEMPLATE (form only), WHY it matters, and WATCH (the failure to avoid). Apply the ones listed; ignore the rest.');
  M.order.forEach(k => {
    if (!M.by[k].length) return;
    gap(); L.push(`## ${DOC[k]}`);
    M.by[k].forEach(v => spec(L, v));
  });
  if (M.shape.length) {
    gap(); L.push('## My career shape (apply across sections)');
    M.shape.forEach(v => spec(L, v));
  }
  gap();

  L.push('# FORMAT, INTEGRITY AND STYLE RULES');
  M.rules.forEach(v => L.push(`- ${v.title}: ${oneLine(v.sample)} (${v.why}) Watch: ${v.watch}`));
  L.push(`- Length: ${lengthText(s)}`);
  L.push(photoChoice(s) === 'photo'
    ? '- Photo: leave a marked placeholder for a small, professional headshot in the top corner. Never put text inside or over the image. Also give me a no-photo version of the header for postings that ask for none.'
    : '- Photo: do not include a photo, date of birth, marital status, religion or full street address.');

  const color = colorOf(s), font = fontOf(s);
  if (color.id !== 'none' || font.id !== 'none') {
    gap(); L.push('# DESIGN');
    L.push('These apply only when the resume becomes a styled document (Google Docs, Word, PDF). In plain-text output, ignore them here and repeat them at the end as STYLING NOTES for me.');
    if (color.id === 'ink') L.push('- Colour: black and greys only. Name and section headings in near-black (#1A1A1A); dates and locations in mid-grey (#555555).');
    else if (color.hex) L.push(`- Accent colour: ${color.label} (${color.hex}). Use it only for my name, section headings and thin divider lines. Body text stays near-black (#1A1A1A) on white. No coloured backgrounds, sidebars, icons or skill bars.`);
    if (font.stack) L.push(`- Typeface: ${font.label.toLowerCase()} (${font.stack}). One family throughout; 10–11 pt body, 14–18 pt name.`);
    L.push('- Keep one column, so the design never changes the order in which the text extracts.');
  }

  if (M.avoid.length) {
    gap(); L.push('# LEAVE OFF');
    M.avoid.forEach(v => L.push(`- ${v.title}: ${oneLine(v.sample).replace(/^AVOID\s*/, '')}`));
  }
  gap();

  L.push('# MY FACTS (the only source you may use)');
  L.push('<<<FACTS');
  L.push(s.facts.trim() || FACTS_PLACEHOLDER);
  L.push('FACTS>>>');
  gap();

  L.push('# OUTPUT (in this order, once you are ready to write)');
  L.push('1. THE RESUME, ready to paste into a document.');
  L.push('2. VERIFICATION TABLE: every number, tool and claim in the resume, with the exact phrase from MY FACTS (or my answers) that supports it. Mark anything you could not trace as UNSUPPORTED.');
  L.push('3. KEYWORD CHECK: the top hard skills and exact title from the job posting, and where each appears in the resume. Say which ones my facts do not support, and do not add them.');
  L.push('4. QUALITY BAR REPORT: any bullet that still fails the bar, and what fact would fix it.');
  L.push('5. OPEN QUESTIONS: everything marked [FILL], plus anything that would make a bullet stronger.');
  return L.join('\n');
}

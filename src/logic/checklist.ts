import type { State } from '../types';
import { DOC, jobName, lengthText, model, oneLine, photoChoice, yearsLabel } from './model';

export const BEFORE_YOU_SEND = [
  'Open the PDF, select all, paste into a plain-text file: the text must come out in order.',
  'Check every number and claim against evidence you can show. The AI\'s verification table is a start, not proof.',
  'Run a spell check, then read it aloud once. Spelling errors are the best-measured negative signal.',
  'Make sure the city in your header matches LinkedIn and the application portal.',
  'Click every link. Pinned repos and live URLs must work and match the claims.',
  'Answer the portal\'s knockout questions (work authorisation, location) honestly: that is where real auto-rejection happens.',
];

export function buildChecklistMD(s: State): string {
  const M = model(s), o: string[] = [];
  o.push(`# Resume checklist: ${jobName(s)}`);
  o.push(`Target: ${s.title.trim() || '(title not set)'} · ${yearsLabel(s)} · ${s.length} page${s.length === '1' ? '' : 's'}`);
  o.push('', '## Sections, in order');
  M.order.forEach((k, i) => {
    o.push(`${i + 1}. **${DOC[k]}**`);
    M.by[k].forEach(v => o.push(`   - [ ] ${v.title} — ${v.why}`));
  });
  const sk = M.skills;
  if (sk.daily.length || sk.used.length) {
    o.push('', '## Skills to prove');
    [...sk.daily, ...sk.used].forEach(n => o.push(`- [ ] ${n}: at least one bullet or project shows it in use`));
  }
  if (M.comm.length) { o.push('', '## Collaboration evidence to include'); M.comm.forEach(c => o.push(`- [ ] ${c.title} — ${c.ask}`)); }
  if (M.shape.length) { o.push('', '## Career shape'); M.shape.forEach(v => o.push(`- [ ] ${v.title} — ${v.why}`)); }
  o.push('', '## Rules to follow');
  M.rules.forEach(v => o.push(`- [ ] ${v.title} — ${oneLine(v.sample)}`));
  o.push(`- [ ] Length — ${lengthText(s)}`);
  o.push(`- [ ] Photo — ${photoChoice(s) === 'photo' ? 'small professional headshot' : 'none'}`);
  o.push('', '## Leave off');
  M.avoid.forEach(v => o.push(`- ${v.title}: ${oneLine(v.sample).replace(/^AVOID\s*/, '')}`));
  if (M.prep.length) { o.push('', '## Before the interview'); M.prep.forEach(v => o.push(`- [ ] ${v.title} — ${v.why}`)); }
  o.push('', '## Before you send');
  BEFORE_YOU_SEND.forEach(b => o.push(`- [ ] ${b}`));
  return o.join('\n');
}

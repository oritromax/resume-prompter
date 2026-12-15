import { COMM, JOB_TYPE, LOOK, RULES, SECTIONS, STACK, VARIANT, YEARS } from '../content';
import type { DocPart, Level, State, Variant } from '../types';
import { photoChoice, regionOf, selected } from './selection';

export const DOC: Record<DocPart, string> = {
  header: 'Header & headline', summary: 'Summary', skills: 'Skills', experience: 'Experience',
  projects: 'Projects', oss: 'Open source & public work', education: 'Education', certs: 'Certifications & awards',
};
const DOC_OF: Record<number, DocPart> = {
  1: 'header', 2: 'header', 3: 'summary', 4: 'skills', 5: 'experience', 6: 'experience', 7: 'experience',
  8: 'projects', 9: 'oss', 10: 'education', 11: 'certs',
};
const ALWAYS: DocPart[] = ['header', 'summary', 'skills', 'experience', 'education'];

export interface Model {
  by: Record<DocPart, Variant[]>;
  shape: Variant[];
  rules: Variant[];
  prep: Variant[];
  avoid: Variant[];
  order: DocPart[];
  skills: Record<Level, string[]>;
  comm: typeof COMM;
}

export function skillsByLevel(s: State): Record<Level, string[]> {
  const out: Record<Level, string[]> = { daily: [], used: [], want: [] };
  const known = new Set<string>();
  STACK.groups.forEach(g => {
    [...g.items.map(i => i.name), ...(s.custom[g.id] || [])].forEach(name => {
      if (known.has(name)) return;
      known.add(name);
      const lv = s.stack[name];
      if (lv) out[lv].push(name);
    });
  });
  return out;
}

export function model(s: State): Model {
  const sel = [...selected(s)].sort((a, b) => a - b).map(n => VARIANT[n]);
  const by = Object.fromEntries(Object.keys(DOC).map(k => [k, [] as Variant[]])) as Record<DocPart, Variant[]>;
  const shape: Variant[] = [], rules: Variant[] = [], prep: Variant[] = [];
  sel.forEach(v => {
    if (v.kind === 'prep') prep.push(v);
    else if (v.section === 12) shape.push(v);
    else if (v.section === 13 || v.section === 14) rules.push(v);
    else by[DOC_OF[v.section]].push(v);
  });
  const t = s.type || '';
  const avoid = SECTIONS.flatMap(x => x.variants)
    .filter(v => v.kind === 'avoid' && (v.fits.includes('ALL') || v.fits.includes(t)));

  let order = (RULES.sectionOrder[t] || RULES.sectionOrder.base).slice();
  (Object.keys(DOC) as DocPart[]).forEach(k => { if (!order.includes(k) && by[k].length) order.push(k); });
  const has = (e: string) => sel.some(v => v.effects?.includes(e as never));
  if (has('projectsBeforeExperience')) {
    order = order.filter(k => k !== 'projects');
    order.splice(Math.max(order.indexOf('experience'), 0), 0, 'projects');
  }
  if (has('educationEarly')) {
    order = order.filter(k => k !== 'education');
    order.splice(Math.min(2, order.length), 0, 'education');
  }
  order = order.filter(k => by[k].length || ALWAYS.includes(k));

  return { by, shape, rules, prep, avoid, order, skills: skillsByLevel(s), comm: COMM.filter(c => s.comm[c.id]) };
}

export const yearsLabel = (s: State) => (YEARS.find(y => y[0] === s.years) || ['', ''])[1];
export const oneLine = (x: string) => x.replace(/\s*\n\s*/g, ' / ');
export const jobName = (s: State) => (s.type ? JOB_TYPE[s.type].name : '');
export const lengthText = (s: State) => LOOK.length[s.length];
export const colorOf = (s: State) => LOOK.colors.find(c => c.id === s.color) || LOOK.colors[0];
export const fontOf = (s: State) => LOOK.type.find(c => c.id === s.font) || LOOK.type[0];
export { photoChoice, regionOf };

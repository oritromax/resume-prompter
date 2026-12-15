import type { CommItem, Credit, Example, JobType, LookContent, Playbook, Rules, Section, StackContent, Variant } from './types';
import jobTypes from './content/job-types.json';
import rulesJson from './content/rules.json';
import sourcesJson from './content/sources.json';
import stackJson from './content/stack.json';
import commJson from './content/communication.json';
import lookJson from './content/look.json';
import playbookJson from './content/playbook.json';
import examplesJson from './content/examples.json';

const files = import.meta.glob<{ default: Omit<Section, 'variants'> & { variants: Omit<Variant, 'section'>[] } }>(
  './content/sections/*.json', { eager: true });

export const SECTIONS: Section[] = Object.values(files)
  .map(m => m.default)
  .map(s => ({ ...s, variants: s.variants.map(v => ({ ...v, section: s.id }) as Variant) }))
  .sort((a, b) => a.id - b.id);

export const SECTION: Record<number, Section> = Object.fromEntries(SECTIONS.map(s => [s.id, s]));
export const VARIANT: Record<number, Variant> = Object.fromEntries(SECTIONS.flatMap(s => s.variants).map(v => [v.id, v]));
export const JOB_TYPES = jobTypes as JobType[];
export const JOB_TYPE: Record<string, JobType> = Object.fromEntries(JOB_TYPES.map(t => [t.id, t]));
export const RULES = rulesJson as unknown as Rules;
export const GRADES = sourcesJson.grades as Record<string, string>;
export const SOURCES = sourcesJson.sources as Record<string, string>;
export const STACK = stackJson as unknown as StackContent;
export const COMM = commJson.items as CommItem[];
export const LOOK = lookJson as unknown as LookContent;
export const PLAYBOOK = playbookJson as unknown as Playbook;
export const EXAMPLES = examplesJson.items as Example[];
export const CREDITS = sourcesJson.credits as Credit[];

export const YEARS: [string, string][] = [
  ['0-2', 'Under 2 years'], ['2-5', '2–5 years'], ['5-8', '5–8 years'], ['8-12', '8–12 years'], ['12+', '12+ years'],
];

export const SITUATIONS: [string, string][] = [
  ['switch', 'Changing careers or self-taught'],
  ['gap', 'I have a career gap'],
  ['layoff', 'A role ended in a layoff'],
  ['short', 'A very short stint'],
  ['contract', 'Contract or consulting work'],
  ['rtw', 'Returning after a break'],
  ['ic2em', 'Moving from IC to manager'],
  ['em2ic', 'Moving from manager back to IC'],
];

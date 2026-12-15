import { describe, expect, it } from 'vitest';
import { RULES, SECTIONS, VARIANT } from '../src/content';
import { buildChecklistMD } from '../src/logic/checklist';
import { model } from '../src/logic/model';
import { buildPrompt, buildSections, levelFor, PART1_END, splitPrompt } from '../src/logic/prompt';
import { peers, selected, toggle } from '../src/logic/selection';
import { initialState } from '../src/state';
import type { State } from '../src/types';

const make = (over: Partial<State> = {}): State => ({ ...initialState(), type: 'SWE', ...over });

describe('content', () => {
  it('loads all 14 sections with unique variant ids', () => {
    expect(SECTIONS.map(s => s.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
    const ids = SECTIONS.flatMap(s => s.variants.map(v => v.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('rules only point at variants that exist', () => {
    const all = [
      ...RULES.mutuallyExclusive.flat(),
      ...Object.values(RULES.aiPolicyVariant),
      ...Object.values(RULES.situationVariants).flat(),
    ];
    all.forEach(n => expect(VARIANT[n], `variant ${n}`).toBeDefined());
  });
});

describe('selection', () => {
  it('never selects two mutually exclusive cards', () => {
    for (const type of ['AI', 'ML', 'SWE', 'STF', 'EM', 'NG', 'CS', 'SUP', 'FDE', 'ENT']) {
      const sel = selected(make({ type, sit: { switch: true, ic2em: true } }));
      sel.forEach(n => peers(n).forEach(m => expect(sel.has(m), `${type}: ${n} vs ${m}`).toBe(false)));
    }
  });
  it('keeps manual picks when the job type changes', () => {
    const s = make();
    const id = 115; // Publications / patents: not a default for SWE
    expect(selected(s).has(id)).toBe(false);
    toggle(s, id);
    expect(selected(s).has(id)).toBe(true);
    s.type = 'ENT';
    expect(selected(s).has(id)).toBe(true);
  });
  it('turning a single-choice card on turns its siblings off', () => {
    const s = make();
    const before = [...selected(s)].filter(n => VARIANT[n].section === 1);
    expect(before.length).toBe(1);
    toggle(s, 2);
    expect([...selected(s)].filter(n => VARIANT[n].section === 1)).toEqual([2]);
  });
  it('the AI-policy card follows the answer', () => {
    expect(selected(make({ policy: 'forbid' })).has(RULES.aiPolicyVariant.forbid)).toBe(true);
    expect(selected(make({ policy: 'ok' })).has(RULES.aiPolicyVariant.none)).toBe(false);
  });
});

describe('prompt', () => {
  it('always carries the integrity rules and the quality bar', () => {
    const p = buildPrompt(make());
    expect(p).toContain('# HARD RULES');
    expect(p).toContain('Never invent an employer');
    expect(p).toContain('# QUALITY BAR');
    expect(p).toContain('# MY FACTS');
  });
  it('interview mode asks before writing; direct mode writes now', () => {
    expect(buildPrompt(make({ mode: 'interview' }))).toContain('Interview me first');
    expect(buildPrompt(make({ mode: 'interview' }))).toContain("can't honestly claim");
    expect(buildPrompt(make({ mode: 'direct' }))).toContain('Write the resume now.');
  });
  it('says nothing about design when no look is chosen', () => {
    const p = buildPrompt(make());
    expect(p).not.toContain('# DESIGN');
    expect(p).not.toMatch(/Accent colour/);
  });
  it('adds a design block when a colour is picked', () => {
    const p = buildPrompt(make({ color: 'navy', font: 'serif' }));
    expect(p).toContain('# DESIGN');
    expect(p).toContain('#1F3A5F');
    expect(p).toContain('Georgia');
  });
  it('follows the regional photo norm unless overridden', () => {
    expect(buildPrompt(make({ region: 'na' }))).toContain('do not include a photo');
    expect(buildPrompt(make({ region: 'gulf' }))).toContain('placeholder for a small, professional headshot');
    expect(buildPrompt(make({ region: 'gulf', photo: 'none' }))).toContain('do not include a photo');
  });
  it('separates skills by level and never lists "want" as a skill', () => {
    const p = buildPrompt(make({ stack: { Go: 'daily', Python: 'used', Rust: 'want' } }));
    expect(p).toContain('Use daily (list these first in Skills): Go');
    expect(p).toContain('Have used in real work (list after the daily ones): Python');
    expect(p).toMatch(/Want to work with next \(do NOT list these as skills\): Rust/);
  });
  it('turns communication picks into questions, not adjectives', () => {
    const p = buildPrompt(make({ comm: { mentoring: true } }));
    expect(p).toContain('Mentoring and growing other engineers');
    expect(p).toContain('Ask me: How many people');
    expect(p).toContain('Never use adjectives like "excellent communicator"');
  });
  it('puts projects before experience for career switchers who pick it', () => {
    const s = make({ type: 'CS' });
    const m = model(s);
    if (selected(s).has(51)) expect(m.order.indexOf('projects')).toBeLessThan(m.order.indexOf('experience'));
  });
  it('bakes in the posting and facts when given', () => {
    const p = buildPrompt(make({ jd: 'We need Go', facts: 'Acme, 2022' }));
    expect(p).toContain('We need Go');
    expect(p).toContain('Acme, 2022');
    expect(p).not.toContain('[PASTE THE JOB POSTING HERE]');
  });
  it('builds a checklist', () => {
    const md = buildChecklistMD(make({ stack: { Go: 'daily' } }));
    expect(md).toContain('# Resume checklist: Backend / full-stack / platform');
    expect(md).toContain('Go: at least one bullet or project shows it in use');
  });
});

describe('playbooks', () => {
  it('writes at the level that matches role and experience', () => {
    expect(levelFor(make({ type: 'NG' }))).toBe('entry');
    expect(levelFor(make({ type: 'SWE', years: '2-5' }))).toBe('mid');
    expect(levelFor(make({ type: 'SWE', years: '8-12' }))).toBe('senior');
    expect(levelFor(make({ type: 'EM', years: '12+' }))).toBe('director');
    expect(buildPrompt(make({ type: 'STF' }))).toContain('Write at this level: Staff / principal');
  });
  it('carries the numbers and voice playbooks', () => {
    const p = buildPrompt(make());
    expect(p).toContain('# FINDING THE NUMBERS');
    expect(p).toContain('spearheaded → led');
    expect(p).toContain('company context');
  });
  it('uses the market spelling', () => {
    expect(buildPrompt(make({ region: 'na' }))).toContain('American English');
    expect(buildPrompt(make({ region: 'bd' }))).toContain('British English');
  });
  it('adds a bullet-length rule only when one is chosen', () => {
    expect(buildPrompt(make())).not.toContain('Bullet style:');
    expect(buildPrompt(make({ bullets: 'compact' }))).toContain('Bullet style: Keep each bullet to one line');
  });
  it('asks for fit check and decisions in the output', () => {
    const p = buildPrompt(make());
    expect(p).toContain('FIT CHECK');
    expect(p).toContain('DECISIONS');
  });
});

describe('split prompt', () => {
  const s = make({ jd: 'POSTING-MARKER', facts: 'FACTS-MARKER', comm: { mentoring: true } });
  const [a, b] = splitPrompt(s);
  it('part 1 ends by telling the AI to wait', () => {
    expect(a.endsWith(PART1_END)).toBe(true);
    expect(a).toContain('Got part 1 of 2. Paste part 2.');
  });
  it('part 2 holds the posting, the facts and the start instruction', () => {
    expect(b.startsWith('PART 2 OF 2.')).toBe(true);
    expect(b).toContain('POSTING-MARKER');
    expect(b).toContain('FACTS-MARKER');
    expect(b).toContain('Start now');
    expect(a).not.toContain('FACTS-MARKER');
  });
  it('loses nothing and roughly balances the halves', () => {
    buildSections(s).forEach(sec => expect(a.includes(sec.text) || b.includes(sec.text), sec.key).toBe(true));
    const ratio = a.length / (a.length + b.length);
    expect(ratio).toBeGreaterThan(0.3);
    expect(ratio).toBeLessThan(0.7);
  });
});

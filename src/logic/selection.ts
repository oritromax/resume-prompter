import { LOOK, RULES, SECTION, SECTIONS, VARIANT } from '../content';
import type { State, Variant } from '../types';

const isSingle = (sec: number) => RULES.singleChoiceSections.includes(sec);

/** Cards that cannot be on at the same time as `id`. */
export function peers(id: number): number[] {
  const v = VARIANT[id];
  const out = new Set<number>();
  if (isSingle(v.section)) SECTION[v.section].variants.forEach(x => out.add(x.id));
  RULES.mutuallyExclusive.forEach(g => { if (g.includes(id)) g.forEach(m => out.add(m)); });
  out.delete(id);
  return [...out];
}

export const pickable = (v: Variant) => (v.kind === 'spec' || v.kind === 'prep') && !v.managedBy;

/** The cards suggested for this job type, AI policy and situation, before any manual changes. */
export function defaults(s: State): Set<number> {
  const t = s.type;
  const sel = new Set<number>();
  if (!t) return sel;
  const conflicts = (n: number) => peers(n).some(m => sel.has(m));
  const add = (n: number) => { if (!sel.has(n) && !conflicts(n) && pickable(VARIANT[n])) sel.add(n); };

  SECTIONS.forEach(sec => {
    if (sec.id === 12) return; // career shape only comes from situations
    const specs = sec.variants.filter(v => v.kind === 'spec' && pickable(v) && v.preselect !== false);
    const exact = specs.filter(v => v.fits.includes(t)).sort((a, b) => a.fits.length - b.fits.length);
    const universal = specs.filter(v => v.fits.includes('ALL'));
    if (isSingle(sec.id)) { const p = exact[0] || universal[0]; if (p) sel.add(p.id); return; }
    if (sec.id === 13) add(RULES.aiPolicyVariant[s.policy]);
    exact.slice(0, sec.id === 6 ? 4 : 3).forEach(v => add(v.id));
    if (sec.id === 6) universal.slice(0, 1).forEach(v => add(v.id));
    if (RULES.includeAllUniversalSections.includes(sec.id)) universal.forEach(v => add(v.id));
  });
  Object.keys(s.sit).filter(k => s.sit[k]).forEach(k => (RULES.situationVariants[k] || []).forEach(add));
  SECTIONS.forEach(sec => sec.variants
    .filter(v => v.kind === 'prep' && (v.fits.includes(t) || v.fits.includes('ALL')))
    .forEach(v => sel.add(v.id)));
  return sel;
}

/** Defaults, minus what the user switched off, plus what they switched on. */
export function selected(s: State): Set<number> {
  const sel = defaults(s);
  s.userOff.forEach(n => sel.delete(n));
  s.userOn.forEach(n => { peers(n).forEach(m => sel.delete(m)); sel.add(n); });
  // The AI-policy card always follows the policy answer.
  Object.values(RULES.aiPolicyVariant).forEach(n => sel.delete(n));
  sel.add(RULES.aiPolicyVariant[s.policy]);
  return sel;
}

export function toggle(s: State, id: number) {
  const on = new Set(s.userOn), off = new Set(s.userOff);
  if (selected(s).has(id)) {
    on.delete(id); off.add(id);
  } else {
    off.delete(id); on.add(id);
    peers(id).forEach(m => { on.delete(m); off.add(m); });
  }
  s.userOn = [...on]; s.userOff = [...off];
}

export const visible = (s: State, v: Variant) =>
  s.showAll || v.fits.includes('ALL') || (!!s.type && v.fits.includes(s.type));

export const regionOf = (s: State) => LOOK.regions.find(r => r.id === s.region) || LOOK.regions[0];
export const recommendedPhoto = (s: State): 'none' | 'photo' => regionOf(s).photo === 'common' ? 'photo' : 'none';
export const photoChoice = (s: State): 'none' | 'photo' => s.photo ?? recommendedPhoto(s);
export const lengthFor = (years: string): '1' | '2' => (years === '8-12' || years === '12+' ? '2' : '1');

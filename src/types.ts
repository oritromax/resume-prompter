export type Grade = 'A' | 'B' | 'C' | 'J';
export type VariantKind = 'spec' | 'avoid' | 'prep' | 'info' | 'length';
export type Effect = 'projectsBeforeExperience' | 'educationEarly';
export type DocPart = 'header' | 'summary' | 'skills' | 'experience' | 'projects' | 'oss' | 'education' | 'certs';

export interface Variant {
  id: number;
  kind: VariantKind;
  title: string;
  fits: string[];
  grade: Grade;
  sources: string[];
  sample: string;
  why: string;
  watch: string;
  /** false = never picked by default, even when it fits the job type. */
  preselect?: boolean;
  effects?: Effect[];
  /** Decided by another screen (photo, length) instead of a card. */
  managedBy?: 'photo' | 'length';
  /** Filled in by the loader. */
  section: number;
}

export interface Section {
  id: number;
  title: string;
  blurb: string;
  variants: Variant[];
}

export interface JobType { id: string; name: string; desc: string }

export interface Rules {
  singleChoiceSections: number[];
  includeAllUniversalSections: number[];
  mutuallyExclusive: number[][];
  aiPolicyVariant: Record<AiPolicy, number>;
  situationVariants: Record<string, number[]>;
  sectionOrder: Record<string, DocPart[]>;
}

export type Level = 'daily' | 'used' | 'want';
export interface StackItem { name: string; for?: string[] }
export interface StackGroup { id: string; step: 'stack' | 'tools'; title: string; items: StackItem[] }
export interface StackContent {
  levels: { id: Level; label: string; short: string; hint: string }[];
  groups: StackGroup[];
}

export interface CommItem { id: string; title: string; for: string[]; evidence: string; ask: string }

export type PhotoNorm = 'common' | 'optional' | 'avoid';
export interface Region { id: string; label: string; photo: PhotoNorm; note: string; spelling: string; dates: string }
export interface ColorOption { id: string; label: string; hex?: string; desc: string }
export interface TypeOption { id: string; label: string; desc?: string; stack?: string }
export interface LookContent {
  regions: Region[];
  photo: { id: 'none' | 'photo'; label: string; desc: string }[];
  colors: ColorOption[];
  type: TypeOption[];
  bullets: { id: string; label: string; desc?: string; rule?: string }[];
  length: Record<'1' | '2', string>;
}

export type LevelKey = 'entry' | 'mid' | 'senior' | 'staff' | 'manager' | 'director';
export interface LevelGuide { label: string; scope: string; show: string; summary?: string }
export interface Playbook {
  interview: string[];
  questions: { title: string; items: string[] }[];
  numbers: string[];
  voice: { rules: string[]; swaps: [string, string][] };
  levels: Record<LevelKey, LevelGuide>;
}
export interface Example { for: string[]; weak: string; strong: string; why: string }
export interface Credit { name: string; url: string; license: string; used: string }

export type AiPolicy = 'none' | 'ok' | 'forbid';
export type Mode = 'interview' | 'direct';

export interface State {
  step: number;
  max: number;
  type: string | null;
  title: string;
  years: string;
  length: '1' | '2';
  region: string;
  policy: AiPolicy;
  sit: Record<string, boolean>;
  stack: Record<string, Level>;
  custom: Record<string, string[]>;
  paint: Level;
  comm: Record<string, boolean>;
  spoken: string;
  /** Cards the user switched on or off by hand; layered over the computed defaults. */
  userOn: number[];
  userOff: number[];
  showAll: boolean;
  /** null = follow the recommendation for the chosen region. */
  photo: 'none' | 'photo' | null;
  color: string;
  font: string;
  bullets: string;
  /** Send the prompt as two messages, and which part the copy button sends next. */
  split: boolean;
  copied: [boolean, boolean];
  mode: Mode;
  jd: string;
  facts: string;
  tab: 'prompt' | 'checklist';
}

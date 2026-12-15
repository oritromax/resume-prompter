import type { IconName } from './icons';

export interface Step { id: string; label: string; phase: string; icon: IconName; secs?: number[] }

export const PHASES = ['You', 'Your skills', 'Resume blueprint', 'Finish'];

export const STEPS: Step[] = [
  { id: 'role', label: 'Target role', phase: 'You', icon: 'briefcase' },
  { id: 'you', label: 'About you', phase: 'You', icon: 'globe' },
  { id: 'stack', label: 'Languages & platforms', phase: 'Your skills', icon: 'terminal' },
  { id: 'tools', label: 'Frameworks & tools', phase: 'Your skills', icon: 'wrench' },
  { id: 'comm', label: 'Communication', phase: 'Your skills', icon: 'chat' },
  { id: 'top', label: 'Headline & summary', phase: 'Resume blueprint', icon: 'file', secs: [1, 2, 3, 4] },
  { id: 'exp', label: 'Experience', phase: 'Resume blueprint', icon: 'list', secs: [5, 6, 7] },
  { id: 'proj', label: 'Projects & credentials', phase: 'Resume blueprint', icon: 'star', secs: [8, 9, 10, 11] },
  { id: 'rules', label: 'Career & rules', phase: 'Resume blueprint', icon: 'shield', secs: [12, 13, 14] },
  { id: 'look', label: 'Look & feel', phase: 'Finish', icon: 'palette' },
  { id: 'out', label: 'Your prompt', phase: 'Finish', icon: 'wand' },
];

export const STEP_INTRO: Record<string, { q: string; sub: string }> = {
  role: { q: 'What kind of job are you going for?', sub: 'Pick the closest one. Every suggestion after this is tuned to it, and you can come back and change it.' },
  you: { q: 'A few details about you and the job', sub: 'These set the length, the market norms and the defaults on the next screens.' },
  stack: { q: 'Which languages and platforms do you know?', sub: 'Choose a level, then tap what fits. Be honest: the prompt makes the AI ask for proof of every skill you list.' },
  tools: { q: 'Frameworks, tools and practices', sub: 'Same idea. Anything missing? Add your own at the bottom of each group.' },
  comm: { q: 'How do you work with people?', sub: 'This is where most engineering resumes fall flat. Tick what you have actually done, and the AI will dig for a real example of each.' },
  top: { q: 'Headline, header, summary and skills', sub: 'The top third of the page decides whether anyone reads the rest. Cards marked suggested are already picked for your role.' },
  exp: { q: 'How your experience is written', sub: 'Bullet shapes for the work you do. Pick the patterns that match your real work; the AI uses them as forms, never as content.' },
  proj: { q: 'Projects, open source, education and credentials', sub: 'What goes below your experience, and how much room it gets.' },
  rules: { q: 'Career shape and house rules', sub: 'Rules the AI must follow across the whole resume: integrity, format and anything unusual about your path.' },
  look: { q: 'How should it look?', sub: 'Optional. Skip it and the prompt says nothing about design, so you can style it yourself.' },
  out: { q: 'Your prompt is ready', sub: 'Copy it into ChatGPT, Claude, Gemini or any AI. It will interview you first, then write.' },
};

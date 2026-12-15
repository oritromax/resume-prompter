import type { State } from './types';

/**
 * Everything lives in memory only. Nothing is written to localStorage, cookies
 * or the network: closing or reloading the tab clears it. That is a promise
 * the page makes to the user, so do not add persistence here.
 */
export function initialState(): State {
  return {
    step: 0, max: 0,
    type: null, title: '', years: '2-5', length: '1', region: 'remote', policy: 'none', sit: {},
    stack: {}, custom: {}, paint: 'daily',
    comm: {}, spoken: '',
    userOn: [], userOff: [], showAll: false,
    photo: null, color: 'none', font: 'none', bullets: 'none', split: false, copied: [false, false],
    mode: 'interview', jd: '', facts: '', tab: 'prompt',
  };
}

export const S: State = initialState();

/** In split mode: the part the user should copy next. */
export const nextPart = (s: State): 1 | 2 => (s.copied[0] && !s.copied[1] ? 2 : 1);

type Listener = () => void;
const listeners = new Set<Listener>();
export const onChange = (fn: Listener) => { listeners.add(fn); };
export const changed = () => listeners.forEach(fn => fn());

export function reset() {
  Object.assign(S, initialState());
  changed();
}

import './styles/tokens.css';
import './styles/base.css';
import './styles/app.css';
import { STACK, VARIANT } from './content';
import { buildChecklistMD } from './logic/checklist';
import { buildPrompt, splitPrompt } from './logic/prompt';
import { lengthFor, selected, toggle } from './logic/selection';
import { S, reset } from './state';
import type { AiPolicy, Level, Mode } from './types';
import { STEPS } from './ui/steps';
import { actionsHTML, promptViewHTML, railHTML, screenHTML, shellHTML, stepperHTML } from './ui/views';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];
const instant = { behavior: 'instant' as ScrollBehavior };

document.body.innerHTML = shellHTML();
const app = $('#app')!;

/* ---------------- render ---------------- */

const renderRail = () => { $('#rail')!.innerHTML = railHTML(S); };

function render(focus = false) {
  $('#stepper')!.innerHTML = stepperHTML(S);
  app.innerHTML = screenHTML(S, () => buildPrompt(S));
  app.dataset.step = STEPS[S.step].id;
  $('#actions')!.innerHTML = actionsHTML(S);
  renderRail();
  applySearch();
  if (focus) app.focus({ preventScroll: true });
}

function go(i: number) {
  if (i < 0 || i >= STEPS.length) return;
  S.step = i;
  S.max = Math.max(S.max, i);
  render(true);
  window.scrollTo({ top: 0, ...instant });
}

/** Re-render the current screen but keep the scroll position (for in-place option changes). */
function refresh() {
  const y = window.scrollY;
  render();
  window.scrollTo({ top: y, ...instant });
}

/** Update the prompt preview in place (typing in the posting or facts boxes must not lose focus). */
function refreshPrompt() {
  S.copied = [false, false];
  const p = buildPrompt(S);
  const view = $('#prompt-view');
  if (view) view.innerHTML = promptViewHTML(S);
  $('#actions')!.innerHTML = actionsHTML(S);
  const chars = $('[data-stat="chars"]'), tokens = $('[data-stat="tokens"]');
  if (chars) chars.textContent = p.length.toLocaleString();
  if (tokens) tokens.textContent = '~' + Math.round(p.length / 4).toLocaleString();
}

/* -------- in-place updates (no re-render, so focus and scroll stay put) -------- */

function syncCards() {
  const sel = selected(S);
  $$('.vcard[data-n]').forEach(c => {
    const on = sel.has(+c.dataset.n!);
    c.classList.toggle('on', on);
    c.setAttribute('aria-checked', String(on));
  });
  $$('.bsec').forEach(sec => {
    const b = $('[data-picked]', sec);
    if (b) b.textContent = String($$('.vcard.on', sec).length);
  });
}

function syncSkill(btn: HTMLElement, name: string) {
  const lv = S.stack[name];
  btn.classList.remove('lv-daily', 'lv-used', 'lv-want');
  if (lv) btn.classList.add('lv-' + lv);
  btn.setAttribute('aria-pressed', String(!!lv));
  const counts: Record<Level, number> = { daily: 0, used: 0, want: 0 };
  Object.values(S.stack).forEach(l => counts[l]++);
  $$('[data-count]').forEach(e => { e.textContent = String(counts[e.dataset.count as Level]); });
}

let query = '';
function applySearch() {
  const q = query.trim().toLowerCase();
  const input = $<HTMLInputElement>('#f-search');
  if (input && input.value !== query) input.value = query;
  $$('.group').forEach(g => {
    let any = false;
    $$('.sk', g).forEach(b => {
      const hit = !q || b.dataset.name!.includes(q);
      b.classList.toggle('hide', !hit);
      any ||= hit;
    });
    g.classList.toggle('dim', !any);
  });
}

function resetSections(secs: Set<number>) {
  const keep = (n: number) => !secs.has(VARIANT[n].section);
  S.userOn = S.userOn.filter(keep);
  S.userOff = S.userOff.filter(keep);
}

/* ---------------- copy / download ---------------- */

function toast(msg: string) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2000);
}

type CopyKind = 'prompt' | 'checklist' | 'part1' | 'part2';
const COPY_LABEL: Record<CopyKind, string> = {
  prompt: 'Prompt copied to clipboard',
  checklist: 'Checklist copied to clipboard',
  part1: 'Part 1 copied. Send it, wait for "Got part 1", then copy part 2.',
  part2: 'Part 2 copied. Send it and the AI will start.',
};

async function copy(kind: CopyKind) {
  const text = kind === 'checklist' ? buildChecklistMD(S)
    : kind === 'prompt' ? buildPrompt(S)
    : splitPrompt(S)[kind === 'part1' ? 0 : 1];
  const ok = await writeClipboard(text);
  toast(ok ? COPY_LABEL[kind] : 'Copy failed: select the text and copy it manually');
  if (ok && (kind === 'part1' || kind === 'part2')) {
    S.copied[kind === 'part1' ? 0 : 1] = true;
    const view = $('#prompt-view');
    if (view) view.innerHTML = promptViewHTML(S);
    $('#actions')!.innerHTML = actionsHTML(S);
  }
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    t.remove();
    return ok;
  }
}

function download() {
  const text = S.split ? splitPrompt(S).map((p, i) => `<!-- ===== PART ${i + 1} OF 2: send as its own message ===== -->\n\n${p}`).join('\n\n') : buildPrompt(S);
  const blob = new Blob([text], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'resume-prompt.md';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------------- start-over dialog ---------------- */

let lastFocus: HTMLElement | null = null;
function openConfirm() {
  lastFocus = document.activeElement as HTMLElement;
  $('#confirm')!.classList.remove('hide');
  $<HTMLButtonElement>('[data-a="confirm-no"]')!.focus();
}
function closeConfirm() {
  $('#confirm')!.classList.add('hide');
  lastFocus?.focus();
}

/* ---------------- events ---------------- */

let advanceTimer = 0;

document.addEventListener('click', e => {
  if ((e.target as HTMLElement).id === 'confirm') { closeConfirm(); return; }
  const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
  if (!a || (a as HTMLButtonElement).disabled || a.tagName === 'FORM' || a.tagName === 'INPUT') return;
  const act = a.dataset.a!, v = a.dataset.v!;
  switch (act) {
    case 'go': go(+v); break;
    case 'next': go(S.step + 1); break;
    case 'back': go(S.step - 1); break;
    case 'type':
      if (S.type !== v) S.sit.switch = v === 'CS';
      S.type = v;
      refresh();
      clearTimeout(advanceTimer);
      advanceTimer = window.setTimeout(() => { if (S.step === 0) go(1); }, 280);
      break;
    case 'years': S.years = v; S.length = lengthFor(v); refresh(); break;
    case 'region': S.region = v; S.photo = null; refresh(); break;
    case 'length': S.length = v as '1' | '2'; refresh(); break;
    case 'policy': S.policy = v as AiPolicy; refresh(); break;
    case 'sit': S.sit[v] = !S.sit[v]; refresh(); break;
    case 'paint':
      S.paint = v as Level;
      $$('.paint').forEach(p => {
        p.classList.toggle('on', p.dataset.v === v);
        p.setAttribute('aria-pressed', String(p.dataset.v === v));
      });
      { const h = $('#paint-hint span'); if (h) h.textContent = STACK.levels.find(l => l.id === v)!.hint; }
      break;
    case 'skill':
      if (S.stack[v] === S.paint) delete S.stack[v];
      else S.stack[v] = S.paint;
      syncSkill(a, v);
      renderRail();
      break;
    case 'comm':
      S.comm[v] = !S.comm[v];
      a.classList.toggle('on', S.comm[v]);
      a.setAttribute('aria-checked', String(S.comm[v]));
      renderRail();
      break;
    case 'pick': toggle(S, +a.dataset.n!); syncCards(); renderRail(); break;
    case 'resetsec': resetSections(new Set(v.split(',').map(Number))); refresh(); break;
    case 'photo': S.photo = v as 'none' | 'photo'; refresh(); break;
    case 'color': S.color = v; refresh(); break;
    case 'font': S.font = v; refresh(); break;
    case 'mode': S.mode = v as Mode; S.copied = [false, false]; refresh(); break;
    case 'tab': S.tab = v as 'prompt' | 'checklist'; refresh(); break;
    case 'copy': void copy(v as CopyKind); break;
    case 'split': S.split = v === '1'; S.copied = [false, false]; refresh(); break;
    case 'bullets': S.bullets = v; refresh(); break;
    case 'dl': download(); break;
    case 'reset': openConfirm(); break;
    case 'confirm-no': closeConfirm(); break;
    case 'confirm-yes':
      closeConfirm();
      reset();
      query = '';
      go(0);
      break;
  }
});

document.addEventListener('submit', e => {
  const f = e.target as HTMLFormElement;
  if (f.dataset.a !== 'add') return;
  e.preventDefault();
  const input = f.querySelector('input')!;
  const name = input.value.trim().replace(/\s+/g, ' ');
  if (!name) return;
  const g = f.dataset.g!;
  const lower = name.toLowerCase();
  const existing = [
    ...STACK.groups.flatMap(gr => gr.items.map(i => i.name)),
    ...Object.values(S.custom).flat(),
  ].find(n => n.toLowerCase() === lower);
  if (!existing) (S.custom[g] ||= []).push(name);
  S.stack[existing || name] = S.paint;
  refresh();
  $<HTMLInputElement>(`form[data-g="${g}"] input`)?.focus();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#confirm')!.classList.contains('hide')) { closeConfirm(); return; }
  const t = e.target as HTMLElement;
  if ((e.key === ' ' || e.key === 'Enter') && t.getAttribute('role') === 'checkbox' && t.dataset.a) {
    e.preventDefault();
    t.click();
  }
});

document.addEventListener('input', e => {
  const t = e.target as HTMLInputElement;
  switch (t.id) {
    case 'f-title': S.title = t.value; renderRail(); break;
    case 'f-spoken': S.spoken = t.value; break;
    case 'f-search': query = t.value; applySearch(); break;
    case 'f-jd': S.jd = t.value; refreshPrompt(); break;
    case 'f-facts': S.facts = t.value; refreshPrompt(); break;
  }
});

document.addEventListener('change', e => {
  const t = e.target as HTMLInputElement;
  if (t.dataset.a === 'showall') { S.showAll = t.checked; refresh(); }
});

// Nothing is saved, so warn before the tab closes once there is something to lose.
// Copied text can include someone's resume facts. Stop the copy event before it reaches any
// document-level listener (the visitor analytics can record copied text). Copying still works:
// this only stops propagation, it never cancels the copy itself.
window.addEventListener('copy', e => e.stopPropagation(), true);

window.addEventListener('beforeunload', e => {
  if (S.max > 0) { e.preventDefault(); e.returnValue = ''; }
});

render();

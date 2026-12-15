import { COMM, CREDITS, EXAMPLES, GRADES, JOB_TYPE, JOB_TYPES, LOOK, SECTION, SITUATIONS, SOURCES, STACK, YEARS } from '../content';
import { buildPrompt, splitPrompt } from '../logic/prompt';
import { BEFORE_YOU_SEND } from '../logic/checklist';
import { DOC, colorOf, fontOf, model, oneLine, skillsByLevel } from '../logic/model';
import { defaults, lengthFor, photoChoice, pickable, recommendedPhoto, regionOf, selected, visible } from '../logic/selection';
import { nextPart } from '../state';
import type { State, Variant } from '../types';
import { icon } from './icons';
import { PHASES, STEPS, STEP_INTRO, type Step } from './steps';

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------------- shell ---------------- */

export function shellHTML() {
  return `
  <a class="skip" href="#app">Skip to the builder</a>
  <header class="topbar"><div class="topbar-in">
    <a class="brand" href="https://mentorship.bd" target="_blank" rel="noopener">
      <img src="${import.meta.env.BASE_URL}favicon.svg" alt="" width="30" height="30">
      <span><b>Oritro's Mentorship</b><i>Resume Prompt Builder</i></span>
    </a>
    <div class="topbar-r">
      <span class="pill-safe" title="Everything stays in this browser tab">${icon('lock')}Your answers are never saved</span>
      <a class="toplink" href="https://mentorship.bd" target="_blank" rel="noopener">mentorship.bd ${icon('external')}</a>
    </div>
  </div></header>
  <div class="shell">
    <nav class="steps" id="stepper" aria-label="Steps"></nav>
    <div class="stage">
      <main id="app" tabindex="-1"></main>
      <div class="actions" id="actions"></div>
    </div>
    <aside class="rail" id="rail" aria-label="Your prompt so far"></aside>
  </div>
  <footer class="foot">
    <div class="privacy">
      <span class="privacy-ic">${icon('shield')}</span>
      <div><b>Your answers never leave this page.</b>
      <p>Everything you type or pick stays in this browser tab. It is never saved and never sent anywhere. Close or reload the tab and it's gone, so copy your prompt before you leave.</p>
      <p>We do count visits, with privacy-friendly analytics we host ourselves. It sees which page you're on, the site that sent you, your screen size and language, and which buttons get clicked, so we know how many people the tool helps. It uses no cookies, never sees what you type, and the data is never sold or shared with advertisers or marketers.</p></div>
    </div>
    <div class="foot-row">
      <span>A free tool by <a href="https://mentorship.bd" target="_blank" rel="noopener">Oritro's Mentorship</a>, the software engineering mentorship program.</span>
      <span class="foot-r"><button class="linkbtn" data-a="reset">${icon('reset')}Start over</button></span>
    </div>
  </footer>
  <div class="modal hide" id="confirm" role="dialog" aria-modal="true" aria-labelledby="confirm-h">
    <div class="modal-card">
      <h2 id="confirm-h">Start over?</h2>
      <p>This clears every answer on the page. Because your answers are never saved, there is no undo.</p>
      <div class="modal-a"><button class="btn ghost" data-a="confirm-no">Keep my answers</button><button class="btn danger" data-a="confirm-yes">${icon('reset')}<span>Clear everything</span></button></div>
    </div>
  </div>`;
}

export function stepperHTML(s: State) {
  let n = 0;
  return `<div class="steps-in">` + PHASES.map(ph => {
    const items = STEPS.map((st, i) => ({ st, i })).filter(x => x.st.phase === ph);
    return `<div class="phase"><div class="phase-h">${esc(ph)}</div>${items.map(({ st, i }) => {
      n++;
      const state = i === s.step ? 'cur' : i <= s.max ? 'done' : 'todo';
      return `<button class="stp ${state}" data-a="go" data-v="${i}" ${i > s.max ? 'disabled' : ''} ${i === s.step ? 'aria-current="step"' : ''}>
        <span class="stp-n">${state === 'done' ? icon('check') : n}</span><span class="stp-l">${esc(st.label)}</span></button>`;
    }).join('')}</div>`;
  }).join('') + `</div>
  <div class="steps-mobile"><span>Step ${s.step + 1} of ${STEPS.length}</span><b>${esc(STEPS[s.step].label)}</b>
    <span class="bar"><i style="width:${((s.step + 1) / STEPS.length) * 100}%"></i></span></div>`;
}

export function actionsHTML(s: State) {
  const st = STEPS[s.step], last = s.step === STEPS.length - 1, next = STEPS[s.step + 1];
  return `
    <button class="btn ghost" data-a="back" ${s.step === 0 ? 'disabled' : ''}>${icon('arrowLeft')}<span>Back</span></button>
    <div class="actions-mid"><span class="prog"><i style="width:${((s.step + 1) / STEPS.length) * 100}%"></i></span>
      <span class="prog-t">${s.step + 1} / ${STEPS.length}</span></div>
    ${last ? `<button class="btn" data-a="copy" data-v="${s.split ? 'part' + nextPart(s) : 'prompt'}" ${s.policy === 'forbid' ? 'disabled' : ''}>${icon('copy')}<span>${s.split ? `Copy part ${nextPart(s)} of 2` : 'Copy prompt'}</span></button>`
      : `<button class="btn primary" data-a="next" ${st.id === 'role' && !s.type ? 'disabled' : ''}><span class="full">${st.id === 'look' ? 'Build my prompt' : `Next: ${esc(next.label)}`}</span><span class="short">${st.id === 'look' ? 'Build prompt' : 'Next'}</span>${icon('arrowRight')}</button>`}`;
}

/* ---------------- rail ---------------- */

export function railHTML(s: State) {
  const sk = skillsByLevel(s);
  const sel = selected(s);
  const comm = COMM.filter(c => s.comm[c.id]).length;
  const col = colorOf(s), font = fontOf(s);
  const row = (label: string, val: string, ok: boolean) =>
    `<li class="${ok ? 'set' : ''}"><span class="dot"></span><span class="rl">${label}</span><span class="rv">${val}</span></li>`;
  const done = (i: number) => s.max > i;
  return `<div class="rail-card">
    <div class="rail-h">${icon('wand')}<b>Your prompt so far</b></div>
    <ul class="rail-list">
      ${row('Role', s.type ? esc(JOB_TYPE[s.type].name) : '<em>not chosen</em>', !!s.type)}
      ${row('Target title', s.title.trim() ? esc(s.title.trim()) : '<em>not set</em>', !!s.title.trim())}
      ${row('Experience', esc((YEARS.find(y => y[0] === s.years) || ['', ''])[1]) + ` · ${s.length === '1' ? '1 page' : '2 pages'}`, done(1))}
      ${row('Market', esc(regionOf(s).label), done(1))}
      ${row('Skills', sk.daily.length + sk.used.length + sk.want.length
        ? `<span class="lv lv-daily">${sk.daily.length}</span><span class="lv lv-used">${sk.used.length}</span><span class="lv lv-want">${sk.want.length}</span>`
        : '<em>none yet</em>', sk.daily.length + sk.used.length > 0)}
      ${row('Collaboration', comm ? plural(comm, 'signal') : '<em>none yet</em>', comm > 0)}
      ${row('Blueprint', s.type ? plural([...sel].length, 'rule') : '<em>—</em>', done(5))}
      ${row('Look', col.hex ? `<span class="sw" style="--c:${col.hex}"></span>${esc(col.label)}${font.id !== 'none' ? ' · ' + esc(font.id) : ''}` : 'No design rules', done(9))}
    </ul>
    <p class="rail-note">${icon('lock')}Lives only in this tab. Reloading clears it.</p>
  </div>`;
}

/* ---------------- screens ---------------- */

/** The screen's heading. It is the page's h1, except on the first screen where the hero holds the h1. */
function intro(st: Step, extra = '', tag: 'h1' | 'h2' = 'h1') {
  const i = STEP_INTRO[st.id];
  return `<div class="intro"><div class="kick">${icon(st.icon)}${esc(st.phase)}</div><${tag} class="q">${esc(i.q)}</${tag}><p class="sub">${esc(i.sub)}</p>${extra}</div>`;
}

function roleHTML(s: State) {
  const hero = s.step === 0 && !s.type ? `
    <div class="hero">
      <div class="kick">${icon('sparkles')}Resume Prompt Builder</div>
      <h1 class="hero-h">Don't ask AI to write your resume.<br><span>Brief it properly.</span></h1>
      <p class="hero-p">Most engineering resumes are bare-bones: a list of tools and duties, with no scale, no results and no sign of how you work with people. Answer a few questions and you get a precise prompt that makes any AI interview you for the missing detail, then write from your facts only.</p>
      <ol class="how">
        <li><span>1</span><div><b>Answer</b>Your target role, stack and how you work.</div></li>
        <li><span>2</span><div><b>Copy</b>One prompt, built from your choices.</div></li>
        <li><span>3</span><div><b>Paste</b>Into ChatGPT, Claude or Gemini. It asks, then writes.</div></li>
      </ol>
    </div>` : '';
  return `${hero}${intro(STEPS[0], '', hero ? 'h2' : 'h1')}
  <div class="roles">${JOB_TYPES.map(t => `
    <button class="role ${s.type === t.id ? 'on' : ''}" data-a="type" data-v="${t.id}" aria-pressed="${s.type === t.id}">
      <span class="role-ic">${icon(t.id)}</span>
      <span class="role-tx"><b>${esc(t.name)}</b><span>${esc(t.desc)}</span></span>
      <span class="role-ck">${icon('check')}</span>
    </button>`).join('')}</div>`;
}

function seg(name: string, opts: [string, string, string?][], cur: string, action: string) {
  return `<div class="seg" role="radiogroup" aria-label="${esc(name)}">${opts.map(([v, l, tag]) =>
    `<button role="radio" aria-checked="${cur === v}" class="${cur === v ? 'on' : ''}" data-a="${action}" data-v="${v}">${esc(l)}${tag ? `<em>${esc(tag)}</em>` : ''}</button>`).join('')}</div>`;
}

function youHTML(s: State) {
  const rec = lengthFor(s.years);
  const region = regionOf(s);
  return `${intro(STEPS[1])}
  <div class="cards">
    <section class="card">
      <h2 class="card-h">${icon('briefcase')}The job</h2>
      <label class="field"><span>Job title you are targeting <em>Use the exact title from the posting if you have one.</em></span>
        <input class="rr-block" id="f-title" type="text" autocomplete="off" placeholder="e.g. Senior Backend Engineer" value="${esc(s.title)}"></label>
      <div class="field"><span>Years of professional experience</span>${seg('Years', YEARS.map(y => [y[0], y[1]] as [string, string]), s.years, 'years')}</div>
    </section>
    <section class="card">
      <h2 class="card-h">${icon('globe')}Where are the jobs?</h2>
      <p class="card-p">Norms differ by market: photos, personal details, even how long a resume should be.</p>
      <div class="chips">${LOOK.regions.map(r => `<button class="opt ${s.region === r.id ? 'on' : ''}" data-a="region" data-v="${r.id}" aria-pressed="${s.region === r.id}">${esc(r.label)}</button>`).join('')}</div>
      <p class="note">${icon('info')}<span>${esc(region.note)} Spelling: ${esc(region.spelling)}.</span></p>
    </section>
    <section class="card two">
      <div>
        <h2 class="card-h">${icon('file')}Length</h2>
        ${seg('Length', [['1', 'One page', rec === '1' ? 'suggested' : ''], ['2', 'Two pages', rec === '2' ? 'suggested' : '']], s.length, 'length')}
        <p class="note">${icon('info')}One page under ~8 years (Tech Interview Handbook); two pages beyond that do better (ResumeGo study).</p>
      </div>
      <div>
        <h2 class="card-h">${icon('sparkles')}What does the posting say about AI?</h2>
        ${seg('AI policy', [['none', 'Nothing'], ['ok', 'AI is fine'], ['forbid', 'No AI allowed']], s.policy, 'policy')}
        ${s.policy === 'forbid' ? `<p class="note bad">${icon('warn')}Then don't paste this prompt into an AI for that application. You will still get the checklist to write it yourself.</p>` : ''}
      </div>
    </section>
    <section class="card">
      <h2 class="card-h">${icon('route')}Anything unusual about your path? <em>Optional</em></h2>
      <p class="card-p">Each one adds advice on how to frame it honestly.</p>
      <div class="chips">${SITUATIONS.map(([k, l]) => `<button class="opt check ${s.sit[k] ? 'on' : ''}" data-a="sit" data-v="${k}" aria-pressed="${!!s.sit[k]}">${icon(s.sit[k] ? 'check' : 'plus')}${esc(l)}</button>`).join('')}</div>
    </section>
  </div>`;
}

function stackHTML(s: State, stepId: 'stack' | 'tools') {
  const st = STEPS.find(x => x.id === stepId)!;
  const groups = STACK.groups.filter(g => g.step === stepId);
  const sk = skillsByLevel(s);
  const levels = STACK.levels.map(l => `
    <button class="paint lv-${l.id} ${s.paint === l.id ? 'on' : ''}" data-a="paint" data-v="${l.id}" aria-pressed="${s.paint === l.id}">
      <span class="paint-dot"></span><span class="paint-t"><b>${esc(l.label)}</b></span><span class="paint-n" data-count="${l.id}">${sk[l.id].length}</span>
    </button>`).join('');
  const t = s.type || '';
  return `${intro(st)}
  <div class="painter" id="painter"><div class="painter-l">${levels}</div>
    <label class="search">${icon('search')}<input id="f-search" type="search" placeholder="Filter…" autocomplete="off"></label>
    <p class="paint-hint" id="paint-hint">${icon('info')}<span>${esc(STACK.levels.find(l => l.id === s.paint)!.hint)}</span></p></div>
  <div class="groups">${groups.map(g => {
    const items = [...g.items].sort((a, b) => Number(!!b.for?.includes(t)) - Number(!!a.for?.includes(t)));
    const custom = s.custom[g.id] || [];
    const chip = (name: string) => {
      const lv = s.stack[name];
      return `<button class="sk ${lv ? 'lv-' + lv : ''}" data-a="skill" data-v="${esc(name)}" data-name="${esc(name.toLowerCase())}" aria-pressed="${!!lv}">
        <span class="sk-dot"></span>${esc(name)}</button>`;
    };
    return `<section class="group" data-group="${g.id}">
      <h2 class="group-h">${esc(g.title)}</h2>
      <div class="sks">${items.map(i => chip(i.name)).join('')}${custom.map(n => chip(n)).join('')}</div>
      <form class="add" data-a="add" data-g="${g.id}"><input type="text" placeholder="Add your own" aria-label="Add to ${esc(g.title)}" maxlength="40"><button type="submit">${icon('plus')}Add</button></form>
    </section>`;
  }).join('')}</div>
  <p class="legend">${icon('info')}Most common for ${esc(t ? JOB_TYPE[t].name : 'your role')} come first in each group. Tap a chip again to clear it.</p>`;
}

function commHTML(s: State) {
  const t = s.type || '';
  const items = [...COMM].sort((a, b) => Number(b.for.includes(t)) - Number(a.for.includes(t)));
  return `${intro(STEPS[4])}
  <div class="callout">${icon('bulb')}<div><b>Show, don't tell.</b> "Excellent communicator" convinces nobody. "Wrote the RFC that 3 teams adopted" does. The prompt bans the adjectives and makes the AI find a real example for each thing you tick.</div></div>
  <div class="comms">${items.map(c => `
    <div class="comm ${s.comm[c.id] ? 'on' : ''}" role="checkbox" tabindex="0" aria-checked="${!!s.comm[c.id]}" data-a="comm" data-v="${c.id}">
      <div class="comm-h"><span class="box"></span><b>${esc(c.title)}</b></div>
      <p class="comm-e"><span>On the page</span>${esc(c.evidence)}</p>
      <p class="comm-a"><span>AI will ask</span>${esc(c.ask)}</p>
    </div>`).join('')}</div>
  <section class="card slim"><label class="field"><span>Spoken languages <em>Optional. e.g. English (professional), Bangla (native)</em></span>
    <input class="rr-block" id="f-spoken" type="text" autocomplete="off" value="${esc(s.spoken)}" placeholder="English (professional), Bangla (native)"></label></section>`;
}

function vcardHTML(v: Variant, on: boolean, suggested: boolean) {
  const sample = esc(v.sample);
  const grade = `<span class="grade g-${v.grade}" title="${esc(GRADES[v.grade])}">${v.grade}</span>`;
  const srcs = v.sources.map(r => `<span class="src" title="${esc(SOURCES[r])}">${r}</span>`).join('');
  if (v.kind === 'info') return `<article class="vcard info"><div class="vh">${icon('info')}<h4>${esc(v.title)}</h4><span class="tag">good to know</span>${grade}</div>
    <pre class="sample">${sample}</pre><p class="why"><span>Why</span>${esc(v.why)}</p></article>`;
  if (v.kind === 'avoid') return `<article class="vcard avoid"><div class="vh">${icon('x')}<h4>${esc(v.title)}</h4><span class="tag bad">always left off</span>${grade}</div>
    <pre class="sample">${sample}</pre><p class="why"><span>Why</span>${esc(v.why)}</p></article>`;
  return `<article class="vcard ${on ? 'on' : ''}" data-a="pick" data-n="${v.id}" tabindex="0" role="checkbox" aria-checked="${on}">
    <div class="vh"><span class="box"></span><h4>${esc(v.title)}</h4>${suggested ? '<span class="tag sug">suggested</span>' : ''}${v.kind === 'prep' ? '<span class="tag">interview prep</span>' : ''}${grade}</div>
    <pre class="sample">${sample}</pre>
    <div class="vb"><p class="why"><span>Why</span>${esc(v.why)}</p><p class="watch"><span>Watch</span>${esc(v.watch)}</p></div>
    <div class="vf">${v.fits.map(f => `<span class="fit ${f === 'ALL' ? 'all' : ''}">${f === 'ALL' ? 'all roles' : esc(JOB_TYPE[f]?.name.split(' /')[0] || f)}</span>`).join('')}<span class="srcs">${srcs}</span></div>
  </article>`;
}

function examplesHTML(s: State) {
  const t = s.type || '';
  const mine = EXAMPLES.filter(e => e.for.includes(t));
  const rest = EXAMPLES.filter(e => !e.for.includes(t));
  const shown = [...mine, ...rest.filter(e => e.for.includes('ALL'))].slice(0, 3);
  const more = EXAMPLES.filter(e => !shown.includes(e));
  const ex = (e: typeof EXAMPLES[number]) => `<div class="ex">
    <p class="ex-w"><span>${icon('x')}Bare-bones</span>${esc(e.weak)}</p>
    <p class="ex-s"><span>${icon('check')}Specific</span>${esc(e.strong)}</p>
    <p class="ex-y">${esc(e.why)}</p></div>`;
  return `<section class="exbox">
    <div class="exbox-h"><h2>${icon('bulb')}What good looks like</h2><p>The prompt pushes the AI from the left column to the right one, by asking you for the missing facts. Numbers here are illustrative.</p></div>
    <div class="exs">${shown.map(ex).join('')}</div>
    ${more.length ? `<details class="exmore"><summary>${plural(more.length, 'more example')}${icon('chevron')}</summary><div class="exs">${more.map(ex).join('')}</div></details>` : ''}
  </section>`;
}

function blueprintHTML(s: State, st: Step) {
  const sel = selected(s), def = defaults(s);
  const secs = st.secs!.map(i => {
    const sec = SECTION[i];
    const all = sec.variants.filter(v => v.kind !== 'length' && !v.managedBy);
    const vs = all.filter(v => visible(s, v));
    const hidden = all.length - vs.length;
    const picked = vs.filter(v => sel.has(v.id)).length;
    const single = [1, 3].includes(i);
    return `<section class="bsec" id="sec-${i}">
      <header class="bsec-h"><span class="num">${i}</span><div><h2>${esc(sec.title)}</h2><p>${esc(sec.blurb)}</p></div></header>
      <p class="hint">${single ? 'Choose one.' : 'Choose any that fit.'} <b data-picked="${i}">${picked}</b> picked.${hidden ? ` ${plural(hidden, 'card')} for other roles hidden.` : ''}</p>
      <div class="vlist">${vs.map(v => vcardHTML(v, sel.has(v.id), def.has(v.id) && pickable(v))).join('') || '<p class="empty">Nothing here for your role.</p>'}</div>
    </section>`;
  }).join('');
  return `${intro(st)}
  <div class="toolbar">
    <label class="tg"><input type="checkbox" data-a="showall" ${s.showAll ? 'checked' : ''}><span class="tg-ui"></span>Show cards meant for other roles</label>
    <button class="linkbtn" data-a="resetsec" data-v="${st.secs!.join(',')}">${icon('reset')}Back to suggestions</button>
    <span class="legend-g" title="${esc(Object.entries(GRADES).map(([k, v]) => `${k}: ${v}`).join('\n'))}">Evidence: <span class="grade g-A">A</span>study <span class="grade g-B">B</span>guide <span class="grade g-C">C</span>opinion <span class="grade g-J">J</span>judgment</span>
  </div>
  ${st.id === 'exp' ? examplesHTML(s) : ''}
  <nav class="secnav">${st.secs!.map(i => `<a href="#sec-${i}"><span>${i}</span>${esc(SECTION[i].title)}</a>`).join('')}</nav>
  ${secs}`;
}

function previewHTML(s: State) {
  const col = colorOf(s), font = fontOf(s), photo = photoChoice(s) === 'photo';
  const accent = col.hex || '#1A1A1A';
  const ff = font.id === 'serif' ? 'Georgia, Cambria, serif' : font.id === 'sans' ? 'Inter Tight, Arial, sans-serif' : 'inherit';
  const lines = (n: number, w = [92, 84, 88, 70]) => Array.from({ length: n }, (_, i) => `<i style="width:${w[i % w.length]}%"></i>`).join('');
  const sec = (h: string, body: string) => `<div class="pv-s"><div class="pv-sh">${h}</div>${body}</div>`;
  const job = (t: string, d: string) => `<div class="pv-j"><div class="pv-jh"><b>${t}</b><span>${d}</span></div><div class="pv-l bul">${lines(3)}</div></div>`;
  return `<div class="pv ${col.id === 'none' ? 'nocolor' : ''}" style="--pa:${accent};--pf:${ff}">
    <div class="pv-head">${photo ? '<div class="pv-ph">' + icon('image') + '</div>' : ''}
      <div><div class="pv-name">Your Name</div><div class="pv-title">${esc(s.title.trim() || 'Senior Software Engineer')}</div><div class="pv-ct">Dhaka, Bangladesh · you@email.com · github.com/you</div></div></div>
    ${sec('Summary', `<div class="pv-l">${lines(2)}</div>`)}
    ${sec('Experience', job('Company · Engineer', '2022 – Now') + job('Company · Engineer', '2019 – 2022'))}
    ${sec('Skills', `<div class="pv-l">${lines(2, [80, 60])}</div>`)}
    ${sec('Education', `<div class="pv-l">${lines(1, [55])}</div>`)}
  </div>`;
}

function lookHTML(s: State) {
  const rec = recommendedPhoto(s), photo = photoChoice(s), region = regionOf(s);
  return `${intro(STEPS[9])}
  <div class="look">
    <div class="look-l">
      <section class="card">
        <h2 class="card-h">${icon('image')}Photo</h2>
        <p class="card-p">For <b>${esc(region.label)}</b>: ${esc(region.note)}</p>
        <div class="opts2">${LOOK.photo.map(p => `
          <button class="optcard ${photo === p.id ? 'on' : ''}" data-a="photo" data-v="${p.id}" aria-pressed="${photo === p.id}">
            <span class="optcard-ic">${icon(p.id === 'none' ? 'imageOff' : 'image')}</span>
            <b>${esc(p.label)}${rec === p.id ? '<em>recommended</em>' : ''}</b><span>${esc(p.desc)}</span></button>`).join('')}</div>
      </section>
      <section class="card">
        <h2 class="card-h">${icon('palette')}Accent colour <em>Optional</em></h2>
        <p class="card-p">One accent for your name, headings and divider lines. Body text always stays black, so parsers and printers don't care.</p>
        <div class="swatches">${LOOK.colors.map(c => `
          <button class="swatch ${s.color === c.id ? 'on' : ''} ${c.hex ? '' : 'none'}" data-a="color" data-v="${c.id}" aria-pressed="${s.color === c.id}" style="${c.hex ? `--c:${c.hex}` : ''}">
            <span class="swatch-c">${c.hex ? '' : icon('x')}</span><b>${esc(c.label)}</b><span>${esc(c.desc)}</span></button>`).join('')}</div>
      </section>
      <section class="card">
        <h2 class="card-h">${icon('type')}Typeface <em>Optional</em></h2>
        ${seg('Typeface', LOOK.type.map(t => [t.id, t.label] as [string, string]), s.font, 'font')}
      </section>
      <section class="card">
        <h2 class="card-h">${icon('list')}Bullet length <em>Optional</em></h2>
        ${seg('Bullet length', LOOK.bullets.map(b => [b.id, b.label] as [string, string]), s.bullets, 'bullets')}
        ${LOOK.bullets.find(b => b.id === s.bullets)?.desc ? `<p class="note">${icon('info')}${esc(LOOK.bullets.find(b => b.id === s.bullets)!.desc)}</p>` : ''}
      </section>
    </div>
    <div class="look-r"><div class="look-sticky"><div class="pv-cap">${icon('eye')}Rough preview</div>${previewHTML(s)}
      <p class="pv-note">${s.color === 'none' && s.font === 'none' ? 'No design rules: the prompt leaves styling to you.' : 'Only these choices go into the prompt. The AI still writes one clean, parser-friendly column.'}</p></div></div>
  </div>`;
}

export function highlightPrompt(p: string) {
  return esc(p).split('\n').map(l => {
    if (l.startsWith('# ')) return `<span class="ph1"><b>#</b>${l.slice(1)}</span>`;
    if (l.startsWith('## ')) return `<span class="ph2">${l}</span>`;
    return l
      .replace(/^(\s*)(TEMPLATE|WHY|WATCH|ASK ME|SHAPE \(form only, never copy\)):/, '$1<span class="pk">$2:</span>')
      .replace(/(\[(?:FILL|PASTE)[^\]]*\])/g, '<span class="pf">$1</span>')
      .replace(/^(&lt;&lt;&lt;\w+(?: \w+)?|\w+(?: \w+)?&gt;&gt;&gt;)$/, '<span class="pm">$1</span>');
  }).join('\n');
}

const SPLIT_AT = 12000;

export function promptViewHTML(s: State) {
  const forbid = s.policy === 'forbid';
  if (!s.split) {
    return `<div class="pbar"><button class="btn primary" data-a="copy" data-v="prompt" ${forbid ? 'disabled' : ''}>${icon('copy')}<span>Copy prompt</span></button>
      <button class="btn ghost" data-a="dl">${icon('download')}<span>Download .md</span></button></div>
    <pre class="prompt" id="prompt">${highlightPrompt(buildPrompt(s))}</pre>`;
  }
  const parts = splitPrompt(s);
  return parts.map((p, i) => {
    const n = (i + 1) as 1 | 2, done = s.copied[i], next = nextPart(s) === n;
    return `<div class="part ${next ? 'next' : ''} ${done ? 'done' : ''}">
      <div class="part-h"><span class="part-n">${done ? icon('check') : n}</span><div><b>Part ${n} of 2</b><span>${p.length.toLocaleString()} characters · ${n === 1 ? 'the AI replies "Got part 1" and waits' : 'the AI reads both parts, then starts'}</span></div>
        <button class="btn ${next ? 'primary' : 'ghost'}" data-a="copy" data-v="part${n}" ${forbid ? 'disabled' : ''}>${icon('copy')}<span>${done ? 'Copy again' : `Copy part ${n}`}</span></button></div>
      <pre class="prompt short">${highlightPrompt(p)}</pre></div>`;
  }).join('') + `<div class="pbar"><button class="btn ghost" data-a="dl">${icon('download')}<span>Download both as .md</span></button></div>`;
}

function outHTML(s: State, prompt: string) {
  const M = model(s), forbid = s.policy === 'forbid';
  const specs = Object.values(M.by).reduce((n, a) => n + a.length, 0) + M.shape.length + M.rules.length;
  const li = (v: Variant) => `<li><details><summary>${esc(v.title)} <span class="grade g-${v.grade}">${v.grade}</span>${icon('chevron')}</summary>
    <pre class="sample">${esc(v.sample)}</pre><p class="why"><span>Why</span>${esc(v.why)}</p><p class="watch"><span>Watch</span>${esc(v.watch)}</p></details></li>`;
  const check = `
    <ol class="doc">${M.order.map(k => `<li class="docsec"><h4>${esc(DOC[k])}</h4>${M.by[k].length ? `<ul>${M.by[k].map(li).join('')}</ul>` : '<p class="muted">Standard content only.</p>'}</li>`).join('')}</ol>
    ${M.shape.length ? `<h4 class="gh">Career shape</h4><ul class="plain">${M.shape.map(li).join('')}</ul>` : ''}
    <h4 class="gh">Rules to follow</h4><ul class="plain">${M.rules.map(li).join('')}</ul>
    <h4 class="gh bad">Leave off</h4><ul class="plain leave">${M.avoid.map(v => `<li><b>${esc(v.title)}</b>: ${esc(oneLine(v.sample).replace(/^AVOID\s*/, ''))}</li>`).join('')}</ul>
    ${M.prep.length ? `<h4 class="gh">Before the interview</h4><ul class="plain">${M.prep.map(li).join('')}</ul>` : ''}
    <h4 class="gh">Before you send</h4><ul class="plain tick">${BEFORE_YOU_SEND.map(b => `<li>${icon('checkCircle')}${esc(b)}</li>`).join('')}</ul>`;
  return `${intro(STEPS[10])}
  ${forbid ? `<div class="warnbox">${icon('warn')}<div><b>The posting says applications must not use AI.</b> Don't paste this prompt into an AI for this one. Use the checklist tab and write it yourself.</div></div>` : ''}
  <div class="stats">
    <div><b data-stat="chars">${prompt.length.toLocaleString()}</b><span>characters</span></div>
    <div><b>${s.split ? 2 : 1}</b><span>${s.split ? 'messages' : 'message'}</span></div>
    <div><b data-stat="tokens">~${Math.round(prompt.length / 4).toLocaleString()}</b><span>tokens</span></div>
    <div><b>${specs}</b><span>section rules</span></div>
    <div><b>${M.skills.daily.length + M.skills.used.length}</b><span>skills to prove</span></div>
  </div>
  <div class="out">
    <div class="out-l">
      <section class="card">
        <h2 class="card-h">${icon('chat')}How should the AI work?</h2>
        <div class="opts2">
          <button class="optcard ${s.mode === 'interview' ? 'on' : ''}" data-a="mode" data-v="interview" aria-pressed="${s.mode === 'interview'}"><span class="optcard-ic">${icon('chat')}</span><b>Interview me first<em>recommended</em></b><span>It asks about scale, results and teamwork before writing a word.</span></button>
          <button class="optcard ${s.mode === 'direct' ? 'on' : ''}" data-a="mode" data-v="direct" aria-pressed="${s.mode === 'direct'}"><span class="optcard-ic">${icon('file')}</span><b>Write straight away</b><span>Drafts now and marks gaps as [FILL]. Best if your notes are already detailed.</span></button>
        </div>
      </section>
      <section class="card">
        <h2 class="card-h">${icon('copy')}How do you want to send it?</h2>
        <div class="opts2">
          <button class="optcard ${!s.split ? 'on' : ''}" data-a="split" data-v="0" aria-pressed="${!s.split}"><span class="optcard-ic">${icon('file')}</span><b>One message${prompt.length <= SPLIT_AT ? '<em>recommended</em>' : ''}</b><span>Simplest. Works in ChatGPT, Claude and Gemini for prompts this size.</span></button>
          <button class="optcard ${s.split ? 'on' : ''}" data-a="split" data-v="1" aria-pressed="${s.split}"><span class="optcard-ic">${icon('layers')}</span><b>Two messages${prompt.length > SPLIT_AT ? '<em>recommended</em>' : ''}</b><span>For long prompts, free plans and phones. Part 1 tells the AI to wait for part 2.</span></button>
        </div>
      </section>
      <section class="card">
        <h2 class="card-h">${icon('file')}Add your material <em>Optional</em></h2>
        <p class="card-p">Paste here to bake it into the prompt, or leave blank and paste it into the AI later.</p>
        <label class="field"><span>Job posting</span><textarea class="rr-block" id="f-jd" rows="5" placeholder="Paste the full job posting">${esc(s.jd)}</textarea></label>
        <label class="field"><span>Your facts <em>Fastest start: paste your current resume or LinkedIn export, then add rough notes.</em></span><textarea class="rr-block" id="f-facts" rows="8" placeholder="Acme Corp, Backend Engineer, 2022–now&#10;- moved payments to Kafka, team of 4&#10;- p95 latency 800ms → 200ms (Grafana)&#10;…">${esc(s.facts)}</textarea></label>
        <p class="note">${icon('lock')}Stays in this tab. Never uploaded or saved.</p>
      </section>
      <section class="card howto">
        <h2 class="card-h">${icon('list')}Then</h2>
        <ol><li>${s.split ? 'Copy part 1, send it, wait for "Got part 1", then copy and send part 2.' : 'Copy the prompt.'}</li><li>Paste it into a new chat in ChatGPT, Claude or Gemini.</li><li>Answer its questions with real detail. Say <code>draft it</code> when you're done.</li><li>Check its verification table against your own records before you send anything.</li></ol>
      </section>
    </div>
    <div class="out-r">
      <div class="tabs" role="tablist">
        <button role="tab" aria-selected="${s.tab === 'prompt'}" class="${s.tab === 'prompt' ? 'on' : ''}" data-a="tab" data-v="prompt">${icon('wand')}Prompt for an AI</button>
        <button role="tab" aria-selected="${s.tab === 'checklist'}" class="${s.tab === 'checklist' ? 'on' : ''}" data-a="tab" data-v="checklist">${icon('list')}Checklist</button>
      </div>
      <div class="${s.tab === 'prompt' ? '' : 'hide'}">
        <div id="prompt-view" class="rr-block">${promptViewHTML(s)}</div>
      </div>
      <div class="${s.tab === 'checklist' ? '' : 'hide'}">
        <div class="pbar"><button class="btn primary" data-a="copy" data-v="checklist">${icon('copy')}<span>Copy checklist</span></button></div>
        <div class="checklist">${check}</div>
      </div>
    </div>
  </div>
  <details class="srcbox"><summary>${icon('info')}Sources and credits</summary>
    <h3>Research behind the suggestions</h3><ul>${Object.keys(SOURCES).map(k => `<li><b>${k}</b> ${esc(SOURCES[k])}</li>`).join('')}</ul>
    <h3>Built on open-source work</h3><ul class="credits">${CREDITS.map(c => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a> (${esc(c.license)}): ${esc(c.used)}</li>`).join('')}</ul>
  </details>`;
}

export function screenHTML(s: State, prompt: () => string) {
  const st = STEPS[s.step];
  switch (st.id) {
    case 'role': return roleHTML(s);
    case 'you': return youHTML(s);
    case 'stack': case 'tools': return stackHTML(s, st.id);
    case 'comm': return commHTML(s);
    case 'look': return lookHTML(s);
    case 'out': return outHTML(s, prompt());
    default: return blueprintHTML(s, st);
  }
}


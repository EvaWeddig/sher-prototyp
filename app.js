'use strict';
/* =========================================================
   SHER – Frauen & Finanzen · Prototyp V2.1
   Responsive Website + installierbare Web-App
   Inhalte: data.json · Navigation über #/route
   ========================================================= */

/* ---------- Helfer ---------- */
const $ = (s, el = document) => el.querySelector(s);
const main = $('#main');
const KEY = 'sher-prototyp-v2';
const fmt = n => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(Math.round(n));
const eur = n => fmt(n) + ' €';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const em = s => String(s ?? '').replace(/\*(.+?)\*/g, '<em>$1</em>');   // *Wort* → kursiv
const ic = (d, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const I = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  learn: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v14H6.5A2.5 2.5 0 0 0 4 19.5zm0 0A2.5 2.5 0 0 0 6.5 22H20"/>',
  plan: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
  account: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>',
  academy: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8h.01"/>'
};

/* Ella: abstrakte Form (Koralle, Schwarz, Creme) */
const ELLA = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M34 4c13.5 0 25 9.5 25.6 23.4C60.3 43 49.6 58.6 33.5 59.5 17.8 60.4 4.6 49.5 4.4 33.6 4.2 17.4 19 4 34 4z" fill="#EF5A5F"/>
  <circle cx="24" cy="39" r="14.5" fill="#141414"/>
  <circle cx="42.5" cy="21.5" r="7" fill="#F4F2EE"/>
</svg>`;

/* ---------- Zustand (lokal im Browser gespeichert) ---------- */
const defaults = () => ({
  name: '', onboarded: false, step: 0, answers: {}, goals: [],
  xp: 0, done: [], planId: null, confidence: null, monthly: 50, years: 20,
  acc: { step: 0, partner: null, form: {}, day: '1', identType: 'video' },
  courses: {}, disclaimerSeen: false
});
let S = defaults();
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved) S = { ...defaults(), ...saved, acc: { ...defaults().acc, ...(saved.acc || {}) } };
} catch (e) { /* ignore */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };

let DATA = null;        // Inhalte aus data.json
let L = null;           // aktuelle Lektion
let AF = 'all';         // Akademie-Filter
let installEvt = null;  // Install-Prompt (Android/Chrome)
let lastY = 0;          // für das Ein-/Ausblenden der Navigation

/* ---------- Daten-Helfer ---------- */
const Q = id => DATA.questions.find(q => q.id === id);
const opt = id => (Q(id).options || []).find(o => o.value === S.answers[id]);
const optShort = id => opt(id)?.short || opt(id)?.label || '–';
const goals = () => (S.goals && S.goals.length) ? S.goals : (S.answers.goal ? [S.answers.goal] : []);
const goalsShort = () => goals().map(v => Q('goal').options.find(o => o.value === v)?.short).filter(Boolean).join(', ') || '–';
const profileType = () => {
  if (S.answers.horizon === 'kurz') return 'sicher';
  const sc = (opt('horizon')?.score || 0) + (opt('feeling')?.score || 0);
  return sc <= 1 ? 'sicher' : sc <= 3 ? 'ausgewogen' : 'wachstum';
};
const P = () => DATA.profiles[profileType()];
const needsBuffer = () => S.answers.buffer !== 'ja';
const planById = id => DATA.plans.find(p => p.id === id);
const units = () => {
  const u = [...DATA.units];
  const extra = goals().map(g => DATA.goalUnits[g]).filter(Boolean).map(g => ({ ...g, personal: true }));
  u.splice(1, 0, ...extra);
  return u;
};
const allLessons = () => units().flatMap(u => u.lessons);
const lessonState = id => {
  if (S.done.includes(id)) return 'done';
  const all = allLessons();
  const idx = all.findIndex(l => l.id === id);
  return all.slice(0, idx).every(l => S.done.includes(l.id)) ? 'open' : 'locked';
};
const fv = (m, r, n) => { const i = r / 100 / 12; return i ? m * ((1 + i) ** n - 1) / i : m * n; };
const nextExec = day => {
  const now = new Date();
  let t = new Date(now.getFullYear(), now.getMonth(), +day);
  if (t <= now) t = new Date(now.getFullYear(), now.getMonth() + 1, +day);
  return t.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
};
const rangeHint = v => v <= 20 ? 'Jeder Euro zählt. Klein anfangen ist der beste Anfang.'
  : v <= 100 ? 'Ein richtig guter Start – damit baust du Schritt für Schritt etwas auf.'
  : v <= 300 ? 'Damit lässt sich über die Jahre spürbar etwas aufbauen.'
  : 'Stark! Achte darauf, dass dein Alltag trotzdem entspannt bleibt.';

const IMG = k => DATA.images[k];
const photo = (k, eager = false) => `<figure class="photo"><img src="${IMG(k).src}" alt="${esc(IMG(k).alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}></figure>`;
const buddy = t => `<div class="buddy"><span class="buddy-av">${ELLA}</span><p class="buddy-msg"><b>Ella</b>${t}</p></div>`;
const ellaAsks = (q, hint) => `<div class="ella-q">
  <span class="buddy-av">${ELLA}</span>
  <div class="ella-bubble"><b>Ella</b><h1 class="ella-question">${em(q)}</h1>${hint ? `<p class="ella-hint">${hint}</p>` : ''}</div>
</div>`;
const radio = (state, square = false) => `<span class="radio ${square ? 'square' : ''}" aria-hidden="true">${state ? ic(I.check, 16) : ''}</span>`;

/* ---------- Router ---------- */
const VIEWS = { home, onboarding, learn, plan, account, academy, about, gate, lesson: lessonView };
const NEEDS_PROFILE = ['learn', 'plan', 'account', 'academy'];
const currentRoute = () => location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';

function resolve() {
  let r = currentRoute();
  if (!VIEWS[r]) r = 'home';
  if (NEEDS_PROFILE.includes(r) && !S.onboarded) r = 'gate';
  if (r === 'lesson' && !L) r = S.onboarded ? 'learn' : 'gate';
  return r;
}
function render() {
  if (!DATA) return;
  const r = resolve();
  closeSheet();
  document.body.dataset.route = r;
  document.body.classList.toggle('is-onboarded', !!S.onboarded);
  VIEWS[r]();
  renderNav(r);
  renderFooter();
  window.scrollTo(0, 0);
  lastY = 0;
  document.body.classList.remove('nav-hidden');
  if (!S.disclaimerSeen) openSheet(disclaimerSheet());
}
function go(r) { const h = '#/' + r; if (location.hash === h) render(); else location.hash = h; }
window.addEventListener('hashchange', render);

/* ---------- Navigation & Footer ---------- */
const NAV = [['home', 'Home'], ['learn', 'Your Area'], ['plan', 'Plan'], ['account', 'Konto'], ['academy', 'Akademie'], ['about', 'About SHER']];
const TABS = [['home', 'Home'], ['learn', 'Lernen'], ['plan', 'Plan'], ['account', 'Konto'], ['academy', 'Akademie']];

/* Vor dem Onboarding nur Home & About – danach alles */
const navItems = () => S.onboarded ? NAV : NAV.filter(([k]) => k === 'home' || k === 'about');

function renderNav(r) {
  const act = r === 'lesson' ? 'learn' : r;
  const cur = k => k === act ? 'aria-current="page"' : '';
  // Handy: oben nur das Logo (Links haben die Klasse "desk"), Navigation unten über die Tabbar
  $('#topnav').innerHTML = `<a class="logo" href="#/home" aria-label="SHER – zur Startseite">SHER</a>` +
    navItems().map(([k, l]) => `<a href="#/${k}" class="desk ${k === act ? 'active' : ''}" ${cur(k)}>${l}</a>`).join('');
  $('#tabbar').innerHTML = TABS.map(([k, l]) => `<a href="#/${k}" class="${k === act ? 'active' : ''}" ${cur(k)}>${ic(I[k])}<span>${l}</span></a>`).join('');
}

function renderFooter() {
  const credits = Object.values(DATA.images).map(i => `<a href="${i.link}" target="_blank" rel="noopener">${esc(i.credit)}</a>`).join(', ');
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('#footer').innerHTML = `<div class="wrap footer-inner">
    <div><span class="logo">SHER</span><p class="muted">Frauen & Finanzen · <span class="hand sm">Think bigger.</span></p></div>
    <nav class="footer-links" aria-label="Footer">
      ${navItems().map(([k, l]) => `<a href="#/${k}">${l}</a>`).join('')}
      <button class="link-btn" data-act="showDisclaimer">Hinweis zum Prototyp</button>
      ${standalone ? '' : '<button class="link-btn" data-act="install">App installieren</button>'}
    </nav>
    <div class="footer-bottom">
      <p class="fine">Prototyp · Keine Anlageberatung. Alle Inhalte dienen der Finanzbildung.</p>
      <p class="fine">Fotos: ${credits} via <a href="https://unsplash.com" target="_blank" rel="noopener">Unsplash</a></p>
    </div>
  </div>`;
}

/* Pille auf dem Handy: beim Runterscrollen aus-, beim Hochscrollen einblenden */
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  if (Math.abs(y - lastY) < 6) return;
  document.body.classList.toggle('nav-hidden', y > lastY && y > 80);
  lastY = y;
}, { passive: true });

/* ---------- Dialog & Toast ---------- */
function openSheet(html) {
  const sh = $('#sheet');
  sh.innerHTML = `<div class="sheet-grip"></div><button class="icon-btn sheet-close" data-act="close" aria-label="Schließen">${ic(I.close, 18)}</button>${html}`;
  document.body.classList.add('sheet-open');
  sh.scrollTop = 0;
}
function closeSheet() { document.body.classList.remove('sheet-open'); }
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

function disclaimerSheet() {
  return `<span class="disclaimer-mark">${ELLA}</span>
    <p class="eyebrow">Hinweis</p>
    <h2 class="h2">Willkommen bei <em>SHER</em></h2>
    <p class="muted">Schön, dass du unseren <strong style="color:var(--ink)">Prototyp</strong> testest. Bevor du loslegst, kurz das Wichtigste:</p>
    <ul class="ticks" style="margin-top:16px">
      <li>Keine Anlage-, Steuer- oder Rechtsberatung. Alle Inhalte dienen nur der Information und Finanzbildung.</li>
      <li>Vorschläge und Renditen sind Beispiele – keine persönlichen Empfehlungen und keine Garantie.</li>
      <li>Partner, Käufe und Kontoeröffnung sind simuliert. Es fließt kein Geld und es werden keine Daten übertragen.</li>
      <li>Deine Eingaben bleiben nur in deinem Browser gespeichert.</li>
    </ul>
    <div class="sheet-actions"><button class="btn" data-act="acceptDisclaimer">Verstanden – los geht's</button></div>`;
}

/* =========================================================
   HOME: Landing (vor Onboarding) oder Dashboard
   ========================================================= */
function home() { S.onboarded ? dashboard() : landing(); }

function landing() {
  main.innerHTML = `
  <section class="hero">
    <img class="hero-img" src="${IMG('hero').src}" alt="${esc(IMG('hero').alt)}" fetchpriority="high">
    <div class="hero-inner">
      <p class="eyebrow">Frauen & Finanzen</p>
      <h1 class="h-display">Financially<br><em>independent.</em></h1>
      <p class="lead">Think bigger. Lerne Geld so zu verstehen, dass es für dich arbeitet – nicht umgekehrt.</p>
      <button class="btn" data-act="startOnb">Starte dein Onboarding →</button>
    </div>
  </section>

  <section class="section wrap">
    <p class="eyebrow">So funktioniert SHER</p>
    <h2 class="h1">Vom ersten Gedanken<br>bis zum <em>eigenen</em> Depot.</h2>
    <ol class="steps">${DATA.landing.steps.map((s, i) => `
      <li><span class="num">0${i + 1}</span><h3 class="h3">${s.title}</h3><p class="muted">${s.text}</p></li>`).join('')}
    </ol>
  </section>

  <section class="section wrap split" style="padding-top:0">
    ${photo('portrait')}
    <div class="stack">
      <p class="eyebrow" style="margin:0">Deine Begleiterin</p>
      <h2 class="h1" style="margin:0">Ella ist an deiner <em>Seite.</em></h2>
      <p class="lead muted">Kein Fachchinesisch, kein Druck. Ella erklärt, ermutigt und fängt Unsicherheiten auf – bis du eine Entscheidung triffst, mit der du dich wirklich wohlfühlst.</p>
      ${DATA.buddy.landing.map(buddy).join('')}
    </div>
  </section>

  <section class="band">
    <div class="wrap band-inner">
      <span class="hand">Think bigger.</span>
      <p>6 Fragen, 2 Minuten – und du hast deinen persönlichen Lernpfad.</p>
      <button class="btn" data-act="startOnb">Jetzt starten →</button>
    </div>
  </section>`;
}

function dashboard() {
  const p = P(), lessons = allLessons(), doneN = lessons.filter(l => S.done.includes(l.id)).length;
  const steps = [
    { label: 'Onboarding', sub: 'Dein Profil ist erstellt', done: true },
    { label: 'Grundlagen lernen', sub: `${doneN}/${lessons.length} Lektionen`, done: doneN >= lessons.length, route: 'learn' },
    { label: 'Plan wählen', sub: S.planId ? planById(S.planId).name : 'Passende Optionen vergleichen', done: !!S.planId, route: 'plan' },
    { label: 'Konto eröffnen', sub: 'Direkt beim Partner', done: S.acc.step >= 4, route: 'account' },
    { label: 'Akademie', sub: 'Live-Calls & Videopakete', done: Object.values(S.courses).includes('unlocked'), route: 'academy' }
  ];
  const next = steps.find(s => !s.done);

  main.innerHTML = `<section class="page wrap">
    <header class="page-head">
      <p class="eyebrow">Hallo${S.name ? ' ' + esc(S.name) : ''}</p>
      <h1 class="h1">Schön, dass du <em>da</em> bist.</h1>
      <span class="hand">Think bigger.</span>
    </header>
    ${buddy(DATA.buddy.home[profileType()])}
    <div class="dash">
      <article class="card dark profile">
        <p class="eyebrow">Dein Profil</p>
        <h2 class="h2">${p.title}</h2>
        <p class="muted">${p.text}</p>
        <dl class="facts">
          <div><dt>${goals().length > 1 ? 'Ziele' : 'Ziel'}</dt><dd>${goalsShort()}</dd></div>
          <div><dt>Monatlich</dt><dd>${eur(S.monthly)}</dd></div>
          <div><dt>Horizont</dt><dd>${optShort('horizon')}</dd></div>
        </dl>
        <p style="margin-top:16px"><button class="link-btn" data-act="editGoals">Ziele anpassen oder hinzufügen</button></p>
        ${needsBuffer() ? '<div class="note on-dark">Tipp: Baue parallel deinen Notgroschen auf. Er gibt dir die Ruhe, investiert zu bleiben.</div>' : ''}
      </article>
      <div>
        <h2 class="label">Dein Weg</h2>
        <ol class="journey">${steps.map((s, i) => {
          const inner = `<span class="dot">${s.done ? ic(I.check, 16) : i + 1}</span><div><strong>${s.label}</strong><small>${esc(s.sub)}</small></div>`;
          return `<li class="${s.done ? 'done' : ''} ${s === next ? 'current' : ''}">${s.route ? `<a href="#/${s.route}">${inner}</a>` : `<div class="row">${inner}</div>`}</li>`;
        }).join('')}</ol>
        ${next ? `<div class="btn-row"><a class="btn" href="#/${next.route}">Weiter: ${next.label} →</a></div>` : ''}
      </div>
    </div>
    <p style="margin-top:48px"><button class="link-btn" data-act="reset">Onboarding neu starten</button></p>
  </section>`;
}

function gate() {
  main.innerHTML = `<section class="page wrap narrow center">
    <p class="eyebrow">Nur noch ein Schritt</p>
    <h1 class="h1">Erst lernen wir uns <em>kennen.</em></h1>
    <p class="lead muted" style="max-width:560px;margin:0 auto 36px">Beantworte 6 kurze Fragen. Danach erstellen wir deinen persönlichen Lernpfad und passende Vorschläge.</p>
    <button class="btn" data-act="startOnb">Starte dein Onboarding →</button>
  </section>`;
}

/* =========================================================
   1 · ONBOARDING – Ella stellt die Fragen
   ========================================================= */
function onboarding() {
  const qs = DATA.questions, total = qs.length, st = Math.min(S.step, total);
  let title, hint, body, extra = '', disabled = false;

  if (st === 0) {
    title = DATA.nameStep.title; hint = DATA.nameStep.hint;
    body = `<label class="field"><span>Dein Vorname (optional)</span>
      <input id="nameInput" type="text" placeholder="z. B. Lena" value="${esc(S.name)}" autocomplete="given-name" maxlength="30"></label>`;
  } else {
    const q = qs[st - 1];
    let a = S.answers[q.id];
    title = q.title; hint = q.hint;
    if (q.type === 'range') {
      if (a == null || a < q.min) { a = q.default; S.answers[q.id] = a; save(); }
      body = `<div class="range-box">
        <div class="range-value"><span id="rv">${a}</span> ${q.unit}</div>
        <input type="range" min="${q.min}" max="${q.max}" step="${q.step}" value="${a}" data-input="range" data-arg="${q.id}" aria-label="Monatlicher Betrag in Euro">
        <div class="range-scale"><span>${q.min} €</span><span>${q.max} €</span></div>
        <p class="range-hint" id="rvHint">${rangeHint(a)}</p>
      </div>`;
    } else {
      disabled = a == null;
      body = `<div class="choices two" role="radiogroup">${q.options.map(o => `
        <button class="choice ${a === o.value ? 'selected' : ''}" data-act="answer" data-arg="${o.value}" role="radio" aria-checked="${a === o.value}">
          <span><strong>${o.label}</strong>${o.sub ? `<span class="sub">${o.sub}</span>` : ''}</span>${radio(a === o.value)}
        </button>`).join('')}</div>`;
    }
    if (q.note) extra = `<p class="info">${ic(I.info, 20)}<span>${q.note}</span></p>`;
  }

  main.innerHTML = `<section class="onb wrap">
    <div class="bar">
      <button class="back" data-act="qback">← Zurück</button>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${st}"><span style="width:${st / total * 100}%"></span></div>
      <span class="count">${st === 0 ? 'Start' : `${st} / ${total}`}</span>
    </div>
    <p class="eyebrow">Onboarding</p>
    ${ellaAsks(title, hint)}
    ${body}
    ${extra}
    <div class="onb-cta"><button class="btn" data-act="qnext" ${disabled ? 'disabled' : ''}>${st === total ? 'Mein Profil ansehen' : st === 0 ? 'Los geht\'s' : 'Weiter'} →</button></div>
  </section>`;
}

function goalsSheet() {
  const sel = goals();
  return `<p class="eyebrow">Deine Ziele</p>
    <h2 class="h2">Was ist dir <em>wichtig?</em></h2>
    <p class="muted">Wähle ein oder mehrere Ziele. Für jedes Ziel ergänzen wir deinen Lernpfad um passende Lektionen.</p>
    <div class="choices" style="margin-top:24px">${Q('goal').options.map(o => {
      const on = sel.includes(o.value);
      return `<button class="choice ${on ? 'selected' : ''}" data-act="toggleGoal" data-arg="${o.value}" aria-pressed="${on}">
        <span><strong>${o.label}</strong><span class="sub">${o.sub}</span></span>${radio(on, true)}</button>`;
    }).join('')}</div>
    <div class="sheet-actions"><button class="btn" data-act="saveGoals">Speichern</button></div>`;
}

/* =========================================================
   2 · LERNPFAD
   ========================================================= */
function learn() {
  const all = allLessons(), doneN = all.filter(l => S.done.includes(l.id)).length;
  const levels = ['Entdeckerin', 'Einsteigerin', 'Wissende', 'Kennerin', 'Expertin'];
  const lvl = Math.min(Math.floor(S.xp / 40), levels.length - 1);

  main.innerHTML = `<section class="page wrap narrow">
    <header class="learn-head">
      <p class="eyebrow">Your Area</p>
      <h1 class="h1">Dein Lernpfad</h1>
      <button class="link-btn" data-act="editGoals">Ziele anpassen oder hinzufügen</button>
    </header>
    <div class="stats">
      <div><strong>${S.xp}</strong><span>XP</span></div>
      <div><strong>${doneN}/${all.length}</strong><span>Lektionen</span></div>
      <div><strong>${levels[lvl]}</strong><span>Level ${lvl + 1}</span></div>
    </div>
    ${buddy(DATA.buddy.learn)}
    ${units().map(u => `
      <div class="unit ${u.personal ? 'personal' : ''}">
        <div class="unit-head">
          <p class="eyebrow">${u.personal ? 'Für dein Ziel' : u.kicker}</p>
          <h2 class="h2">${u.title}</h2>
          <p class="muted">${u.text}</p>
        </div>
        <div class="path">${u.lessons.map((l, i) => {
          const st = lessonState(l.id);
          const icon = st === 'done' ? ic(I.check, 34) : st === 'locked' ? ic(I.lock, 30) : ic(I.star, 34);
          return `<div class="node pos${i % 4} ${st}">
            <button class="node-btn" data-act="lesson" data-arg="${l.id}" ${st === 'locked' ? 'disabled' : ''} aria-label="${esc(l.title)}${st === 'locked' ? ' (gesperrt)' : st === 'done' ? ' (abgeschlossen)' : ''}">${icon}</button>
            <span class="node-label">${l.title}<small>${l.minutes} Min</small></span>
          </div>`;
        }).join('')}</div>
      </div>`).join('')}
    ${doneN === all.length ? `<div class="card center" style="margin-top:56px">
      <h2 class="h2">Alle Lektionen <em>geschafft!</em></h2>
      <p class="muted" style="margin-bottom:24px">Du bist bereit für den nächsten Schritt.</p>
      <a class="btn" href="#/plan">Zu deinen Vorschlägen →</a></div>` : ''}
    <p class="center" style="margin-top:48px"><button class="link-btn" data-act="reset">Onboarding neu starten</button></p>
  </section>`;
}

function openLesson(id) {
  const l = allLessons().find(x => x.id === id);
  if (!l) return;
  L = { l, step: 0, picked: null, gain: 0 };
  go('lesson');
}

function lessonView() {
  const { l, step } = L, n = l.cards.length, total = n + 1;
  let body, cta;

  if (step < n) {
    const c = l.cards[step];
    body = `<div class="lesson-card">
      <p class="eyebrow">${esc(l.title)} · ${step + 1} von ${n}</p>
      <h1 class="h1 lesson-title">${c.title}</h1>
      <p class="lead">${c.text}</p>
      ${c.fact ? `<div class="fact"><strong>${c.fact.value}</strong><span>${c.fact.label}</span></div>` : ''}
    </div>`;
    cta = `<button class="btn" data-act="lnext">Weiter →</button>`;
  } else if (step === n) {
    const q = l.quiz, answered = L.picked != null, ok = L.picked === q.correct;
    body = `<div class="lesson-card">
      <p class="eyebrow">Kurzer Check</p>
      ${ellaAsks(q.q)}
      <div class="choices">${q.options.map((o, i) => {
        let cls = '';
        if (answered && i === q.correct) cls = 'right';
        else if (answered && i === L.picked) cls = 'wrong';
        return `<button class="choice ${cls}" data-act="pick" data-arg="${i}" ${answered ? 'disabled' : ''}><span><strong>${o}</strong></span>${radio(cls === 'right')}</button>`;
      }).join('')}</div>
      ${answered ? `<div class="feedback ${ok ? 'ok' : 'nok'}" role="status"><strong>${ok ? 'Genau richtig. ' : 'Fast – kein Problem. '}</strong>${q.explain}</div>` : ''}
    </div>`;
    cta = `<button class="btn" data-act="lnext" ${answered ? '' : 'disabled'}>Lektion abschließen →</button>`;
  } else {
    const msgs = DATA.buddy.lessonDone;
    body = `<div class="done-screen">
      <div class="xp">+${L.gain}</div>
      <h1 class="h1 lesson-title">Lektion <em>geschafft!</em></h1>
      <p class="muted">${L.gain ? 'XP gesammelt. ' : ''}Du hast jetzt ${S.xp} XP.</p>
      ${buddy(msgs[Math.floor(Math.random() * msgs.length)])}
    </div>`;
    cta = `<div class="center"><button class="btn" data-act="lclose">Zurück zum Lernpfad →</button></div>`;
  }

  main.innerHTML = `<section class="lesson wrap">
    <div class="bar">
      <button class="icon-btn" data-act="lclose" aria-label="Lektion schließen">${ic(I.close, 20)}</button>
      <div class="progress"><span style="width:${Math.min(step, total) / total * 100}%"></span></div>
      <span class="count">${Math.min(step + 1, total)} / ${total}</span>
    </div>
    ${body}
    <div class="lesson-cta">${cta}</div>
  </section>`;
}

/* =========================================================
   3 · VORSCHLÄGE / PLÄNE
   ========================================================= */
const sortedPlans = () => {
  const t = profileType();
  return [...DATA.plans].sort((a, b) => b.fit.includes(t) - a.fit.includes(t));
};

function planCard(pl) {
  const fit = pl.fit.includes(profileType()), sel = S.planId === pl.id;
  const n = S.years * 12, paid = S.monthly * n;
  const [lo, mid, hi] = pl.returns.map(r => fv(S.monthly, r, n));
  return `<article class="card plan ${sel ? 'selected' : ''}">
    <div class="plan-head">
      <div><h3 class="h3">${pl.name}</h3><p class="muted">${pl.tag}</p></div>
      ${fit ? '<span class="badge">Passt zu dir</span>' : ''}
    </div>
    <div class="alloc">${pl.allocation.map(a => `<span style="width:${a.pct}%;background:${a.color}"></span>`).join('')}</div>
    <ul class="legend">${pl.allocation.map(a => `<li><i style="background:${a.color}"></i>${a.pct} % ${a.label}</li>`).join('')}</ul>
    <div class="risk"><span>Schwankung</span>${[1, 2, 3].map(i => `<b class="${i <= pl.risk ? 'on' : ''}"></b>`).join('')}<em>${['', 'gering', 'mittel', 'höher'][pl.risk]}</em></div>
    <div class="proj">
      <div><small>Eingezahlt in ${S.years} J.</small><strong>${eur(paid)}</strong></div>
      <div><small>Mögliches Ergebnis*</small><strong class="accent">${eur(mid)}</strong></div>
    </div>
    <details>
      <summary>Details & Szenarien</summary>
      <div class="details-body">
        <div class="scen">
          <div><small>vorsichtig · ${pl.returns[0]} %</small><b>${eur(lo)}</b></div>
          <div><small>mittel · ${pl.returns[1]} %</small><b>${eur(mid)}</b></div>
          <div><small>gut · ${pl.returns[2]} %</small><b>${eur(hi)}</b></div>
        </div>
        <p><strong>Passt gut, wenn …</strong></p>
        <ul class="ticks">${pl.pros.map(x => `<li>${x}</li>`).join('')}</ul>
        <p><strong>Bedenke</strong></p>
        <ul class="dashes">${pl.cons.map(x => `<li>${x}</li>`).join('')}</ul>
      </div>
    </details>
    <button class="btn ${sel ? 'dark' : ''} block" data-act="choose" data-arg="${pl.id}">${sel ? 'Ausgewählt ✓' : 'Diesen Plan wählen'}</button>
  </article>`;
}
function renderPlans() { const el = $('#plans'); if (el) el.innerHTML = sortedPlans().map(planCard).join(''); }

function plan() {
  main.innerHTML = `<section class="page wrap">
    <header class="page-head">
      <p class="eyebrow">Dein Vorschlag</p>
      <h1 class="h1">Optionen, die zu <em>dir</em> passen.</h1>
      <p class="lead muted">Basierend auf deinem Profil „${P().title}“. Du entscheidest – wir erklären.</p>
    </header>
    <div class="stack">
      ${buddy(DATA.buddy.plan)}
      ${S.answers.horizon === 'kurz' ? '<div class="note">Du brauchst das Geld in weniger als 3 Jahren. Dafür sind Tagesgeld oder Festgeld oft besser geeignet als ETFs. Investiere nur, was du länger entbehren kannst.</div>' : ''}
      ${needsBuffer() ? '<div class="note neutral">Erst der Notgroschen, dann investieren: Lege parallel einen Teil auf ein Tagesgeldkonto, bis du ca. 3 Netto-Monatsgehälter hast.</div>' : ''}
      <div class="card calc">
        <div class="calc-row"><label for="m">Monatliche Sparrate</label><strong id="mv">${eur(S.monthly)}</strong></div>
        <input id="m" type="range" min="5" max="1000" step="5" value="${S.monthly}" data-input="monthly">
        <p class="muted" style="margin-top:8px">Anlagedauer</p>
        <div class="seg">${[5, 10, 20, 30].map(y => `<button class="${y === S.years ? 'active' : ''}" data-act="years" data-arg="${y}">${y} Jahre</button>`).join('')}</div>
      </div>
      <div class="plans" id="plans"></div>
      <div><button class="btn outline" data-act="worries">Ich bin noch unsicher</button></div>
      <p class="fine">* Beispielrechnungen mit angenommenen jährlichen Renditen nach Kosten, vor Steuern. Vergangene Entwicklungen sind keine Garantie für die Zukunft. Keine Anlageberatung.</p>
    </div>
  </section>`;
  renderPlans();
}

function confSheet(id) {
  const pl = planById(id);
  const labels = ['Sehr unsicher', 'Eher unsicher', 'Neutral', 'Eher sicher', 'Sehr sicher'];
  return `<p class="eyebrow">Kurzer Check-in</p>
    <h2 class="h2">Wie sicher fühlst du dich mit <em>„${pl.name}“</em>?</h2>
    <p class="muted">Es gibt kein Richtig oder Falsch. Unser Ziel: eine Entscheidung, mit der du dich wirklich wohlfühlst.</p>
    <div class="scale">${labels.map((l, i) => `<button data-act="conf" data-arg="${id}" data-n="${i + 1}"><b>${i + 1}</b><small>${l}</small></button>`).join('')}</div>
    <div id="confOut"></div>`;
}

function worriesSheet() {
  return `<p class="eyebrow">Ehrliche Antworten</p>
    <h2 class="h2">Unsicherheit ist ein <em>gutes</em> Zeichen.</h2>
    <p class="muted">Sie zeigt, dass du verantwortungsvoll entscheidest. Hier sind die häufigsten Fragen.</p>
    <div class="faq">${DATA.worries.map(w => `<details><summary>${w.q}</summary><p>${w.a}</p></details>`).join('')}</div>
    <div class="sheet-actions">
      <button class="btn" data-act="close">Danke, Ella</button>
      <button class="btn soft" data-act="toAcademy">Lieber persönlich fragen: Live-Calls</button>
    </div>`;
}

/* =========================================================
   4 · KONTO ERÖFFNEN (Connector-Vorschau)
   ========================================================= */
function account() {
  const pl = planById(S.planId);
  const head = `<header class="page-head"><p class="eyebrow">Konto eröffnen</p><h1 class="h1">Vom Plan zum <em>eigenen</em> Depot.</h1>`;

  if (!pl) {
    main.innerHTML = `<section class="page wrap narrow">${head}
      <p class="lead muted">Wähle zuerst einen Plan, der zu dir passt. Danach führen wir dich hier Schritt für Schritt durch die Kontoeröffnung.</p></header>
      ${buddy(DATA.buddy.noPlan)}
      <div class="btn-row"><a class="btn" href="#/plan">Zu deinen Vorschlägen →</a></div>
    </section>`;
    return;
  }

  const st = S.acc.step;
  const partner = DATA.partners.find(p => p.id === S.acc.partner);

  if (st >= 4) {
    main.innerHTML = `<section class="page wrap"><div class="success">
      <div class="stack">
        <p class="eyebrow" style="margin:0">Geschafft</p>
        <h1 class="h1" style="margin:0">Herzlichen <em>Glückwunsch</em>${S.name ? ', ' + esc(S.name) : ''}!</h1>
        <p class="lead muted">Dein Sparplan „${pl.name}“ über ${eur(S.monthly)} startet am ${nextExec(S.acc.day)} bei ${partner ? partner.name : 'deinem Partner'}.</p>
        ${buddy(DATA.buddy.accountDone)}
        <div class="btn-row"><a class="btn" href="#/academy">Weiterlernen in der Akademie →</a><a class="btn soft" href="#/home">Zur Übersicht</a></div>
      </div>
      ${photo('portrait')}
    </div></section>`;
    return;
  }

  const steps = ['Anbieter', 'Daten', 'Identität', 'Sparplan'];
  const stepper = `<ol class="stepper">${steps.map((s, i) => `<li class="${i < st ? 'done' : i === st ? 'active' : ''}">${s}</li>`).join('')}</ol>`;
  let body = '', cta = '';

  if (st === 0) {
    body = `<div><span class="tag">Connector-Vorschau</span>
      <p class="lead">Dein Plan: <strong>${pl.name}</strong> · ${eur(S.monthly)}/Monat. Wähle, wo du dein Depot eröffnen möchtest.</p>
      <div class="partners">${DATA.partners.map(p => `
        <div class="card partner ${S.acc.partner === p.id ? 'selected' : ''}" data-act="partner" data-arg="${p.id}" role="button" tabindex="0" aria-pressed="${S.acc.partner === p.id}">
          <div class="partner-top"><span class="logo-tile" style="background:${p.color}">${p.initial}</span>
            <div><strong>${p.name}</strong><p class="muted">${p.desc}</p></div></div>
          <ul>${p.features.map(f => `<li>${f}</li>`).join('')}</ul>
        </div>`).join('')}</div></div>
      <p class="fine">Später läuft die Kontoeröffnung über eine sichere Schnittstelle direkt beim Partner. SHER erhält keine Zugangsdaten.</p>`;
    cta = `<button class="btn" data-act="accNext" ${S.acc.partner ? '' : 'disabled'}>Weiter →</button>`;
  }

  if (st === 1) {
    const f = S.acc.form;
    body = `<div><h2 class="h2">Deine <em>Angaben</em></h2>
      <p class="muted">Im Prototyp werden diese Daten nicht übertragen. Sie bleiben in deinem Browser.</p></div>
      <form id="accForm" class="form" onsubmit="return false">
        <label class="field"><span>Vorname</span><input name="first" required autocomplete="given-name" value="${esc(f.first || S.name)}"></label>
        <label class="field"><span>Nachname</span><input name="last" required autocomplete="family-name" value="${esc(f.last)}"></label>
        <label class="field"><span>E-Mail</span><input name="email" type="email" required autocomplete="email" value="${esc(f.email)}"></label>
        <label class="field"><span>Geburtsdatum</span><input name="birth" type="date" required value="${esc(f.birth)}"></label>
        <label class="check full"><input type="checkbox" name="tax" required ${f.tax ? 'checked' : ''}><span>Ich bin ausschließlich in Deutschland steuerpflichtig.</span></label>
      </form>`;
    cta = `<button class="btn" data-act="accNext">Weiter →</button><button class="btn soft" data-act="accBack">Zurück</button>`;
  }

  if (st === 2) {
    const t = S.acc.identType;
    body = `<div><h2 class="h2">Identität <em>bestätigen</em></h2>
      <p class="muted">Gesetzlich vorgeschrieben und in wenigen Minuten erledigt. Halte deinen Ausweis bereit.</p></div>
      <div class="choices two" style="margin-top:0">
        <button class="choice ${t === 'video' ? 'selected' : ''}" data-act="identType" data-arg="video"><span><strong>Video-Ident</strong><span class="sub">ca. 5 Min per Videochat</span></span>${radio(t === 'video')}</button>
        <button class="choice ${t === 'eid' ? 'selected' : ''}" data-act="identType" data-arg="eid"><span><strong>Online-Ausweis</strong><span class="sub">eID per Smartphone</span></span>${radio(t === 'eid')}</button>
      </div>
      ${buddy('Viele finden diesen Schritt aufregend. Keine Sorge – du wirst durch jede Frage geführt.')}`;
    cta = `<button class="btn" data-act="ident">Identifizierung starten (Demo) →</button><button class="btn soft" data-act="accBack">Zurück</button>`;
  }

  if (st === 3) {
    body = `<div><h2 class="h2">Sparplan <em>einrichten</em></h2></div>
      <div class="card"><ul class="summary">
        <li><span>Anbieter</span><strong>${partner.name}</strong></li>
        <li><span>Plan</span><strong>${pl.name}</strong></li>
        ${pl.allocation.map(a => `<li><span>${a.label}</span><strong>${eur(S.monthly * a.pct / 100)}</strong></li>`).join('')}
        <li><span>Gesamt pro Monat</span><strong class="accent">${eur(S.monthly)}</strong></li>
      </ul></div>
      <div><p class="label" style="margin-bottom:8px">Ausführung am</p>
        <div class="seg two" style="max-width:420px">${['1', '15'].map(d => `<button class="${S.acc.day === d ? 'active' : ''}" data-act="day" data-arg="${d}">${d}. des Monats</button>`).join('')}</div></div>
      <p class="muted">Erste Ausführung: <strong style="color:var(--ink)">${nextExec(S.acc.day)}</strong>. Du kannst den Sparplan jederzeit ändern oder pausieren.</p>
      <label class="check"><input type="checkbox" id="costs"><span>Ich habe die Kosteninformationen gelesen (Demo).</span></label>`;
    cta = `<button class="btn" data-act="confirmPlan">Sparplan einrichten (Demo) →</button><button class="btn soft" data-act="accBack">Zurück</button>`;
  }

  main.innerHTML = `<section class="page wrap">${head}</header>
    ${stepper}
    <div class="acc-body">${body}<div class="btn-row">${cta}</div></div>
  </section>`;
}

/* =========================================================
   5 · AKADEMIE (dunkel abgesetzt)
   ========================================================= */
const TYPE = {
  live: { label: 'Live-Call', word: 'Live' },
  paket: { label: 'Videopaket', word: 'Video' },
  workshop: { label: 'Workshop vor Ort', word: 'Vor Ort' }
};

function courseCard(c) {
  const st = S.courses[c.id], unlocked = st === 'unlocked';
  let action;
  if (c.type === 'workshop') {
    action = st === 'waitlist'
      ? `<button class="btn soft block" data-act="waitlist" data-arg="${c.id}">✓ Du stehst auf der Warteliste</button>`
      : `<button class="btn outline block" data-act="waitlist" data-arg="${c.id}">Auf die Warteliste</button>`;
  } else if (!st) {
    action = `<button class="btn block" data-act="buy" data-arg="${c.id}">Für ${c.price} € freischalten</button>`;
  } else if (st === 'purchased') {
    action = `<div class="note">Gebucht für ${c.date}. Nach dem Call werden Aufzeichnung und Materialien dauerhaft freigeschaltet.</div>
      <button class="btn block" data-act="join" data-arg="${c.id}">${ic(I.play, 16)} Zum Live-Call</button>`;
  } else {
    action = `<ul class="materials">${c.unlocks.map(u => `<li><button data-act="material">${ic(I.play, 16)}<span>${u}</span></button></li>`).join('')}</ul>`;
  }
  return `<article class="course">
    <div class="thumb t-${c.type}">
      <span class="type">${TYPE[c.type].label}</span>
      ${unlocked ? '<span class="type owned">Freigeschaltet</span>' : ''}
      <span class="thumb-word">${TYPE[c.type].word}</span>
    </div>
    <div class="course-body">
      <h3 class="h3">${c.title}</h3>
      <p class="muted">${c.host}</p>
      <p class="meta">${c.date ? c.date + ' · ' : ''}${c.duration}</p>
      ${!st || st === 'waitlist' ? `<p class="price">${c.type === 'workshop' ? 'ab ' : ''}${c.price} € <small>einmalig</small></p>` : ''}
      <div class="course-actions">${action}</div>
    </div>
  </article>`;
}

function academy() {
  const chips = [['all', 'Alle'], ['live', 'Live-Calls'], ['paket', 'Videopakete'], ['workshop', 'Workshops']];
  const rank = c => ({ unlocked: 0, purchased: 1 }[S.courses[c.id]] ?? 2);
  const items = DATA.academy.filter(c => AF === 'all' || c.type === AF).sort((a, b) => rank(a) - rank(b));

  main.innerHTML = `<div class="dark-page">
    <section class="hero sm">
      <img class="hero-img" src="${IMG('academy').src}" alt="${esc(IMG('academy').alt)}" fetchpriority="high">
      <div class="hero-inner">
        <p class="eyebrow">Akademie</p>
        <h1 class="h-display sm">Lernen von Frauen,<br><em>die es machen.</em></h1>
        <p class="lead">Live-Calls, Videopakete und bald auch Workshops vor Ort. Einmal kaufen, dauerhaft abrufen.</p>
      </div>
    </section>
    <section class="section wrap">
      <div class="chips" role="tablist">${chips.map(([k, l]) => `<button class="${AF === k ? 'active' : ''}" data-act="filter" data-arg="${k}" role="tab" aria-selected="${AF === k}">${l}</button>`).join('')}</div>
      <div class="courses">${items.map(courseCard).join('')}</div>
      <div class="how">
        <h2 class="h2">So <em>funktioniert's</em></h2>
        <ol>
          <li>Live-Call oder Videopaket einmalig kaufen</li>
          <li>Live dabei sein und deine Fragen stellen</li>
          <li>Danach: Aufzeichnung & Materialien dauerhaft freigeschaltet</li>
        </ol>
      </div>
    </section>
  </div>`;
}

function buySheet(id) {
  const c = DATA.academy.find(x => x.id === id);
  return `<p class="eyebrow">${TYPE[c.type].label}</p>
    <h2 class="h2">${c.title}</h2>
    <p class="muted">${c.host}${c.date ? ' · ' + c.date : ''}</p>
    <div class="card" style="margin-top:20px">
      <p class="label">Danach dauerhaft für dich</p>
      <ul class="ticks">${c.unlocks.map(u => `<li>${u}</li>`).join('')}</ul>
    </div>
    <ul class="summary" style="margin-top:12px"><li><span>Einmalig</span><strong class="accent">${c.price} €</strong></li></ul>
    <div class="sheet-actions">
      <button class="btn" data-act="buyConfirm" data-arg="${id}">Jetzt kaufen (Demo)</button>
      <button class="btn soft" data-act="close">Abbrechen</button>
    </div>
    <p class="fine" style="margin-top:12px">Prototyp: Es wird nichts berechnet.</p>`;
}

function liveSheet(id) {
  const c = DATA.academy.find(x => x.id === id);
  return `<div class="live-video"><img src="${IMG('academy').src}" alt=""><span class="live-badge">● LIVE</span><span class="live-count">47 Teilnehmerinnen</span></div>
    <h2 class="h2">${c.title}</h2>
    <p class="muted">${c.host}</p>
    <div class="chat">
      <p><b>Sara:</b> Endlich verstehe ich, was die TER ist!</p>
      <p><b>Mina:</b> Kann ich den Sparplan später erhöhen?</p>
      <p><b>Expertin:</b> Ja, jederzeit. Gute Frage!</p>
    </div>
    <div class="sheet-actions"><button class="btn" data-act="endCall" data-arg="${id}">Call beenden & Inhalte freischalten</button></div>`;
}

/* =========================================================
   ABOUT & CONTACT
   ========================================================= */
function about() {
  const a = DATA.about;
  main.innerHTML = `<section class="page wrap">
    <div class="about">
      <div>
        <p class="eyebrow">About SHER</p>
        <h1 class="h1">Geld ist <em>auch</em><br>Frauensache.</h1>
        <p class="lead muted">${a.text}</p>
        <span class="hand">Think bigger.</span>
      </div>
      ${photo('about', true)}
    </div>
    <div class="values">${a.values.map((v, i) => `
      <article class="card"><span class="num">0${i + 1}</span><h3 class="h3">${v.title}</h3><p class="muted">${v.text}</p></article>`).join('')}
    </div>
    <section class="card dark contact" id="contact">
      <p class="eyebrow">Contact</p>
      <h2 class="h2">Fragen, Feedback, <em>Ideen?</em></h2>
      <p class="muted">Wir freuen uns über jede Rückmeldung zum Prototyp – sie hilft uns, SHER besser zu machen.</p>
      <div class="btn-row">
        <a class="btn" href="mailto:${a.email}?subject=Feedback%20zu%20SHER">Feedback senden</a>
        <button class="btn outline" data-act="install">App installieren</button>
      </div>
    </section>
  </section>`;
}

function installSheet() {
  return `<p class="eyebrow">Web-App</p>
    <h2 class="h2">SHER auf deinen <em>Homescreen</em></h2>
    <div class="faq">
      <details open><summary>iPhone / iPad (Safari)</summary><p>Tippe unten auf „Teilen“ (Quadrat mit Pfeil) und wähle „Zum Home-Bildschirm“.</p></details>
      <details><summary>Android (Chrome)</summary><p>Tippe oben rechts auf das Menü ⋮ und wähle „App installieren“ bzw. „Zum Startbildschirm hinzufügen“.</p></details>
      <details><summary>Computer (Chrome / Edge)</summary><p>Klicke rechts in der Adressleiste auf das Installieren-Symbol.</p></details>
    </div>
    <div class="sheet-actions"><button class="btn" data-act="close">Alles klar</button></div>`;
}

/* =========================================================
   AKTIONEN
   ========================================================= */
const ACT = {
  go(r) { go(r); },
  close() {
    if (!S.disclaimerSeen) { S.disclaimerSeen = true; save(); }
    closeSheet();
  },
  acceptDisclaimer() { S.disclaimerSeen = true; save(); closeSheet(); },
  showDisclaimer() { openSheet(disclaimerSheet()); },
  startOnb() { S.step = 0; save(); go('onboarding'); },
  reset() {
    if (!confirm('Onboarding neu starten? Deine Antworten und dein Lernfortschritt werden zurückgesetzt.')) return;
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    S = { ...defaults(), disclaimerSeen: true }; L = null; AF = 'all'; save();
    go('onboarding');
  },

  // Onboarding
  answer(v) {
    const q = DATA.questions[S.step - 1];
    S.answers[q.id] = v;
    if (q.id === 'goal') S.goals = [v];
    save(); onboarding();
  },
  qnext() {
    const n = DATA.questions.length;
    if (S.step === 0) { const inp = $('#nameInput'); S.name = inp ? inp.value.trim().slice(0, 30) : S.name; }
    if (S.step < n) { S.step++; save(); onboarding(); window.scrollTo(0, 0); return; }
    S.monthly = +S.answers.monthly || 50;
    if (!S.goals.length && S.answers.goal) S.goals = [S.answers.goal];
    S.onboarded = true; S.step = 0; save();
    go('home'); toast('Dein persönliches Profil ist fertig.');
  },
  qback() { if (S.step === 0) go('home'); else { S.step--; save(); onboarding(); window.scrollTo(0, 0); } },

  // Ziele
  editGoals() { openSheet(goalsSheet()); },
  toggleGoal(v) {
    let g = [...goals()];
    if (g.includes(v)) {
      if (g.length === 1) return toast('Mindestens ein Ziel bleibt ausgewählt.');
      g = g.filter(x => x !== v);
    } else g.push(v);
    S.goals = g; S.answers.goal = g[0]; save();
    const y = $('#sheet').scrollTop;
    openSheet(goalsSheet());
    $('#sheet').scrollTop = y;
  },
  saveGoals() { render(); toast('Deine Ziele sind aktualisiert.'); },

  // Lernen
  lesson(id) { openLesson(id); },
  pick(i) { L.picked = +i; lessonView(); },
  lnext() {
    const n = L.l.cards.length;
    if (L.step === n && !S.done.includes(L.l.id)) {
      L.gain = L.picked === L.l.quiz.correct ? 15 : 10;
      S.xp += L.gain; S.done.push(L.l.id); save();
    }
    if (L.step > n) return ACT.lclose();
    L.step++; lessonView(); window.scrollTo(0, 0);
  },
  lclose() { L = null; go('learn'); },

  // Plan
  years(y) { S.years = +y; save(); plan(); },
  choose(id) { openSheet(confSheet(id)); },
  conf(id, t) {
    const n = +t.dataset.n;
    S.planId = id; S.confidence = n; save();
    t.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === t));
    $('#confOut').innerHTML = n <= 2
      ? `${buddy(DATA.buddy.lowConfidence)}
        <div class="sheet-actions">
          <button class="btn soft" data-act="toLesson" data-arg="l8">Lektion: Schwankungen aushalten</button>
          <button class="btn soft" data-act="worries">Häufige Sorgen, ehrlich beantwortet</button>
          <button class="btn soft" data-act="toAcademy">Live-Call mit einer Expertin</button>
          <button class="link-btn" data-act="toAccount">Trotzdem weiter zur Kontoeröffnung</button>
        </div>`
      : `${buddy(DATA.buddy.highConfidence)}
        <div class="sheet-actions"><button class="btn" data-act="toAccount">Weiter zur Kontoeröffnung →</button></div>`;
    renderPlans();
  },
  worries() { openSheet(worriesSheet()); },
  toAccount() { closeSheet(); go('account'); },
  toLesson(id) { closeSheet(); openLesson(id); },
  toAcademy() { closeSheet(); AF = 'live'; go('academy'); },

  // Konto
  partner(id) { S.acc.partner = id; save(); account(); },
  accNext() {
    if (S.acc.step === 1) {
      const f = $('#accForm');
      if (!f.reportValidity()) return;
      S.acc.form = Object.fromEntries(new FormData(f));
    }
    S.acc.step++; save(); account(); window.scrollTo(0, 0);
  },
  accBack() { S.acc.step = Math.max(0, S.acc.step - 1); save(); account(); },
  identType(t) { S.acc.identType = t; save(); account(); },
  ident(_, btn) {
    btn.disabled = true; btn.textContent = 'Verbindung wird hergestellt …';
    setTimeout(() => { S.acc.step = 3; save(); account(); window.scrollTo(0, 0); toast('Identität bestätigt (Demo)'); }, 1500);
  },
  day(d) { S.acc.day = d; save(); account(); },
  confirmPlan() {
    if (!$('#costs').checked) return toast('Bitte bestätige kurz die Kosteninformationen.');
    S.acc.step = 4; save(); account(); window.scrollTo(0, 0);
  },

  // Akademie
  filter(f) { AF = f; academy(); },
  buy(id) { openSheet(buySheet(id)); },
  buyConfirm(id) {
    const c = DATA.academy.find(x => x.id === id);
    S.courses[id] = c.type === 'live' ? 'purchased' : 'unlocked'; save();
    closeSheet(); academy();
    toast(c.type === 'live' ? 'Gebucht! Wir erinnern dich vor dem Call.' : 'Freigeschaltet – viel Freude beim Lernen!');
  },
  join(id) { openSheet(liveSheet(id)); },
  endCall(id) { S.courses[id] = 'unlocked'; save(); closeSheet(); academy(); toast('Alle Inhalte sind jetzt dauerhaft freigeschaltet.'); },
  waitlist(id) {
    if (S.courses[id] === 'waitlist') delete S.courses[id];
    else { S.courses[id] = 'waitlist'; toast('Wir melden uns, sobald Termine feststehen.'); }
    save(); academy();
  },
  material() { toast('Im Prototyp nicht hinterlegt – hier läuft später das Video.'); },

  // Web-App installieren
  async install() {
    if (installEvt) {
      installEvt.prompt();
      try { await installEvt.userChoice; } catch (e) { /* ignore */ }
      installEvt = null;
    } else openSheet(installSheet());
  }
};

const INPUT = {
  range(t) {
    const v = +t.value; S.answers[t.dataset.arg] = v;
    $('#rv').textContent = v; $('#rvHint').textContent = rangeHint(v); save();
  },
  monthly(t) { S.monthly = +t.value; $('#mv').textContent = eur(S.monthly); renderPlans(); save(); }
};

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t || t.disabled) return;
  const fn = ACT[t.dataset.act];
  if (fn) { e.preventDefault(); fn(t.dataset.arg, t); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') ACT.close();
  if (e.key === 'Enter' && e.target.id === 'nameInput') { e.preventDefault(); ACT.qnext(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act]')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('input', e => {
  const fn = INPUT[e.target.dataset.input];
  if (fn) fn(e.target);
});
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });

/* ---------- Start ---------- */
fetch('data.json')
  .then(r => { if (!r.ok) throw new Error(); return r.json(); })
  .then(d => { DATA = d; render(); })
  .catch(() => {
    main.innerHTML = `<section class="page wrap narrow">
      <h1 class="h2">Daten konnten nicht geladen werden</h1>
      <p class="muted">Bitte öffne die Seite über einen Webserver (z. B. VS Code „Live Server“ oder GitHub Pages), damit die <code>data.json</code> geladen werden kann.</p>
    </section>`;
  });

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
import { TEXT } from './i18n.js';
import * as R from './rules.js';

const $ = (id) => document.getElementById(id);
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

// Same address parameters as the other modules: ?org=&org_name=&lang=
const q = new URLSearchParams(location.search);
const ORG_RE = /^[A-Za-z0-9._-]{1,64}$/;
const org = [q.get('org'), read('pr-suite-org-id')].find((v) => v && ORG_RE.test(v)) || 'local';
const orgName = (q.get('org_name') ?? (q.get('org') ? '' : read('pr-suite-org')) ?? '').slice(0, 150);
const KEY = `pr-third-parties:${org}`;
let lang = [q.get('lang'), read('pr-suite-lang'), ...(navigator.languages || [])].map((c) => String(c || '').slice(0, 2).toLowerCase()).find((c) => Object.hasOwn(TEXT, c)) || 'en';
const t = () => TEXT[lang];
const locale = () => (lang === 'pt' ? 'pt-BR' : lang);

function loadState() { try { return R.cleanState(JSON.parse(read(KEY))); } catch { return R.emptyState(); } }
let state = loadState();
let filter = 'all';
function save(next) {
  state = next;
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { ok = false; }
  render();
  showMsg(ok ? '' : t().errSave);
}
// Another tab changed the data: show it here too, so this tab never writes over it with an old copy.
addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { state = loadState(); render(); } });

function showMsg(text) { $('msg').textContent = text; $('msg').hidden = !text; if (text) $('msg').scrollIntoView({ block: 'nearest' }); }
const num = (n) => n.toLocaleString(locale(), { maximumFractionDigits: 2 });
function dur(h) {
  if (h > 0 && h < 1) return `${num(h * 60)} min`;
  return h >= 48 && h % 24 === 0 ? `${num(h / 24)} ${t().d}` : `${num(h)} h`;
}
const date = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString(locale(), { timeZone: 'UTC' });
const procText = (p) => `${p.name} (${p.rto === null ? t().noRto : `${t().rto} ${dur(p.rto)}`})`;
function findingText(f, a) {
  const names = (f.processes || []).map((p) => (f.code === 'overmtpd' ? `${p.name} (MTPD ${dur(p.mtpd)})` : f.code === 'overrto' ? procText(p) : p.name)).join(', ');
  return fill(t().f[f.code], { t: a.hours == null ? '' : dur(a.hours) }) + (names ? ` ${names}.` : '');
}

/* ---------- list ---------- */
function render() {
  const s = t();
  document.documentElement.lang = locale();
  document.title = `${s.title} · Pilot Resilience`;
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = s[e.dataset.t]; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  $('org').textContent = org === 'local' && !orgName ? '' : `${s.company}: ${orgName || org}`;
  $('home').href = $('back').href = `../?lang=${lang}`;

  const items = R.listSuppliers(state).map((x) => ({ ...x, a: state.answers[x.key] || {}, r: R.assess(x, state.answers[x.key], today()) }));
  const has = items.length > 0;
  $('stats').hidden = $('bar').hidden = !has;
  if (!has) {
    filter = 'all';
    $('list').innerHTML = `<div class="empty"><h2>${s.emptyT}</h2><p>${s.emptyP}</p><button type="button" class="sec" data-act="example">${s.example}</button></div>`;
    return;
  }
  const n = (l) => items.filter((x) => x.r.level === l).length;
  $('stats').innerHTML = [['all', s.total, items.length], ...['gap', 'attention', 'pending', 'ok'].map((l) => [l, s[l], n(l)])]
    .map(([k, label, c]) => `<button type="button" data-filter="${k}" aria-pressed="${filter === k}"><b>${c}</b> ${label}</button>`).join('');
  $('bar').innerHTML = `<button type="button" class="sec" data-act="csv">${s.csv}</button><button type="button" class="sec" data-act="backup">${s.backup}</button><button type="button" class="sec" data-act="print">${s.print}</button><button type="button" class="lnk" data-act="clear">${s.clear}</button>`;
  const shown = items.filter((x) => filter === 'all' || x.r.level === filter);
  $('list').innerHTML = shown.map(card).join('') || `<p>${s.noneFilter}</p>`;
}

function card(x, i) {
  const s = t(), { a, r } = x, plan = R.WITH_PLAN.includes(a.status);
  const meta = plan ? [a.type && s.types[a.type], a.hours !== null && `${s.starts} ${dur(a.hours)}`, a.tested && `${s.testedOn}: ${date(a.tested)}`].filter(Boolean).join(' · ') : '';
  const det = plan ? `<div class="det"><p class="lbl">${s.contingency}</p>${meta ? `<p class="meta">${esc(meta)}</p>` : ''}${a.desc ? `<p>${esc(a.desc)}</p>` : ''}</div>`
    : a.status === 'no' && (a.plan || a.planType) ? `<div class="det"><p class="lbl">${s.plan}</p>${a.planType ? `<p class="meta">${s.types[a.planType]}</p>` : ''}${a.plan ? `<p>${esc(a.plan)}</p>` : ''}</div>` : '';
  const finds = r.level === 'ok' ? `<li class="ok">${s.okMsg}</li>` : r.findings.map((f) => `<li class="${f.level}">${esc(findingText(f, a))}</li>`).join('');
  const editLabel = plan ? s.edit : a.status === 'no' ? (a.plan || a.planType ? s.planEdit : s.planBtn) : '';
  return `<article class="item" data-key="${esc(x.key)}">
    <div class="top"><h2>${esc(x.name)}</h2><span class="chip ${r.level}">${s.chip[r.level]}</span></div>
    <p class="lbl">${s.processes}</p><ul class="procs">${x.processes.map((p) => `<li><b>${esc(p.name)}</b> · ${p.rto === null ? s.noRto : `${s.rto} ${dur(p.rto)}`}${p.criticality ? ` · ${s.crits[p.criticality]}` : ''}</li>`).join('')}</ul>
    <fieldset><legend class="lbl">${s.question}</legend><div class="opts">${R.STATUSES.map((v) => `<label><input type="radio" name="st${i}" value="${v}"${a.status === v ? ' checked' : ''}>${s[v]}</label>`).join('')}</div></fieldset>
    ${det}${finds ? `<ul class="finds">${finds}</ul>` : ''}
    <div class="row">${editLabel ? `<button type="button" class="sec" data-act="edit">${editLabel}</button>` : ''}<button type="button" class="lnk" data-act="remove">${s.remove}</button></div>
  </article>`;
}
const find = (key) => R.listSuppliers(state).find((x) => x.key === key);
const cardOf = (key) => [...document.querySelectorAll('.item')].find((e) => e.dataset.key === key);
const setAnswer = (key, patch) => save({ ...state, answers: { ...state.answers, [key]: R.cleanAnswer({ ...state.answers[key], ...patch }) } });

/* ---------- dialogs ---------- */
function openDlg(html, onSubmit) {
  const d = $('dlg');
  d.innerHTML = `<form method="dialog">${html}</form>`;
  d.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); if (onSubmit(d) !== false) d.close(); });
  d.querySelector('[data-cancel]').addEventListener('click', () => d.close());
  d.showModal();
  return d;
}
$('dlg').addEventListener('close', () => { stopVoice(); render(); });
function confirmBox(title, text, yes) {
  return new Promise((done) => {
    const d = $('ask');
    d.innerHTML = `<form method="dialog"><h2 id="askT">${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button class="sec" value="no">${t().cancel}</button><button class="go" value="yes">${esc(yes)}</button></div></form>`;
    d.returnValue = '';
    d.addEventListener('close', () => done(d.returnValue === 'yes'), { once: true });
    d.showModal();
  });
}
const buttons = (go) => `<p class="err" id="dErr" role="alert" hidden></p><div class="row"><button type="button" class="sec" data-cancel>${t().cancel}</button><button type="submit" class="go" id="dGo">${go}</button></div>`;
function dErr(text) { $('dErr').textContent = text; $('dErr').hidden = !text; return false; }
const options = (list, labels, cur) => `<option value="">${t().choose}</option>${list.map((v) => `<option value="${v}"${v === cur ? ' selected' : ''}>${labels[v]}</option>`).join('')}`;
const UNITS = { min: 1 / 60, h: 1, d: 24 };
function timeField(id, label, help, h) {
  const u = h === null || h === undefined ? 'h' : h > 0 && h < 1 ? 'min' : h >= 48 && h % 24 === 0 ? 'd' : 'h';
  const v = h === null || h === undefined ? '' : Math.round((h / UNITS[u]) * 1000) / 1000;
  return `<div class="fld"><label for="${id}">${label}</label><div class="two"><input id="${id}" type="number" min="0" step="any" inputmode="decimal" value="${v}"><select id="${id}U" aria-label="${label}">${Object.keys(UNITS).map((k) => `<option value="${k}"${k === u ? ' selected' : ''}>${t()[k]}</option>`).join('')}</select></div>${help ? `<small>${esc(help)}</small>` : ''}</div>`;
}
// Returns hours, null when left empty, or NaN when the entry is not valid.
function readTime(id) {
  const e = $(id);
  if (e.validity.badInput) return NaN;
  if (e.value === '') return null;
  const v = Number(e.value);
  return Number.isFinite(v) && v >= 0 ? Math.round(v * UNITS[$(`${id}U`).value] * 1e6) / 1e6 : NaN;
}

function editAnswer(key, status) {
  const s = t(), x = find(key), a = state.answers[key] || {}, plan = R.WITH_PLAN.includes(status);
  const text = `<div class="fld"><div class="hd"><label for="dText">${plan ? s.desc : s.planDesc}</label>${Speech ? `<button type="button" class="sec" id="mic">🎤 ${s.speak}</button>` : ''}</div>
    <textarea id="dText" maxlength="4000">${esc(plan ? a.desc : a.plan)}</textarea><small>${plan ? s.descHelp : s.planHelp}</small><small id="vMsg" role="status">${Speech ? '' : s.voiceNo}</small></div>`;
  openDlg(`<h2 id="dlgT">${esc(fill(plan ? s.dlgYes : s.dlgNo, { n: x.name }))}</h2>${plan ? `<p>${s[status]}</p>` : ''}
    <div class="fld"><label for="dType">${s.type}</label><select id="dType">${options(plan ? R.TYPES : R.PLAN_TYPES, s.types, plan ? a.type : a.planType)}</select></div>${text}
    ${plan ? timeField('dTime', s.time, x.minRto === null ? s.timeHelpNo : fill(s.timeHelp, { r: dur(x.minRto) }), a.hours) : ''}
    ${plan && status !== 'untested' ? `<div class="fld"><label for="dDate">${s.testDate}</label><input id="dDate" type="date" max="${today()}" value="${esc(a.tested || '')}"></div>` : ''}
    ${buttons(s.save)}`, () => {
    if (!plan) { setAnswer(key, { status, planType: $('dType').value, plan: $('dText').value }); return true; }
    const h = readTime('dTime');
    if (Number.isNaN(h)) return dErr(t().errNum);
    const tested = $('dDate')?.value || '';
    if (tested > today()) return dErr(t().errDate);
    setAnswer(key, { status, type: $('dType').value, desc: $('dText').value, hours: h, tested });
    return true;
  }).querySelector('form').noValidate = true;
  $('mic')?.addEventListener('click', () => (rec ? stopVoice() : startVoice()));
}

function addManual() {
  const s = t();
  openDlg(`<h2 id="dlgT">${s.addBtn}</h2>
    <div class="fld"><label for="mName">${s.name}</label><input id="mName" required maxlength="200" pattern=".*\\S.*" autocomplete="off"></div>
    <div class="fld"><label for="mProc">${s.process}</label><input id="mProc" required maxlength="200" pattern=".*\\S.*" autocomplete="off"></div>
    <div class="fld"><label for="mCrit">${s.crit}</label><select id="mCrit">${options(Object.keys(s.crits), s.crits, '')}</select></div>
    ${timeField('mRto', s.rtoOpt, '', null)}${buttons(s.add)}`, () => {
    const rto = readTime('mRto');
    if (Number.isNaN(rto)) return dErr(t().errNum);
    const old = state.sources.find((x) => x.ref === 'manual');
    const row = { name: $('mProc').value.trim(), criticality: $('mCrit').value, rto, mtpd: null, suppliers: [$('mName').value.trim()] };
    filter = 'all';
    save(R.putSource(state, { ref: 'manual', area: '', organization: '', rows: [...(old?.rows || []), row] }));
    return true;
  });
}

/* ---------- import ---------- */
const EXAMPLE = () => ({ en: ['Payments', 'Payroll', 'Customer service', 'Central Bank (payment system)', 'Main bank', 'Payroll provider', 'Call center company', 'Cloud provider'], pt: ['Pagamentos', 'Folha de pagamento', 'Atendimento ao cliente', 'Banco Central (SPB/PIX)', 'Banco principal', 'Empresa de folha', 'Central de atendimento terceirizada', 'Provedor de nuvem'], es: ['Pagos', 'Nómina', 'Atención al cliente', 'Banco Central (sistema de pagos)', 'Banco principal', 'Empresa de nómina', 'Centro de llamadas externo', 'Proveedor de nube'] }[lang]);
function example() {
  const [p1, p2, p3, bc, bank, pay, call, cloud] = EXAMPLE();
  importBia({ org: '', approved: true, source: { ref: 'example', area: t().example, organization: '', rows: [
    { name: p1, criticality: 'Critical', rto: 2, mtpd: 4, suppliers: [bc, bank, cloud] },
    { name: p3, criticality: 'High', rto: 8, mtpd: 24, suppliers: [call, cloud] },
    { name: p2, criticality: 'Medium', rto: 24, mtpd: 72, suppliers: [pay, bank] }] } });
}
function importBia({ org: fileOrg, approved, source }) {
  const s = t(), found = R.listSuppliers({ sources: [source] });
  const warns = [fileOrg && fileOrg !== org && fill(s.impOrg, { f: fileOrg, o: orgName || org }), !approved && s.impDraft, state.sources.some((x) => x.ref === source.ref) && s.impAgain].filter(Boolean);
  const d = openDlg(`<h2 id="dlgT">${s.impT}</h2><p>${esc(fill(s.impFrom, { n: found.length, a: [source.organization, source.area].filter(Boolean).join(' · ') || '—' }))}</p>
    ${warns.map((w) => `<p class="warn">${esc(w)}</p>`).join('')}
    <fieldset><legend class="lbl">${s.impPick}</legend><div class="pick">${found.map((x) => `<label class="chk"><input type="checkbox" name="p" value="${esc(x.key)}" checked><span>${esc(x.name)}</span></label>`).join('')}</div>
    <button type="button" class="lnk" id="pAll">${s.impAll}</button><button type="button" class="lnk" id="pNone">${s.impNone}</button></fieldset>
    <label class="chk"><input type="checkbox" id="allow"><span>${s.impAllow}</span></label>${buttons(s.impGo)}`, () => {
    filter = 'all';
    save(R.putSource(state, R.filterSource(source, new Set(picked().map((c) => c.value)))));
  });
  const boxes = () => [...d.querySelectorAll('input[name=p]')];
  const picked = () => boxes().filter((c) => c.checked);
  const sync = () => { $('dGo').disabled = !$('allow').checked || !picked().length; };
  const all = (v) => { boxes().forEach((c) => { c.checked = v; }); sync(); };
  $('pAll').onclick = () => all(true);
  $('pNone').onclick = () => all(false);
  d.querySelector('form').addEventListener('change', sync);
  sync();
}
$('file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  showMsg('');
  if (file.size > 5e6) { showMsg(t().errSize); return; }
  let text, r;
  try { text = await file.text(); } catch { showMsg(t().errRead); return; }
  try { r = R.readFile(text); } catch (err) { showMsg(t()[{ version: 'errVersion', empty: 'errEmpty' }[err.message] || 'errFormat']); return; }
  if (r.kind === 'bia') { importBia(r); return; }
  const s = t(), warn = r.org && r.org !== org ? `${fill(s.impOrg, { f: r.org, o: orgName || org })} ` : '';
  if (await confirmBox(s.resT, warn + fill(s.resP, { n: R.listSuppliers(r.state).length }), s.resGo)) { filter = 'all'; save(r.state); }
});

/* ---------- voice: the browser's own speech recognition ---------- */
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, voiceAllowed = false;
function stopVoice() { rec?.stop(); }
async function startVoice() {
  if (!voiceAllowed) voiceAllowed = await confirmBox(t().voiceT, t().voiceP, t().voiceOk);
  if (!voiceAllowed || rec || !$('dText')) return;
  const box = $('dText'), mic = $('mic'), msg = $('vMsg'), s = t(), r = new Speech();
  let heard = false, failed = false;
  r.lang = { en: 'en-US', pt: 'pt-BR', es: 'es-419' }[lang];
  r.continuous = true;
  r.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i += 1) {
      const text = e.results[i].isFinal && e.results[i][0].transcript.trim();
      if (text) { heard = true; box.value = `${box.value.trimEnd()}${box.value.trim() ? ' ' : ''}${text}`.slice(0, 4000); }
    }
  };
  r.onerror = (e) => { failed = !['no-speech', 'aborted'].includes(e.error); };
  r.onend = () => { rec = null; mic.textContent = `🎤 ${s.speak}`; msg.textContent = failed ? s.voiceErr : heard ? '' : s.voiceEmpty; };
  try { r.start(); } catch { msg.textContent = s.voiceErr; return; }
  rec = r;
  mic.textContent = `■ ${s.stop}`;
  msg.textContent = s.listening;
}

/* ---------- export ---------- */
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function csv() {
  const s = t();
  const rows = R.listSuppliers(state).map((x) => {
    const a = state.answers[x.key] || {}, r = R.assess(x, a, today()), plan = R.WITH_PLAN.includes(a.status);
    const areas = [...new Set(x.processes.map((p) => (p.ref === 'manual' ? s.manual : p.area)))].filter(Boolean).join('; ');
    return [x.name, s.chip[r.level], areas, x.processes.map(procText).join('; '), x.criticality && s.crits[x.criticality], x.minRto === null ? '' : dur(x.minRto), a.status ? s[a.status] : '',
      plan ? s.types[a.type] : a.status === 'no' ? s.types[a.planType] : '', plan ? a.desc : a.status === 'no' ? a.plan : '', plan && a.hours !== null ? dur(a.hours) : '', plan ? a.tested : '', r.findings.map((f) => findingText(f, a)).join(' ')];
  });
  const head = [s.name, s.status, s.area, s.processes, s.crit, s.rto, s.question, s.type, `${s.contingency} / ${s.plan}`, s.starts, s.testedOn, s.findings];
  download(`third-parties-${org}-${today()}.csv`, R.toCsv([head, ...rows], lang === 'en' ? ',' : ';'), 'text/csv;charset=utf-8');
}

/* ---------- events ---------- */
document.querySelector('.langs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  lang = b.dataset.lang;
  try { localStorage.setItem('pr-suite-lang', lang); } catch { /* the choice lasts for this visit */ }
  render();
});
$('import').onclick = () => $('file').click();
$('add').onclick = addManual;
$('stats').addEventListener('click', (e) => {
  const b = e.target.closest('[data-filter]');
  if (b) { filter = b.dataset.filter; render(); document.querySelector(`[data-filter="${filter}"]`).focus(); }
});
document.querySelector('main').addEventListener('change', (e) => {
  if (e.target.type !== 'radio') return;
  const { key } = e.target.closest('.item').dataset, status = e.target.value;
  // "Yes" and "partly" are saved together with the details; Cancel keeps the previous answer.
  if (R.WITH_PLAN.includes(status)) { editAnswer(key, status); return; }
  setAnswer(key, { status });
  cardOf(key)?.querySelector(`input[value="${status}"]`).focus();
});
document.querySelector('main').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const s = t(), key = b.closest('.item')?.dataset.key;
  if (b.dataset.act === 'example') example();
  if (b.dataset.act === 'edit') editAnswer(key, state.answers[key].status);
  if (b.dataset.act === 'csv') csv();
  if (b.dataset.act === 'backup') download(`third-parties-${org}-${today()}.json`, JSON.stringify(R.buildBackup(state, org), null, 2), 'application/json');
  if (b.dataset.act === 'print') print();
  if (b.dataset.act === 'clear' && await confirmBox(s.clear, s.clearQ, s.clear)) save(R.emptyState());
  if (b.dataset.act === 'remove' && await confirmBox(s.remove, fill(s.removeQ, { n: find(key).name }), s.remove)) {
    const answers = { ...state.answers };
    delete answers[key];
    const keep = new Set(R.listSuppliers(state).map((x) => x.key).filter((k) => k !== key));
    save({ answers, sources: state.sources.map((x) => R.filterSource(x, keep)).filter((x) => x.rows.length) });
  }
});
render();

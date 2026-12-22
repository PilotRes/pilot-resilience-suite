import * as M from './model.js';
import * as store from './store.js';
import { LOCALE, normLang, translate } from './i18n.js';
import { hasDemo, loadDemo, removeDemo } from './demo.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const q = new URLSearchParams(location.search);
let lang = [q.get('lang'), store.pref('pr-suite-lang'), ...(navigator.languages || [])].map(normLang).find(Boolean) || 'en';
const t = (s, v) => translate(lang, s, v);
const T = (s, v) => esc(t(s, v));
const lab = (list, code) => T(M.labelOf(list, code));
const me = () => store.pref('pr-incidents-me');
let state = null;

// ---------- dates ----------
const fmt = (iso, o = { dateStyle: 'short', timeStyle: 'short' }) => (iso ? new Date(iso).toLocaleString(LOCALE[lang], o) : '');
const localInput = (d = Date.now()) => { const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 60e3).toISOString().slice(0, 16); };
const toIso = (v) => { const d = new Date(v); return v && !Number.isNaN(+d) ? d.toISOString() : null; };
const hrs = (h) => h.toLocaleString(LOCALE[lang]) + ' h';
function span(ms) {
  const m = Math.floor(Math.abs(ms) / 60e3), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? `${d} d ${h} h` : h ? `${h} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`;
}
const since = (iso) => `<span class="clock" data-since="${esc(iso)}">${span(Date.now() - new Date(iso))}</span>`;
const leftText = (deadline) => (deadline >= Date.now() ? t('{time} left', { time: span(deadline - Date.now()) }) : t('{time} late', { time: span(deadline - Date.now()) }));
function left(deadline, start) {
  const d = +new Date(deadline), s = start ? +new Date(start) : Date.now(), now = Date.now();
  const cls = now > d ? 'r-breached' : start && now - s >= 0.75 * (d - s) ? 'r-at_risk' : 'r-on_track';
  return `<span class="clock ${cls}" data-deadline="${d}" data-start="${start ? s : ''}">${esc(leftText(d))}</span>`;
}
setInterval(() => {
  document.querySelectorAll('[data-since]').forEach((e) => { e.textContent = span(Date.now() - new Date(e.dataset.since)); });
  document.querySelectorAll('[data-deadline]').forEach((e) => {
    const d = +e.dataset.deadline, tmp = document.createElement('i');
    tmp.innerHTML = left(d, e.dataset.start ? +e.dataset.start : null);
    e.textContent = tmp.firstChild.textContent; e.className = tmp.firstChild.className;
  });
}, 5000);

// ---------- pieces ----------
const RTO_LABEL = { unknown: 'No RTO recorded', on_track: 'Within the RTO', at_risk: 'RTO at risk', breached: 'RTO exceeded', met: 'Restored within the RTO', missed: 'Restored after the RTO', restored: 'Restored' };
const badge = (cls, label) => `<span class="badge ${cls}">${label}</span>`;
const statusLabel = (s) => (s === 'cancelled' ? T(M.CANCELLED.label) : lab(M.STATUSES, s));
const badges = (i) => badge('s-' + i.severity, lab(M.SEVERITIES, i.severity)) + ' ' + badge('', statusLabel(i.status))
  + (i.crisis.status === 'active' ? ' ' + badge('crisis', T('Crisis')) : '') + (i.exercise ? ' ' + badge('exercise', T('Exercise')) : '');
const options = (list, sel) => list.map((x) => `<option value="${x.code}" ${x.code === sel ? 'selected' : ''}>${T(x.label)}</option>`).join('');
const people = () => `<datalist id="people">${state.team.map((p) => `<option value="${esc(p.name)}">${esc(p.role)}</option>`).join('')}</datalist>`;
const btn = (act, label, cls = 'btn-secondary btn-sm', data = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${data}>${T(label)}</button>`;
const field = (name, label, html, hint = '') => `<div><label for="f-${name}">${T(label)}${hint ? ` <span class="hint">${T(hint)}</span>` : ''}</label>${html}</div>`;
const input = (name, attrs = '') => `<input id="f-${name}" name="${name}" ${attrs}>`;

// ---------- pages ----------
function pageHome() {
  const k = M.indicators(state), open = state.incidents.filter(M.isOpen), closed = state.incidents.filter((i) => !M.isOpen(i));
  const kpi = (v, l, bad) => `<div class="kpi ${bad ? 'bad' : ''}"><div class="v">${v}</div><div class="l">${T(l)}</div></div>`;
  const card = (i) => {
    const n = M.nextTarget(i);
    return `<a class="card inc ${i.crisis.status === 'active' ? 'in-crisis' : ''}" href="#/i/${i.id}">
      <span><span class="row small">${badges(i)} <span class="muted">${i.ref}</span></span><strong>${esc(i.name)}</strong><br>
      <span class="small muted">${T('Lead')}: ${esc(i.roles.lead) || T('not assigned')} · ${T('Started')} ${fmt(i.started_at)}</span></span>
      <span class="right small">${T('Duration')}: ${since(i.started_at)}<br>${n ? `${T('Next RTO')} (${esc(n.impact.name)}): ${left(n.deadline, i.started_at)}` : ''}</span></a>`;
  };
  return `<div class="page-head"><div><h1>${T('Incidents and crisis')}</h1><p class="muted">${esc(store.orgName)}</p></div>
      <div class="row">${hasDemo(state) ? btn('demoOff', 'Remove example', 'btn-ghost') : ''}${state.incidents.length ? btn('declare', 'Declare incident', 'btn-danger') : ''}</div></div>
    <div class="alert alert-info">${T('Prototype: the data stays in this browser only. It does not send alerts, and other people cannot see it.')}</div>
    ${state.incidents.length ? `<div class="kpis">${kpi(k.open, 'Open incidents')}${kpi(k.crisis, 'In crisis', k.crisis)}${kpi(k.at_risk, 'RTOs at risk or exceeded', k.at_risk)}
      ${kpi(k.mttr == null ? '–' : span(k.mttr), 'Average time to resolve')}${kpi(k.rto_met == null ? '–' : Math.round(k.rto_met * 100) + '%', 'Services restored within the RTO')}${kpi(k.overdue, 'Overdue actions', k.overdue)}</div>
    <h2>${T('Open')}</h2>${open.map(card).join('') || `<p class="muted">${T('No open incidents.')}</p>`}
    ${closed.length ? `<h2 style="margin-top:1.6rem">${T('History')}</h2><div class="card table-wrap"><table><thead><tr><th>${T('Incident')}</th><th>${T('Severity')}</th><th>${T('Started')}</th><th>${T('Duration')}</th><th>${T('Post-incident review')}</th></tr></thead><tbody>
      ${closed.map((i) => `<tr><td><a href="#/i/${i.id}/review">${i.ref} · ${esc(i.name)}</a>${i.exercise ? ' ' + badge('exercise', T('Exercise')) : ''}</td><td>${badge('s-' + i.severity, lab(M.SEVERITIES, i.severity))}</td><td>${fmt(i.started_at)}</td><td>${span(new Date(i.resolved_at) - new Date(i.started_at))}</td>
      <td>${i.status === 'cancelled' ? statusLabel(i.status) : i.review.done_at ? badge('ok', T('Completed')) : badge('r-at_risk', T('Pending'))}</td></tr>`).join('')}</tbody></table></div>` : ''}`
    : `<div class="card empty"><h2>${T('No incidents recorded yet')}</h2><p class="muted">${T('Declare an incident when something happens, run an exercise, or load a fictional example to see how it works.')}</p>
      <div class="row">${btn('declare', 'Declare incident', 'btn-danger')}${btn('demo', 'Load example', 'btn-secondary')}<a class="btn btn-secondary" href="#/catalog">${T('Register services and team')}</a></div></div>`}`;
}

function entry(i, e) {
  const s = (c) => lab(M.SEVERITIES, c);
  const body = {
    declared: () => `<span class="key">${T('Incident declared')}</span> · ${s(e.severity)}`,
    status: () => `<span class="key">${T('Status')}:</span> ${statusLabel(e.from)} → ${statusLabel(e.to)}`,
    severity: () => `<span class="key">${T('Severity')}:</span> ${s(e.from)} → ${s(e.to)}`,
    restored: () => `<span class="key">${T('Service restored')}:</span> ${esc(e.name)} · ${T(RTO_LABEL[e.result])}`,
    impact: () => `<span class="key">${T('Affected service added')}:</span> ${esc(e.name)}`,
    unrestored: () => `<span class="key">${T('Restoration undone')}:</span> ${esc(e.name)}`,
    crisis_on: () => `<span class="key">${T('Crisis declared')}</span> · ${esc(e.by_name)}<div class="pre">${esc(e.text)}</div>`,
    crisis_off: () => `<span class="key">${T('Crisis closed')}</span> · ${esc(e.by_name)}<div class="pre">${esc(e.text)}</div>`,
    decision: () => `<div class="decision"><span class="key">${T('Decision')}</span>${e.owner ? ` · ${esc(e.owner)}` : ''}<div class="pre">${esc(e.text)}</div></div>`,
    update: () => `<span class="key">${T('Update')}</span><div class="pre">${esc(e.text)}</div>`,
    note: () => `<span class="key">${T('Note')}</span><div class="pre">${esc(e.text)}</div>`,
    sitrep: () => `<span class="key">${T('Situation report')}</span><div class="pre">${esc(e.text)}</div>`,
    comm_approved: () => `<span class="key">${T('Message approved')}:</span> ${lab(M.AUDIENCES, e.audience)}`,
    comm_sent: () => `<span class="key">${T('Message sent')}:</span> ${lab(M.AUDIENCES, e.audience)}`,
    notice: () => `<span class="key">${T('Authority notified')}:</span> ${esc(e.obligation === 'other' ? e.name : t(M.labelOf(M.OBLIGATIONS, e.obligation)))}`,
  }[e.type]?.() || '';
  const lateEntry = new Date(e.recorded_at) - new Date(e.at) > 5 * 60e3 && !['restored', 'declared'].includes(e.type);
  return `<li><time datetime="${e.at}">${fmt(e.at, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</time>
    <div>${body}${e.by || lateEntry ? `<div class="small muted">${esc(e.by)}${lateEntry ? ` ${T('(recorded {time})', { time: fmt(e.recorded_at) })}` : ''}</div>` : ''}</div></li>`;
}
const logList = (i, list) => (list.length ? `<ol class="log">${list.map((e) => entry(i, e)).join('')}</ol>` : `<p class="muted">${T('Nothing recorded yet.')}</p>`);

function actionsCard(i, kind, title) {
  const list = i.actions.filter((a) => a.kind === kind);
  return `<section class="card"><h2>${T(title)}</h2>${list.length ? `<ul class="items">${list.map((a) => `<li><label class="check"><input type="checkbox" data-chg="action" data-id="${a.id}" ${a.done_at ? 'checked' : ''}><span class="${a.done_at ? 'done' : ''}">${esc(a.text)}</span></label>
      <div class="small muted">${esc(a.owner) || T('not assigned')}${a.due ? ` · ${T('Due')} ${fmt(a.due)}${a.done_at ? '' : ` · ${left(a.due)}`}` : ''}</div></li>`).join('')}</ul>` : `<p class="muted">${T('No actions yet.')}</p>`}
    <form class="add no-print" data-form="action" data-kind="${kind}"><div><label for="k-${kind}-t">${T('New action')}</label><input id="k-${kind}-t" data-keep name="text" required maxlength="500"></div>
      <div class="line"><div><label for="k-${kind}-o">${T('Owner')}</label><input id="k-${kind}-o" data-keep name="owner" list="people" maxlength="120"></div>
      <div><label for="k-${kind}-d">${T('Due')}</label><input id="k-${kind}-d" data-keep name="due" type="datetime-local"></div></div>
      <div><button class="btn btn-secondary btn-sm">${T('Add')}</button></div></form></section>`;
}
const roleFields = (i, list) => list.map((r) => `<div class="role"><label for="r-${r.code}">${T(r.label)}</label><input id="r-${r.code}" data-chg="role" data-role="${r.code}" list="people" maxlength="120" value="${esc(i.roles[r.code])}" placeholder="${T('not assigned')}"><span class="hint">${T(r.duty)}</span></div>`).join('');

function impactsCard(i) {
  const known = new Set(i.impacts.map((x) => x.ref_id));
  const more = M.dependents(state.catalog, [...known].filter(Boolean)).filter((c) => !known.has(c.id));
  return `<section class="card"><h2>${T('Affected services')}</h2>
    ${i.impacts.length ? `<ul class="items">${i.impacts.map((x) => {
      const r = M.rtoState(x, i.started_at), c = state.catalog.find((v) => v.id === x.ref_id);
      return `<li><strong>${esc(x.name)}</strong> <span class="small muted">${x.rto_hours == null ? '' : `RTO ${hrs(x.rto_hours)}`}</span><br>${badge('r-' + r.code, T(RTO_LABEL[r.code]))}
        ${!x.restored_at && r.deadline ? left(r.deadline, i.started_at) : ''}${x.restored_at ? `<span class="small muted">${T('after {time}', { time: span(new Date(x.restored_at) - new Date(i.started_at)) })}</span>` : ''}
        ${c?.processes?.length ? `<div class="small muted">${T('Supports')}: ${esc(c.processes.join(', '))}</div>` : ''}
        ${M.isOpen(i) ? `<div class="row" style="margin-top:.35rem">${x.restored_at ? btn('unrestore', 'Undo', 'btn-ghost btn-sm', `data-id="${x.id}"`) : btn('restore', 'Mark as restored', 'btn-secondary btn-sm', `data-id="${x.id}"`)}</div>` : ''}</li>`;
    }).join('')}</ul>` : `<p class="muted">${T('No service recorded. Without it, there is no RTO clock.')}</p>`}
    ${M.isOpen(i) && more.length ? `<div class="alert alert-warn small" style="margin:.8rem 0 0">${T('These depend on the affected services and may stop too:')} <strong>${esc(more.map((c) => c.name).join(', '))}</strong></div>` : ''}
    ${M.isOpen(i) ? `<div style="margin-top:.7rem">${btn('addImpact', 'Add service')}</div>` : ''}</section>`;
}

function tabLog(i) {
  return `<div class="cols"><section class="card"><h2>${T('Timeline')}</h2>
    <form class="no-print" data-form="log"><label for="k-log" style="margin-top:0">${T('What happened or was decided?')}</label><textarea id="k-log" data-keep name="text" required maxlength="4000"></textarea>
      <div class="row" style="margin-top:.5rem"><select name="type" id="k-type" data-keep aria-label="${T('Type')}" style="width:auto"><option value="update">${T('Update')}</option><option value="decision">${T('Decision')}</option><option value="note">${T('Note')}</option></select>
      <input type="datetime-local" name="at" id="k-at" data-keep aria-label="${T('When (empty = now)')}" title="${T('When (empty = now)')}" style="width:auto"><span class="spacer"></span><button class="btn btn-primary">${T('Record')}</button></div>
      <p class="hint" style="margin:.4rem 0 0">${T('Entries cannot be edited or deleted. To correct one, record a new entry.')}</p></form>
    ${logList(i, M.sortedLog(i))}</section>
    <div>${impactsCard(i)}<section class="card"><h2>${T('Response team')}</h2>${roleFields(i, M.ROLES)}</section>${actionsCard(i, 'action', 'Response actions')}</div></div>`;
}

function tabCrisis(i) {
  const c = i.crisis, active = c.status === 'active', advice = M.crisisAdvice(c.criteria);
  const crit = `<section class="card"><h2>${T('Is this a crisis?')}</h2><p class="muted small">${T('Tick what applies now. The result is a recommendation: declaring a crisis is a human decision.')}</p>
    ${M.CRITERIA.map((x) => `<label class="check"><input type="checkbox" data-chg="criterion" data-code="${x.code}" ${c.criteria.includes(x.code) ? 'checked' : ''} ${M.isOpen(i) ? '' : 'disabled'}><span>${T(x.label)}</span></label>`).join('')}
    ${active ? '' : `<div class="alert ${advice === 'declare' ? 'alert-error' : advice === 'watch' ? 'alert-warn' : 'alert-info'}" style="margin:.9rem 0">${T({ declare: 'Recommendation: declare a crisis and convene the committee.', watch: 'Recommendation: warn the crisis leader and reassess soon.', none: 'Recommendation: keep handling it as an incident.' }[advice])}</div>
    ${M.isOpen(i) ? btn('crisisOn', c.status === 'closed' ? 'Declare crisis again' : 'Declare crisis', 'btn-danger') : ''}`}</section>`;
  if (c.status === 'none') return `<div class="cols">${crit}<section class="card"><h2>${T('What changes in a crisis')}</h2><p>${T('The incident team keeps fixing the problem. The crisis committee takes over priorities, communication, legal duties and the decisions the team cannot make alone.')}</p></section></div>`;
  const reps = M.sortedLog(i).filter((e) => e.type === 'sitrep'), decs = M.sortedLog(i).filter((e) => e.type === 'decision');
  return `<div class="cols"><div>
    <section class="card"><div class="page-head" style="margin:0"><h2>${T('Situation report')}</h2>${active ? btn('sitrep', 'Prepare report', 'btn-primary btn-sm') : ''}</div>
      ${active ? `<p>${T('Next report')}: ${left(M.sitrepDue(i))}</p><div class="row"><label for="cad" style="margin:0">${T('Every')}</label><select id="cad" data-chg="cadence" style="width:auto">${[30, 60, 120, 240].map((m) => `<option value="${m}" ${m === c.cadence_min ? 'selected' : ''}>${span(m * 60e3)}</option>`).join('')}</select></div>` : ''}${reps.length ? logList(i, reps) : ''}</section>
    <section class="card"><h2>${T('Decision log')}</h2>${active ? `<form class="no-print" data-form="decision"><label for="k-dec" style="margin-top:0">${T('Decision and reason')}</label><textarea id="k-dec" data-keep name="text" required maxlength="4000"></textarea>
      <div class="row" style="margin-top:.5rem"><input id="k-deco" data-keep name="owner" list="people" maxlength="120" placeholder="${T('Who decided')}" aria-label="${T('Who decided')}" style="width:14rem;max-width:100%"><button class="btn btn-primary">${T('Record decision')}</button></div></form>` : ''}${logList(i, decs)}</section></div>
    <div>${crit}<section class="card"><h2>${T('First hour')}</h2>${M.CHECKLIST.map((x) => `<label class="check"><input type="checkbox" data-chg="checklist" data-code="${x.code}" ${c.checklist.includes(x.code) ? 'checked' : ''}><span>${T(x.label)}</span></label>`).join('')}</section>
      <section class="card"><h2>${T('Crisis committee')}</h2>${roleFields(i, M.CRISIS_ROLES)}</section></div></div>`;
}

function tabComms(i) {
  return `<div class="cols"><section class="card"><div class="page-head" style="margin:0 0 .6rem"><h2>${T('Messages')}</h2>${btn('comm', 'New message', 'btn-primary btn-sm')}</div>
    <p class="muted small">${T('Draft, approve, then send through your own channel. The module records who approved and when it was sent.')}</p>
    ${i.comms.length ? `<ul class="items">${i.comms.map((c) => `<li><div class="row"><strong>${lab(M.AUDIENCES, c.audience)}</strong><span class="muted small">${esc(c.channel)}</span>${badge(c.status === 'draft' ? '' : c.status === 'approved' ? 'r-at_risk' : 'ok', T({ draft: 'Draft', approved: 'Approved, not sent', sent: 'Sent' }[c.status]))}</div>
      <p class="pre">${esc(c.text)}</p><div class="small muted">${c.approved_by ? `${T('Approved by')} ${esc(c.approved_by)}` : ''}${c.sent_at ? ` · ${T('Sent')} ${fmt(c.sent_at)}` : ''}</div>
      <div class="row">${btn('copy', 'Copy text', 'btn-secondary btn-sm', `data-id="${c.id}"`)}${c.status === 'draft' ? btn('comm', 'Edit', 'btn-secondary btn-sm', `data-id="${c.id}"`) + btn('commSet', 'Approve', 'btn-primary btn-sm', `data-id="${c.id}" data-to="approved"`) : ''}
      ${c.status === 'approved' ? btn('commSet', 'Mark as sent', 'btn-primary btn-sm', `data-id="${c.id}" data-to="sent"`) + btn('commSet', 'Back to draft', 'btn-ghost btn-sm', `data-id="${c.id}" data-to="draft"`) : ''}</div></li>`).join('')}</ul>` : `<p class="muted">${T('No messages yet.')}</p>`}</section>
    <section class="card"><h2>${T('Notifications to authorities')}</h2><p class="muted small">${T('Legal confirms whether each obligation applies and when its clock starts. Deadlines in business days do not consider holidays.')}</p>
    ${i.notices.length ? `<ul class="items">${i.notices.map((n) => `<li><strong>${n.code === 'other' ? esc(n.name) : lab(M.OBLIGATIONS, n.code)}</strong><div class="small muted">${T('Aware since')} ${fmt(n.aware_at)} · ${T('Due')} ${fmt(n.due)}</div>
      ${n.done_at ? badge('ok', `${T('Notified')} ${fmt(n.done_at)}`) : `${left(n.due, n.aware_at)} ${btn('noticeDone', 'Mark as notified', 'btn-secondary btn-sm', `data-id="${n.id}"`)}`}</li>`).join('')}</ul>` : ''}
    <div style="margin-top:.7rem">${btn('notice', 'Add obligation')}</div></section></div>`;
}

function tabReview(i) {
  const dur = i.resolved_at ? span(new Date(i.resolved_at) - new Date(i.started_at)) : '–', r = i.review;
  const kv = (l, v) => `<div class="kpi"><div class="v" style="font-size:1.15rem">${v}</div><div class="l">${T(l)}</div></div>`;
  const area = (k, l, h) => `<label for="v-${k}">${T(l)} <span class="hint">${T(h)}</span></label><textarea id="v-${k}" class="no-print" data-chg="review" data-k="${k}" maxlength="8000">${esc(r[k])}</textarea><div class="pre print-only" hidden>${esc(r[k])}</div>`;
  return `${M.isOpen(i) ? `<div class="alert alert-info no-print">${T('The incident is still open. You can start the review now and complete it after the incident is resolved.')}</div>` : ''}
    <section class="card"><div class="page-head"><h2>${T('Post-incident review')} ${r.done_at ? badge('ok', T('Completed')) : ''}</h2><div class="row no-print">${btn('print', 'Print or PDF')}${btn('export', 'Export data')}</div></div>
      <p class="pre">${esc(i.summary)}</p><div class="kpis">${kv('Start to declaration', span(new Date(i.declared_at) - new Date(i.started_at)))}${kv('Total duration', dur)}${kv('Severity', lab(M.SEVERITIES, i.severity))}${kv('Crisis', i.crisis.status === 'none' ? T('Not declared') : T('Declared'))}</div>
      ${i.impacts.length ? `<div class="table-wrap"><table><thead><tr><th>${T('Service')}</th><th>${T('RTO target')}</th><th>${T('Actual time')}</th><th>${T('Result')}</th></tr></thead><tbody>${i.impacts.map((x) => { const s = M.rtoState(x, i.started_at).code; return `<tr><td>${esc(x.name)}</td><td>${x.rto_hours == null ? '–' : hrs(x.rto_hours)}</td><td>${x.restored_at ? span(new Date(x.restored_at) - new Date(i.started_at)) : '–'}</td><td>${badge('r-' + s, T(RTO_LABEL[s]))}</td></tr>`; }).join('')}</tbody></table></div>` : ''}
      ${area('cause', 'Causes', 'What failed in the process or technology, without blaming people')}${area('worked', 'What worked', 'Plans, people and tools that helped')}${area('improve', 'What to improve', 'Including changes to the BIA, BCP or DRP')}
      <div class="row no-print" style="margin-top:.9rem">${r.done_at ? btn('reviewOpen', 'Reopen review') : btn('reviewDone', 'Complete review', 'btn-primary')}</div></section>
    ${actionsCard(i, 'followup', 'Improvement actions')}<section class="card"><h2>${T('Timeline')}</h2>${logList(i, M.sortedLog(i).reverse())}</section>`;
}

const TABS = [['', 'Response', tabLog], ['crisis', 'Crisis', tabCrisis], ['comms', 'Communication', tabComms], ['review', 'Review', tabReview]];
function pageIncident(id, tab = '') {
  const i = state.incidents.find((x) => x.id === id);
  if (!i) return `<div class="card empty"><h2>${T('Incident not found')}</h2><p>${T('It may be stored in another browser or belong to another company.')}</p><a href="#/">${T('Back to incidents')}</a></div>`;
  const cur = TABS.find((x) => x[0] === tab) || TABS[0], at = M.STATUSES.findIndex((s) => s.code === i.status);
  return `${people()}<p class="no-print" style="margin:0 0 .6rem"><a href="#/">← ${T('Back to incidents')}</a></p>
    ${i.crisis.status === 'active' ? `<div class="crisis-bar"><strong>${T('Crisis active')}</strong><span>${T('Leader')}: ${esc(i.roles.crisis_leader) || T('not assigned')}</span><span>${T('Declared')} ${fmt(i.crisis.declared_at)}</span><span class="spacer"></span>${btn('crisisOff', 'Close crisis', 'btn-sm')}</div>` : ''}
    <div class="page-head"><div style="min-width:0;flex:1 1 420px"><div class="row small" style="margin-bottom:.3rem">${badges(i)}<span class="muted">${i.ref} · ${lab(M.TYPES, i.type)}</span></div><h1>${esc(i.name)}</h1>
      <p class="muted">${T('Started')} ${fmt(i.started_at)} · ${T('Duration')}: ${i.resolved_at ? span(new Date(i.resolved_at) - new Date(i.started_at)) : since(i.started_at)}</p></div>
      ${M.isOpen(i) ? `<div class="row no-print"><label for="sev" style="margin:0">${T('Severity')}</label><select id="sev" data-chg="severity" style="width:auto">${options(M.SEVERITIES, i.severity)}</select>${btn('cancelInc', 'Cancel incident', 'btn-ghost btn-sm')}</div>` : btn('reopen', 'Reopen incident')}</div>
    ${i.status === 'cancelled' ? '' : `<ol class="steps">${M.STATUSES.map((s, n) => `<li class="${n < at ? 'past' : n === at ? 'now' : ''}"><button type="button" data-act="status" data-to="${s.code}" ${n === at ? 'aria-current="step"' : ''}>${T(s.label)}</button></li>`).join('')}</ol>`}
    <nav class="tabs" aria-label="${T('Sections')}">${TABS.map(([c, l]) => `<a href="#/i/${i.id}${c ? '/' + c : ''}" ${c === cur[0] ? 'aria-current="page"' : ''}>${T(l)}</a>`).join('')}</nav>${cur[2](i)}`;
}

function pageCatalog() {
  const im = state.imported;
  return `<div class="page-head"><div><h1>${T('Services and team')}</h1><p class="muted">${T('Prepare this before an incident: it feeds the RTO clocks and the names in every list.')}</p></div></div>
    <section class="card"><div class="page-head" style="margin:0 0 .6rem"><h2>${T('Services')}</h2><label class="btn btn-secondary btn-sm" style="margin:0">${T('Import TIA data file')}<input type="file" id="tia" accept=".json,application/json" hidden></label></div>
      ${im && !im.approved ? `<div class="alert alert-warn">${T('The imported TIA is not approved yet: its RTOs may change.')}</div>` : ''}
      ${state.catalog.length ? `<div class="table-wrap"><table><thead><tr><th>${T('Service')}</th><th>RTO</th><th>${T('Supports')}</th><th>${T('Depends on')}</th><th></th></tr></thead><tbody>${state.catalog.map((c) => `<tr><td>${esc(c.name)} ${c.missing ? badge('r-at_risk', T('Not in the last TIA')) : ''}</td><td>${c.rto_hours == null ? T('unknown') : hrs(c.rto_hours)}</td><td>${esc((c.processes || []).join(', '))}</td><td>${esc((c.depends_on || []).map((d) => state.catalog.find((x) => x.id === d)?.name).filter(Boolean).join(', '))}</td><td>${btn('delService', 'Remove', 'btn-ghost btn-sm', `data-id="${esc(c.id)}"`)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="muted">${T('No services yet. Import the TIA data file or add them one by one.')}</p>`}
      <form class="add" data-form="service"><div class="line"><div><label for="k-sn">${T('Service, system or process')}</label><input id="k-sn" name="name" required maxlength="200"></div><div><label for="k-sr">${T('RTO in hours')}</label><input id="k-sr" name="rto" inputmode="decimal"></div></div><div><button class="btn btn-secondary btn-sm">${T('Add')}</button></div></form></section>
    <section class="card"><h2>${T('Team')}</h2>${state.team.length ? `<div class="table-wrap"><table><thead><tr><th>${T('Name')}</th><th>${T('Role')}</th><th>${T('Work contact')}</th><th></th></tr></thead><tbody>${state.team.map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.role)}</td><td>${esc(p.contact)}</td><td>${btn('delPerson', 'Remove', 'btn-ghost btn-sm', `data-id="${p.id}"`)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="muted">${T('Nobody registered yet.')}</p>`}
      <form class="add" data-form="person"><div class="line"><div><label for="k-pn">${T('Name')}</label><input id="k-pn" name="name" required maxlength="120"></div><div><label for="k-pr">${T('Role')}</label><input id="k-pr" name="role" maxlength="120"></div></div><div><label for="k-pc">${T('Work contact')}</label><input id="k-pc" name="contact" maxlength="200"></div><div><button class="btn btn-secondary btn-sm">${T('Add')}</button></div></form></section>`;
}

// ---------- texts ----------
function sitrepText(i) {
  const last = M.sortedLog(i).find((e) => e.type === 'update'), dec = M.sortedLog(i).find((e) => e.type === 'decision');
  const line = (l, v) => `${t(l)}: ${v || '–'}`;
  return [`${i.exercise ? `[${t('Exercise').toUpperCase()}] ` : ''}${i.ref} · ${i.name}`, line('Status', t(M.labelOf(M.STATUSES, i.status))), line('Duration', span(Date.now() - new Date(i.started_at))),
    line('Affected services', i.impacts.map((x) => { const s = M.rtoState(x, i.started_at); return `${x.name} (${t(RTO_LABEL[s.code])}${!x.restored_at && s.deadline ? ', ' + leftText(s.deadline) : ''})`; }).join('; ')),
    line('Last update', last?.text), line('Last decision', dec?.text), line('Open actions', i.actions.filter((a) => a.kind === 'action' && !a.done_at).map((a) => a.text + (a.owner ? ` (${a.owner})` : '')).join('; ')),
    line('Decisions needed', '')].join('\n');
}
function commText(i, audience) {
  const v = { services: i.impacts.filter((x) => !x.restored_at).map((x) => x.name).join(', ') || t('[service]'), ref: i.ref };
  const body = t({
    staff: 'We are handling an incident that affects: {services}. The response team is working on it. Follow the instructions of your manager and do not share information outside the company. Next update: [time].',
    executives: 'Incident {ref} affects: {services}. Impact on the business: [impact]. What we are doing: [actions]. Decision needed: [decision or none]. Next update: [time].',
    customers: 'We identified an instability that may affect: {services}. Our team is working to restore normal operation. We are sorry for the inconvenience. Next update: [time and channel].',
    suppliers: 'We have an incident that affects: {services}. We need from you: [request]. Contact for this case: [name and phone]. Reference: {ref}.',
    press: 'We identified an instability in part of our services and activated our response team. We will share confirmed information through [official channel].',
  }[audience], v);
  return (i.exercise ? `[${t('Exercise').toUpperCase()}] ` : '') + body;
}

// ---------- dialogs ----------
function dialog(title, body, submit, onSubmit, cls = 'btn-primary') {
  const d = $('#dlg');
  d.innerHTML = `<form method="dialog" novalidate><h2 id="dlgTitle">${T(title)}</h2><div class="alert alert-error" role="alert" hidden style="margin:.8rem 0 0"></div>${body}<div class="foot"><button type="button" class="btn btn-secondary" data-close>${T('Back')}</button><button class="btn ${cls}">${T(submit)}</button></div></form>`;
  const form = d.querySelector('form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    try { onSubmit(new FormData(form), form); d.close(); render(); } catch (err) { const a = form.querySelector('[role=alert]'); a.textContent = t(err.message); a.hidden = false; a.scrollIntoView({ block: 'nearest' }); }
  });
  d.querySelector('[data-close]').onclick = () => d.close();
  d.showModal();
}
const pickServices = (skip = new Set()) => { const l = state.catalog.filter((c) => !skip.has(c.id)); return l.length ? `<div class="pick">${l.map((c) => `<label class="check"><input type="checkbox" name="svc" value="${esc(c.id)}"><span>${esc(c.name)} <span class="hint">${c.rto_hours == null ? T('No RTO recorded') : `RTO ${hrs(c.rto_hours)}`}</span></span></label>`).join('')}</div>` : ''; };
const newService = () => `<div class="grid-2">${field('sname', 'Another service', input('sname', 'maxlength="200"'))}${field('srto', 'RTO in hours', input('srto', 'inputmode="decimal"'))}</div>`;
function chosen(fd, s) {
  const list = fd.getAll('svc').map((id) => s.catalog.find((c) => c.id === id)).filter(Boolean);
  const name = M.text(fd.get('sname'), 200);
  if (name) list.push({ name, rto_hours: rto(fd.get('srto')) });
  return list;
}
function rto(v) { const h = M.hoursOrNull(v); if (h == null && String(v || '').trim()) throw new Error('The RTO must be a number of hours.'); return h; }
const whoWhy = (label) => `${field('by', label, input('by', `required list="people" maxlength="120" value="${esc(me())}"`))}${field('reason', 'Reason', '<textarea id="f-reason" name="reason" required maxlength="1000"></textarea>')}`;

function declareDialog() {
  dialog('Declare incident', `${people()}${field('name', 'What is happening?', input('name', `required maxlength="160" placeholder="${T('For example: payments failing at checkout')}"`))}
    <div class="grid-2">${field('type', 'Type', `<select id="f-type" name="type">${options(M.TYPES)}</select>`)}${field('severity', 'Severity', `<select id="f-severity" name="severity">${options(M.SEVERITIES, 'medium')}</select><span class="hint" id="sevHint"></span>`)}
    ${field('started_at', 'When it started', input('started_at', `type="datetime-local" required value="${localInput()}" max="${localInput()}"`))}${field('lead', 'Incident lead', input('lead', `list="people" maxlength="120" value="${esc(me())}"`))}</div>
    <p class="hint" style="margin:.3rem 0 0">${T('The RTO clock starts at the outage, not when the incident is declared.')}</p>
    ${state.catalog.length ? `<label>${T('Affected services')}</label>${pickServices()}` : ''}${newService()}
    ${field('summary', 'Summary', '<textarea id="f-summary" name="summary" maxlength="2000"></textarea>', '(optional)')}
    <label class="check"><input type="checkbox" name="exercise"><span>${T('This is an exercise')} <span class="hint">${T('It is marked everywhere and does not count in the indicators.')}</span></span></label>`, 'Declare incident', (fd) => {
    const { out } = store.change((s) => M.declareIncident(s, { ...Object.fromEntries(fd), exercise: fd.has('exercise'), started_at: toIso(fd.get('started_at')), impacts: chosen(fd, s) }, me()));
    location.hash = `#/i/${out.id}`;
  }, 'btn-danger');
  const hint = () => { $('#sevHint').textContent = t(M.SEVERITIES.find((x) => x.code === $('#f-severity').value).hint); };
  $('#f-severity').onchange = hint; hint();
}

// ---------- actions ----------
const curId = () => location.hash.split('/')[2];
const inc = (fn) => store.change((s) => { const i = s.incidents.find((x) => x.id === curId()); if (!i) throw new Error('Incident not found'); return fn(i, s); });
const current = () => state.incidents.find((x) => x.id === curId());
async function copy(txt) { try { await navigator.clipboard.writeText(txt); toast(t('Copied')); } catch { toast(t('The browser did not allow copying. Select the text and copy it.')); } }

const ACTS = {
  declare: () => { declareDialog(); return false; },
  demo: () => { const { out } = store.change((s) => loadDemo(s, lang)); location.hash = `#/i/${out.id}`; },
  demoOff: () => { dialog('Remove example', `<p>${T('This removes the example incidents, services and people. What you recorded yourself is kept.')}</p>`, 'Remove example', () => store.change(removeDemo), 'btn-danger'); return false; },
  status: (d) => inc((i) => M.setStatus(i, d.to, me())),
  reopen: () => inc((i) => M.setStatus(i, 'investigating', me())),
  cancelInc: () => { dialog('Cancel incident', `<p>${T('Use this for a false alarm or a duplicate. The record is kept and it leaves the indicators.')}</p>`, 'Cancel incident', () => inc((i) => M.setStatus(i, 'cancelled', me())), 'btn-danger'); return false; },
  addImpact: () => {
    dialog('Add service', pickServices(new Set(current().impacts.map((x) => x.ref_id))) + newService(), 'Add', (fd) => inc((i, s) => {
      const list = chosen(fd, s); if (!list.length) throw new Error('Choose or type a service.');
      for (const c of list) { i.impacts.push(M.toImpact(c)); M.log(i, 'impact', { name: M.text(c.name, 200) }, me()); }
    })); return false;
  },
  restore: (d) => { dialog('Mark as restored', field('at', 'When it came back', input('at', `type="datetime-local" required value="${localInput()}"`)), 'Mark as restored', (fd) => inc((i) => M.restore(i, d.id, toIso(fd.get('at')), me()))); return false; },
  unrestore: (d) => inc((i) => { const x = i.impacts.find((v) => v.id === d.id); x.restored_at = null; M.log(i, 'unrestored', { name: x.name }, me()); }),
  crisisOn: () => { dialog('Declare crisis', people() + whoWhy('Who declared it'), 'Declare crisis', (fd) => inc((i) => M.declareCrisis(i, { by: fd.get('by'), reason: fd.get('reason'), criteria: i.crisis.criteria }, me())), 'btn-danger'); return false; },
  crisisOff: () => { dialog('Close crisis', people() + whoWhy('Who closed it'), 'Close crisis', (fd) => inc((i) => M.closeCrisis(i, { by: fd.get('by'), reason: fd.get('reason') }, me()))); return false; },
  sitrep: () => {
    dialog('Situation report', `<p class="muted small">${T('Filled from the record. Check and complete it before sharing.')}</p><textarea name="text" required maxlength="6000" aria-label="${T('Situation report')}" style="min-height:260px">${esc(sitrepText(current()))}</textarea>`, 'Record and copy', (fd) => {
      const txt = M.text(fd.get('text'), 6000); inc((i) => { M.log(i, 'sitrep', { text: txt }, me()); i.crisis.last_sitrep_at = new Date().toISOString(); }); copy(txt);
    }); return false;
  },
  comm: (d) => {
    const i = current(), old = i.comms.find((x) => x.id === d.id), first = old?.audience || 'staff';
    dialog(old ? 'Edit message' : 'New message', `<div class="grid-2">${field('aud', 'Audience', `<select id="f-aud" name="audience">${options(M.AUDIENCES, first)}</select>`)}${field('channel', 'Channel', input('channel', `maxlength="120" value="${esc(old?.channel)}" placeholder="${T('Email, app, website...')}"`))}</div>
      ${field('ctext', 'Message', `<textarea id="f-ctext" name="text" required maxlength="6000" style="min-height:170px">${esc(old?.text ?? commText(i, first))}</textarea>`, 'Complete the parts in [brackets]')}`, 'Save draft', (fd) => {
      const v = { audience: fd.get('audience'), channel: M.text(fd.get('channel'), 120), text: M.text(fd.get('text'), 6000) };
      inc((x) => { const c = old && x.comms.find((y) => y.id === old.id); if (c?.status === 'draft') Object.assign(c, v); else x.comms.unshift({ id: M.newId('m'), status: 'draft', approved_by: '', sent_at: null, ...v }); });
    });
    // A new audience brings its own text, unless this one was already changed by hand.
    let base = old ? null : $('#f-ctext').value;
    $('#f-aud').onchange = (e) => { if (base !== null && $('#f-ctext').value === base) { base = commText(i, e.target.value); $('#f-ctext').value = base; } };
    return false;
  },
  commSet: (d) => inc((i) => {
    if (d.to === 'approved' && /\[[^\]]+\]/.test(i.comms.find((c) => c.id === d.id).text.replace(`[${t('Exercise').toUpperCase()}]`, ''))) throw new Error('Complete the parts in [brackets] before approving.');
    M.setCommStatus(i, d.id, d.to, me());
  }),
  copy: (d) => { copy(current().comms.find((c) => c.id === d.id).text); return false; },
  notice: () => {
    dialog('Add obligation', `${field('code', 'Obligation', `<select id="f-code" name="code">${options(M.OBLIGATIONS)}</select>`)}${field('aware', 'When the company became aware', input('aware', `type="datetime-local" required value="${localInput(current().declared_at)}"`))}
      <div class="grid-2" id="other" hidden>${field('oname', 'Name of the obligation', input('oname', 'maxlength="200"'))}${field('ohours', 'Deadline in hours', input('ohours', 'inputmode="decimal"'))}</div>`, 'Add', (fd) => {
      const code = fd.get('code'), aware_at = toIso(fd.get('aware')), name = M.text(fd.get('oname'), 200), due = M.obligationDue(code, aware_at, fd.get('ohours'));
      if (code === 'other' && (!name || !due)) throw new Error('Give the name and the deadline in hours.');
      inc((i) => i.notices.push({ id: M.newId('n'), code, name, aware_at, due, done_at: null }));
    });
    $('#f-code').onchange = (e) => { $('#other').hidden = e.target.value !== 'other'; }; return false;
  },
  noticeDone: (d) => inc((i) => { const n = i.notices.find((x) => x.id === d.id); n.done_at = new Date().toISOString(); M.log(i, 'notice', { obligation: n.code, name: n.name }, me()); }),
  reviewDone: () => inc((i) => { if (M.isOpen(i)) throw new Error('Resolve the incident before completing the review.'); if (!i.review.cause || !i.review.improve) throw new Error('Fill in the causes and what to improve.'); i.review.done_at = new Date().toISOString(); }),
  reviewOpen: () => inc((i) => { i.review.done_at = null; }),
  print: () => { document.querySelectorAll('.print-only').forEach((e) => { e.hidden = false; }); print(); document.querySelectorAll('.print-only').forEach((e) => { e.hidden = true; }); return false; },
  export: () => {
    const i = current(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(M.exportIncident(i, store.org), null, 2)], { type: 'application/json' }));
    a.download = `${i.ref.toLowerCase()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return false;
  },
  delService: (d) => store.change((s) => { s.catalog = s.catalog.filter((c) => c.id !== d.id); }),
  delPerson: (d) => store.change((s) => { s.team = s.team.filter((c) => c.id !== d.id); }),
};
const toggle = (list, code, on) => (on ? [...new Set([...list, code])] : list.filter((x) => x !== code));
const CHANGES = {
  severity: (e) => inc((i) => M.setSeverity(i, e.value, me())),
  role: (e) => inc((i) => { i.roles[e.dataset.role] = M.text(e.value, 120); }),
  action: (e) => inc((i) => { i.actions.find((a) => a.id === e.dataset.id).done_at = e.checked ? new Date().toISOString() : null; }),
  criterion: (e) => inc((i) => { i.crisis.criteria = toggle(i.crisis.criteria, e.dataset.code, e.checked); }),
  checklist: (e) => inc((i) => { i.crisis.checklist = toggle(i.crisis.checklist, e.dataset.code, e.checked); }),
  cadence: (e) => inc((i) => { i.crisis.cadence_min = +e.value; }),
  review: (e) => inc((i) => { i.review[e.dataset.k] = M.text(e.value, 8000); }),
};
const FORMS = {
  log: (fd) => inc((i) => { const at = toIso(fd.get('at')); if (at && new Date(at) > Date.now() + 60e3) throw new Error('The time cannot be in the future.'); M.log(i, fd.get('type'), { text: M.text(fd.get('text'), 4000), ...(fd.get('type') === 'decision' ? { owner: me() } : {}) }, me(), at || undefined); }),
  decision: (fd) => inc((i) => M.log(i, 'decision', { text: M.text(fd.get('text'), 4000), owner: M.text(fd.get('owner'), 120) }, me())),
  action: (fd, f) => inc((i) => i.actions.push({ id: M.newId('a'), kind: f.dataset.kind, text: M.text(fd.get('text')), owner: M.text(fd.get('owner'), 120), due: toIso(fd.get('due')), done_at: null })),
  service: (fd) => store.change((s) => s.catalog.push({ id: M.newId('c'), name: M.text(fd.get('name'), 200), kind: 'system', source: 'manual', missing: false, rto_hours: rto(fd.get('rto')), processes: [], depends_on: [] })),
  person: (fd) => store.change((s) => s.team.push({ id: M.newId('p'), name: M.text(fd.get('name'), 120), role: M.text(fd.get('role'), 120), contact: M.text(fd.get('contact'), 200) })),
};

// ---------- shell ----------
let toastTimer;
function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('show'), 4000); }
const attempt = (fn) => { $('#toast').classList.remove('show'); try { if (fn() !== false) render(); } catch (e) { toast(t(e.message)); render(); } };

function render() {
  try { state = store.load(); } catch { $('#app').innerHTML = `<div class="alert alert-error">${T('The data saved in this browser could not be read. Nothing was erased.')}</div>`; return; }
  const [, page, id, tab] = location.hash.split('/');
  // Text being typed and the focus survive a redraw caused by another action.
  const keep = Object.fromEntries([...document.querySelectorAll('#app [data-keep]')].map((e) => [e.id, e.value])), focus = document.activeElement?.id;
  document.documentElement.lang = LOCALE[lang];
  document.title = `Pilot Resilience · ${t('Incidents and crisis')}`;
  $('#moduleName').textContent = t('Incidents and crisis');
  $('#nav').innerHTML = `<a href="#/" ${page === 'catalog' ? '' : 'aria-current="page"'}>${T('Incidents')}</a><a href="#/catalog" ${page === 'catalog' ? 'aria-current="page"' : ''}>${T('Services and team')}</a><a href="../">${T('Suite')}</a>
    <input id="me" maxlength="120" value="${esc(me())}" placeholder="${T('Your name')}" aria-label="${T('Your name')}"><select id="lang" aria-label="${T('Language')}"><option value="en">EN</option><option value="pt">PT</option><option value="es">ES</option></select>`;
  $('#lang').value = lang;
  $('#app').innerHTML = page === 'i' ? pageIncident(id, tab) : page === 'catalog' ? pageCatalog() : pageHome();
  for (const [k, v] of Object.entries(keep)) { const e = document.getElementById(k); if (e && v) e.value = v; }
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) attempt(() => ACTS[b.dataset.act](b.dataset)); });
document.addEventListener('change', (e) => {
  const x = e.target;
  if (x.id === 'me') store.pref('pr-incidents-me', M.text(x.value, 120));
  else if (x.id === 'lang') { lang = x.value; store.pref('pr-suite-lang', lang); render(); }
  else if (x.id === 'tia') importFile(x.files[0]);
  // Redrawing after a text field would swallow the click that took the focus away from it.
  else if (x.dataset.chg) { if (['role', 'review'].includes(x.dataset.chg)) { try { CHANGES[x.dataset.chg](x); } catch (err) { toast(t(err.message)); } } else attempt(() => { CHANGES[x.dataset.chg](x); }); }
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]'); if (!f) return;
  e.preventDefault();
  try { FORMS[f.dataset.form](new FormData(f), f); f.reset(); render(); } catch (err) { toast(t(err.message)); }
});
async function importFile(file) {
  if (!file) return;
  let data; try { data = JSON.parse(await file.text()); } catch { data = null; }
  const run = (o) => store.change((s) => M.importTia(s, data, store.org, o)).out;
  try { toast(t('{n} services imported', { n: run() })); render(); } catch (e) {
    if (e.confirm) dialog('Import TIA data file', `<p>${T(e.message)}</p>`, 'Import', () => run({ allowNoOrg: true })); else { toast(t(e.message)); render(); }
  }
}
addEventListener('hashchange', () => { document.querySelectorAll('#app [data-keep]').forEach((e) => e.removeAttribute('data-keep')); if ($('#dlg').open) $('#dlg').close(); render(); scrollTo(0, 0); });
store.onOtherTab(() => { if (!$('#dlg').open) render(); });
render();

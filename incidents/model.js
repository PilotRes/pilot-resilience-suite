// Rules of the incident and crisis module. No DOM and no storage here, so a server can reuse this file.
// Codes never change; labels are the English text, translated in i18n.js.

export const SEVERITIES = [
  { code: 'critical', label: 'Critical', hint: 'Critical service stopped, safety at risk or broad external impact.' },
  { code: 'high', label: 'High', hint: 'Important service degraded or stopped, with a risk of missing the RTO.' },
  { code: 'medium', label: 'Medium', hint: 'Partial impact, with a workaround available.' },
  { code: 'low', label: 'Low', hint: 'Small impact, handled by the area itself.' },
];
export const STATUSES = [
  { code: 'triage', label: 'Triage' },
  { code: 'investigating', label: 'Investigating' },
  { code: 'fixing', label: 'Containing and fixing' },
  { code: 'monitoring', label: 'Monitoring' },
  { code: 'resolved', label: 'Resolved' },
];
export const CANCELLED = { code: 'cancelled', label: 'Cancelled (false alarm)' };
export const TYPES = [
  { code: 'it_outage', label: 'IT outage' },
  { code: 'cyber', label: 'Cyber attack' },
  { code: 'data', label: 'Data leak or loss' },
  { code: 'supplier', label: 'Supplier failure' },
  { code: 'facility', label: 'Facility, power or natural event' },
  { code: 'people', label: 'People unavailable' },
  { code: 'other', label: 'Other' },
];
export const ROLES = [
  { code: 'lead', label: 'Incident lead', duty: 'Coordinates the response and decides the next step.' },
  { code: 'technical', label: 'Technical lead', duty: 'Runs the diagnosis and the recovery.' },
  { code: 'communications', label: 'Communications lead', duty: 'Prepares and sends the approved messages.' },
  { code: 'scribe', label: 'Log keeper', duty: 'Records facts, times and decisions.' },
];
export const CRISIS_ROLES = [
  { code: 'crisis_leader', label: 'Crisis leader', duty: 'Chairs the committee and has the final decision.' },
  { code: 'continuity', label: 'Business continuity coordinator', duty: 'Activates the continuity and recovery plans.' },
  { code: 'security', label: 'Information security', duty: 'Contains cyber incidents and preserves evidence.' },
  { code: 'legal', label: 'Legal and compliance', duty: 'Assesses obligations and notifies the authorities.' },
  { code: 'hr', label: 'People and safety', duty: 'Looks after staff, safety and internal support.' },
  { code: 'business', label: 'Business representative', duty: 'Sets priorities and accepts the recovered services.' },
];
export const CRITERIA = [
  { code: 'safety', label: 'There is a risk to people’s lives or safety', decisive: true },
  { code: 'rto', label: 'A critical service will probably not return within its RTO' },
  { code: 'capacity', label: 'The impact goes beyond what the area or IT can handle alone' },
  { code: 'reputation', label: 'There is, or will be, press or social media attention' },
  { code: 'legal', label: 'Authorities, regulators or contracts may be involved' },
  { code: 'financial', label: 'The financial loss may be significant' },
  { code: 'spreading', label: 'The incident is spreading or its extent is unknown' },
];
export const CHECKLIST = [
  { code: 'safety', label: 'Confirm that people are safe' },
  { code: 'convene', label: 'Convene the crisis committee and open the meeting room' },
  { code: 'facts', label: 'Separate confirmed facts from assumptions' },
  { code: 'plans', label: 'Decide whether to activate the BCP and the DRP' },
  { code: 'spokesperson', label: 'Name one spokesperson and hold unapproved messages' },
  { code: 'legal', label: 'Check legal, regulatory and contractual deadlines' },
  { code: 'evidence', label: 'Preserve evidence and start the decision log' },
];
export const AUDIENCES = [
  { code: 'staff', label: 'Employees' },
  { code: 'executives', label: 'Management and board' },
  { code: 'customers', label: 'Customers' },
  { code: 'suppliers', label: 'Suppliers and partners' },
  { code: 'press', label: 'Press and social media' },
];
// Starting points only: whether an obligation applies, and from when, is a legal decision.
export const OBLIGATIONS = [
  { code: 'anpd', label: 'LGPD: notice to ANPD and data subjects (3 business days)', business_days: 3 },
  { code: 'gdpr', label: 'GDPR: notice to the authority (72 h)', hours: 72 },
  { code: 'nis2_early', label: 'NIS2: early warning (24 h)', hours: 24 },
  { code: 'nis2_notice', label: 'NIS2: incident notification (72 h)', hours: 72 },
  { code: 'dora', label: 'DORA: initial notification (4 h after classifying as major, at most 24 h from awareness)', hours: 24 },
  { code: 'other', label: 'Other obligation (contract, sector regulator)' },
];

export const HOUR = 3600e3;
const ms = (iso) => new Date(iso).getTime();
const iso = (n) => new Date(n).toISOString();
export const newId = (p) => p + '_' + Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, '0')).join('');
export const text = (v, max = 500) => String(v ?? '').trim().slice(0, max);
export const hoursOrNull = (v) => {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) && n >= 0 && n <= 8760 ? n : null;
};
export const labelOf = (list, code) => list.find((x) => x.code === code)?.label || code;
export const isOpen = (i) => i.status !== 'resolved' && i.status !== 'cancelled';

export const emptyState = () => ({ v: 1, seq: 0, incidents: [], catalog: [], team: [], imported: null });

/** The clock starts at the outage (same rule as the DRP), not when the incident was declared. */
export function rtoState(impact, startedAt, now = Date.now()) {
  if (impact.rto_hours == null) return { code: impact.restored_at ? 'restored' : 'unknown', deadline: null };
  const start = ms(startedAt), deadline = start + impact.rto_hours * HOUR;
  if (impact.restored_at) return { code: ms(impact.restored_at) <= deadline ? 'met' : 'missed', deadline };
  if (now > deadline) return { code: 'breached', deadline };
  return { code: now - start >= 0.75 * (deadline - start) ? 'at_risk' : 'on_track', deadline };
}
/** The open target that runs out first; null when nothing affected has a known RTO. */
export function nextTarget(inc, now = Date.now()) {
  return inc.impacts.filter((x) => !x.restored_at && x.rto_hours != null)
    .map((x) => ({ impact: x, ...rtoState(x, inc.started_at, now) }))
    .sort((a, b) => a.deadline - b.deadline)[0] || null;
}
/** Everything that stops when `ids` stop, directly or through other systems. */
export function dependents(catalog, ids) {
  const hit = new Set(ids);
  for (let grew = true; grew;) {
    grew = false;
    for (const c of catalog) if (!hit.has(c.id) && (c.depends_on || []).some((d) => hit.has(d))) { hit.add(c.id); grew = true; }
  }
  return catalog.filter((c) => hit.has(c.id) && !ids.includes(c.id));
}
export function crisisAdvice(codes) {
  if (codes.some((c) => CRITERIA.find((x) => x.code === c)?.decisive) || codes.length >= 2) return 'declare';
  return codes.length ? 'watch' : 'none';
}
/** End of the n-th business day after `from`. Holidays are not known, so the real deadline can only be later. */
export function addBusinessDays(from, n) {
  const d = new Date(from);
  while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; }
  d.setHours(23, 59, 0, 0);
  return d.toISOString();
}
export function obligationDue(code, awareAt, customHours) {
  const o = OBLIGATIONS.find((x) => x.code === code);
  if (o?.business_days) return addBusinessDays(awareAt, o.business_days);
  const h = o?.hours ?? hoursOrNull(customHours);
  return h == null ? null : iso(ms(awareAt) + h * HOUR);
}

/** Adds to the log. Entries are never changed or removed: a correction is a new entry. */
export function log(inc, type, data = {}, by = '', at = iso(Date.now())) {
  inc.timeline.push({ id: newId('e'), type, at, recorded_at: iso(Date.now()), by: text(by, 120), ...data });
}
export const sortedLog = (inc) => inc.timeline.map((e, n) => ({ e, n }))
  .sort((a, b) => ms(b.e.at) - ms(a.e.at) || b.n - a.n).map((x) => x.e);

export const toImpact = (c) => ({ id: newId('x'), ref_id: c.id || null, name: text(c.name, 200), kind: c.kind || 'system', rto_hours: hoursOrNull(c.rto_hours), restored_at: null });

export function declareIncident(state, f, by, now = Date.now()) {
  const name = text(f.name, 160);
  if (!name) throw new Error('Give the incident a name.');
  const started = f.started_at ? ms(f.started_at) : now;
  if (!(started <= now + 60e3)) throw new Error('The start cannot be in the future.');
  state.seq += 1;
  const inc = {
    id: newId('i'), ref: 'INC-' + String(state.seq).padStart(3, '0'), name,
    type: TYPES.some((x) => x.code === f.type) ? f.type : 'other',
    severity: SEVERITIES.some((x) => x.code === f.severity) ? f.severity : 'medium',
    status: 'triage', exercise: !!f.exercise, summary: text(f.summary, 2000),
    started_at: iso(Math.min(started, now)), declared_at: iso(now), resolved_at: null,
    roles: { lead: text(f.lead, 120) }, impacts: (f.impacts || []).map(toImpact),
    timeline: [], actions: [], comms: [], notices: [],
    crisis: { status: 'none', criteria: [], checklist: [], cadence_min: 60, last_sitrep_at: null, declared_at: null, closed_at: null, by: '', reason: '' },
    review: { cause: '', worked: '', improve: '', done_at: null },
  };
  log(inc, 'declared', { severity: inc.severity }, by, inc.declared_at);
  state.incidents.unshift(inc);
  return inc;
}

export function blockers(inc) {
  const out = [];
  if (inc.impacts.some((x) => !x.restored_at)) out.push('Mark every affected service as restored first.');
  if (inc.crisis.status === 'active') out.push('Close the crisis first.');
  return out;
}
export function setStatus(inc, status, by, now = Date.now()) {
  if (status === inc.status) return;
  if (status !== 'cancelled' && !STATUSES.some((x) => x.code === status)) throw new Error('Unknown status.');
  if (status === 'resolved') { const b = blockers(inc); if (b.length) throw new Error(b[0]); }
  if (status === 'cancelled' && inc.crisis.status === 'active') throw new Error('Close the crisis first.');
  const from = inc.status;
  inc.status = status;
  inc.resolved_at = isOpen(inc) ? null : iso(now);
  if (isOpen(inc)) inc.review.done_at = null;
  log(inc, 'status', { from, to: status }, by, iso(now));
}
export function setSeverity(inc, severity, by) {
  if (severity === inc.severity || !SEVERITIES.some((x) => x.code === severity)) return;
  log(inc, 'severity', { from: inc.severity, to: severity }, by);
  inc.severity = severity;
}
export function restore(inc, impactId, at, by, now = Date.now()) {
  const x = inc.impacts.find((v) => v.id === impactId);
  const n = at ? ms(at) : now;
  if (!x) return;
  // Date inputs have minute precision, so the start minute itself is valid.
  if (!(n >= ms(inc.started_at) - 60e3 && n <= now + 60e3)) throw new Error('The time must be between the start of the incident and now.');
  x.restored_at = iso(Math.max(ms(inc.started_at), Math.min(n, now)));
  log(inc, 'restored', { name: x.name, result: rtoState(x, inc.started_at, now).code }, by, x.restored_at);
}
export function declareCrisis(inc, { by, reason, criteria = [] }, recordedBy, now = Date.now()) {
  if (!isOpen(inc)) throw new Error('The incident is closed.');
  if (inc.crisis.status === 'active') return;
  if (!text(by) || !text(reason)) throw new Error('Say who declared the crisis and why.');
  Object.assign(inc.crisis, { status: 'active', by: text(by, 120), reason: text(reason, 1000), criteria, declared_at: iso(now), closed_at: null, last_sitrep_at: null });
  log(inc, 'crisis_on', { by_name: inc.crisis.by, text: inc.crisis.reason }, recordedBy, iso(now));
}
export function closeCrisis(inc, { by, reason }, recordedBy, now = Date.now()) {
  if (inc.crisis.status !== 'active') return;
  if (!text(by) || !text(reason)) throw new Error('Say who closed the crisis and why.');
  Object.assign(inc.crisis, { status: 'closed', closed_at: iso(now) });
  log(inc, 'crisis_off', { by_name: text(by, 120), text: text(reason, 1000) }, recordedBy, iso(now));
}
export const sitrepDue = (inc) => (inc.crisis.status === 'active'
  ? ms(inc.crisis.last_sitrep_at || inc.crisis.declared_at) + inc.crisis.cadence_min * 60e3 : null);

export function setCommStatus(inc, id, status, by) {
  const c = inc.comms.find((x) => x.id === id);
  if (!c) return;
  if (status === 'sent' && c.status !== 'approved') throw new Error('A message must be approved before it is sent.');
  if (status === 'approved' && !text(by)) throw new Error('Enter your name (top of the page) to approve a message.');
  c.status = status;
  if (status === 'approved') c.approved_by = text(by, 120);
  if (status === 'draft') c.approved_by = '';
  if (status === 'sent') c.sent_at = iso(Date.now());
  if (status !== 'draft') log(inc, 'comm_' + status, { audience: c.audience }, by);
}

/** Reads a TIA data file. Same rules as the DRP: another company is refused, imports never delete. */
export function importTia(state, file, org, { allowNoOrg = false } = {}) {
  if (file?.format !== 'pilot-resilience-tia' || !Array.isArray(file.components)) throw new Error('This is not a TIA data file.');
  if (file.org_ref && file.org_ref !== org) throw new Error('This file belongs to another company.');
  if (!file.org_ref && !allowNoOrg) { const e = new Error('This file does not say which company it belongs to. Import it anyway?'); e.confirm = true; throw e; }
  const rows = file.components.filter((c) => c && text(c.id) && text(c.name));
  const ids = new Set(rows.map((c) => c.id));
  for (const c of state.catalog) if (c.source === 'tia') c.missing = !ids.has(c.id);
  for (const c of rows) {
    const row = {
      id: text(c.id, 100), name: text(c.name, 200), kind: 'system', source: 'tia', missing: false,
      rto_hours: hoursOrNull(c.required?.rto_hours),
      processes: (Array.isArray(c.processes) ? c.processes : []).map((p) => text(p?.name, 200)).filter(Boolean),
      depends_on: (Array.isArray(c.depends_on) ? c.depends_on : []).filter((d) => ids.has(d)),
    };
    const old = state.catalog.find((x) => x.id === row.id);
    if (old) Object.assign(old, row); else state.catalog.push(row);
  }
  state.imported = { at: iso(Date.now()), approved: file.status === 'approved', count: rows.length };
  return rows.length;
}

/** Exercises never count in the indicators. */
export function indicators(state, now = Date.now()) {
  const real = state.incidents.filter((i) => !i.exercise);
  const open = real.filter(isOpen), done = real.filter((i) => i.status === 'resolved');
  const judged = done.flatMap((i) => i.impacts.map((x) => rtoState(x, i.started_at, now).code)).filter((c) => c === 'met' || c === 'missed');
  return {
    open: open.length,
    crisis: open.filter((i) => i.crisis.status === 'active').length,
    at_risk: open.flatMap((i) => i.impacts.map((x) => rtoState(x, i.started_at, now).code)).filter((c) => c === 'at_risk' || c === 'breached').length,
    mttr: done.length ? done.reduce((s, i) => s + ms(i.resolved_at) - ms(i.started_at), 0) / done.length : null,
    rto_met: judged.length ? judged.filter((c) => c === 'met').length / judged.length : null,
    overdue: real.flatMap((i) => i.actions).filter((a) => !a.done_at && a.due && ms(a.due) < now).length,
  };
}

/** Data for other modules. As in the DRP export, no people, contacts or free text of the log. */
export function exportIncident(inc, org) {
  const h = (x) => (x.restored_at ? Math.round((ms(x.restored_at) - ms(inc.started_at)) / HOUR * 100) / 100 : null);
  return {
    format: 'pilot-resilience-incident', version: 1, schema_version: '0.1', org_ref: org, incident_ref: inc.ref,
    name: inc.name, type: inc.type, severity: inc.severity, status: inc.status, exercise: inc.exercise,
    started_at: inc.started_at, declared_at: inc.declared_at, resolved_at: inc.resolved_at,
    crisis: { status: inc.crisis.status, declared_at: inc.crisis.declared_at, closed_at: inc.crisis.closed_at, criteria: inc.crisis.criteria },
    affected: inc.impacts.map((x) => ({ tia_id: x.ref_id, name: x.name, kind: x.kind, rto_hours: x.rto_hours, rto_achieved_hours: h(x), result: rtoState(x, inc.started_at).code })),
    exported_at: iso(Date.now()),
  };
}

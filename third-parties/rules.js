// Pure rules of the Third-Party Resilience module: no page or storage access, so they can be tested with Node.
export const STATUSES = ['tested', 'untested', 'partial', 'no', 'unknown'];
export const WITH_PLAN = ['tested', 'untested', 'partial'];
export const TYPES = ['alternative', 'manual', 'inhouse', 'stock', 'contract', 'other'];
export const PLAN_TYPES = [...TYPES, 'none']; // 'none' = no viable substitute, e.g. a central bank
const CRIT = ['Critical', 'High', 'Medium', 'Low'];
const BACKUP = 'pilot-resilience-third-parties';

export const keyOf = (name) => 's:' + String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
// null, '' and text are "not informed", never zero: a zero RTO would create false gaps.
const hours = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const oneOf = (v, list) => (list.includes(v) ? v : '');
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

const cleanRow = (r) => ({
  name: str(r.name, 200), criticality: oneOf(r.criticality, CRIT),
  rto: hours(r.rto_hours ?? r.rto), mtpd: hours(r.mtpd_hours ?? r.mtpd),
  suppliers: (Array.isArray(r.suppliers) ? r.suppliers : []).map((s) => str(s, 200)).filter(Boolean),
});
const cleanSource = (s) => ({
  ref: str(s.ref, 100), area: str(s.area, 200), organization: str(s.organization, 200),
  rows: (Array.isArray(s.rows) ? s.rows : []).filter(isObj).map(cleanRow).filter((r) => r.suppliers.length),
});
export const validDate = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : '');
export const cleanAnswer = (a) => ({
  status: oneOf(a.status, STATUSES), type: oneOf(a.type, TYPES), desc: str(a.desc, 4000), hours: hours(a.hours),
  tested: validDate(a.tested), planType: oneOf(a.planType, PLAN_TYPES), plan: str(a.plan, 4000),
});

export const emptyState = () => ({ sources: [], answers: {} });
export function cleanState(s) {
  const out = emptyState();
  if (!isObj(s)) return out;
  if (Array.isArray(s.sources)) out.sources = s.sources.filter(isObj).map(cleanSource).filter((x) => x.ref && x.rows.length);
  if (isObj(s.answers)) for (const [k, v] of Object.entries(s.answers)) if (k.startsWith('s:') && isObj(v)) out.answers[k] = cleanAnswer(v);
  return out;
}

export const buildBackup = (state, org) => ({ format: BACKUP, version: 1, org_ref: org, exported_at: new Date().toISOString(), ...state });

/** Reads a BIA export or a backup of this module. Throws Error('format' | 'version' | 'empty'). */
export function readFile(text) {
  let d;
  try { d = JSON.parse(String(text).replace(/^\uFEFF/, '')); } catch { throw new Error('format'); }
  if (!isObj(d) || !['pilot-resilience-bia', BACKUP].includes(d.format)) throw new Error('format');
  if (d.version !== 1) throw new Error('version');
  const org = str(d.org_ref, 64);
  if (d.format === BACKUP) return { kind: 'backup', org, state: cleanState(d) };
  const source = cleanSource({ ...d, ref: d.bia_ref });
  if (!source.ref) throw new Error('format');
  if (!source.rows.length) throw new Error('empty');
  return { kind: 'bia', org, approved: d.status === 'approved', source };
}

/** Keeps only the third parties the person allowed; nothing about the others is stored. */
export function filterSource(source, allowedKeys) {
  const rows = source.rows.map((r) => ({ ...r, suppliers: r.suppliers.filter((s) => allowedKeys.has(keyOf(s))) })).filter((r) => r.suppliers.length);
  return { ...source, rows };
}
/** Importing the same BIA again replaces its rows. Answers are kept. */
export function putSource(state, source) {
  const sources = state.sources.filter((s) => s.ref !== source.ref);
  return { ...state, sources: source.rows.length ? [...sources, source] : sources };
}

/** One entry per third party, most urgent first. */
export function listSuppliers(state) {
  const m = new Map();
  for (const s of state.sources) for (const r of s.rows) {
    const seen = new Set();
    for (const name of r.suppliers) {
      const key = keyOf(name);
      if (seen.has(key)) continue;
      seen.add(key);
      if (!m.has(key)) m.set(key, { key, name, processes: [] });
      m.get(key).processes.push({ name: r.name, area: s.area, criticality: r.criticality, rto: r.rto, mtpd: r.mtpd, ref: s.ref });
    }
  }
  const rank = (c) => (CRIT.includes(c) ? CRIT.indexOf(c) : CRIT.length);
  const list = [...m.values()].map((x) => {
    const rtos = x.processes.map((p) => p.rto).filter((v) => v !== null);
    const best = Math.min(...x.processes.map((p) => rank(p.criticality)));
    x.processes.sort((a, b) => (a.rto ?? Infinity) - (b.rto ?? Infinity));
    return { ...x, minRto: rtos.length ? Math.min(...rtos) : null, criticality: CRIT[best] || '' };
  });
  const r = (x) => x.minRto ?? Number.MAX_VALUE;
  return list.sort((a, b) => r(a) - r(b) || rank(a.criticality) - rank(b.criticality) || b.processes.length - a.processes.length || a.name.localeCompare(b.name));
}

export function olderThanYear(date, today) {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  return date < d.toISOString().slice(0, 10);
}

/** level: pending | gap | attention | ok. Findings carry a code and, for time gaps, the processes affected. */
export function assess(supplier, answer, today) {
  const a = answer || {};
  if (!a.status) return { level: 'pending', findings: [] };
  const f = [];
  const add = (level, code, processes) => f.push({ level, code, processes });
  if (a.status === 'no') add('gap', a.planType === 'none' ? 'nosub' : 'none');
  else if (a.status === 'unknown') add('attention', 'unknown');
  else {
    if (a.hours === null || a.hours === undefined) add('attention', 'notime');
    else {
      const overMtpd = supplier.processes.filter((p) => p.mtpd !== null && a.hours > p.mtpd);
      const overRto = supplier.processes.filter((p) => p.rto !== null && a.hours > p.rto && !overMtpd.includes(p));
      if (overMtpd.length) add('gap', 'overmtpd', overMtpd);
      if (overRto.length) add('gap', 'overrto', overRto);
      const noRto = supplier.processes.filter((p) => p.rto === null);
      if (noRto.length) add('attention', 'norto', noRto);
    }
    if (a.status === 'partial') add('attention', 'partial');
    if (!a.desc) add('attention', 'nodesc');
    if (a.status === 'untested') add('attention', 'untested');
    else if (!a.tested) add('attention', a.status === 'tested' ? 'nodate' : 'untested');
    else if (olderThanYear(a.tested, today)) add('attention', 'stale');
  }
  const level = f.some((x) => x.level === 'gap') ? 'gap' : f.length ? 'attention' : 'ok';
  return { level, findings: f };
}

/** Quotes every cell; a leading = + - @ is neutralized so a spreadsheet never runs it as a formula. */
export function toCsv(rows, sep) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return '\uFEFF' + rows.map((r) => r.map(cell).join(sep)).join('\r\n');
}

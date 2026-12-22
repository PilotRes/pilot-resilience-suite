import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../incidents/model.js';
import { DICT } from '../incidents/i18n.js';
import { loadDemo, removeDemo } from '../incidents/demo.js';
import { usedKeys } from '../tools/i18n-keys.js';

const H = M.HOUR, now = Date.now(), ago = (h) => new Date(now - h * H).toISOString();
const make = (f = {}) => { const s = M.emptyState(); return [s, M.declareIncident(s, { name: 'x', started_at: ago(2), impacts: [{ name: 'API', rto_hours: 4 }], ...f }, 'Ana', now)]; };

test('the RTO clock starts at the outage and never treats unknown as met', () => {
  const at = (rto, h, back) => M.rtoState({ rto_hours: rto, restored_at: back == null ? null : ago(back) }, ago(h), now).code;
  assert.equal(at(4, 2), 'on_track'); assert.equal(at(4, 3), 'at_risk'); assert.equal(at(4, 4.1), 'breached');
  assert.equal(at(4, 6, 3), 'met'); assert.equal(at(4, 6, 1), 'missed');
  assert.equal(at(null, 6), 'unknown'); assert.equal(at(null, 6, 1), 'restored');
  assert.equal(at(0, 1), 'breached');
});
test('an incident closes only with services restored and the crisis closed', () => {
  const [, i] = make();
  M.declareCrisis(i, { by: 'Ana', reason: 'r' }, 'Ana');
  assert.throws(() => M.setStatus(i, 'resolved', ''), /restored/);
  M.restore(i, i.impacts[0].id, null, '');
  assert.throws(() => M.setStatus(i, 'resolved', ''), /crisis/);
  assert.throws(() => M.closeCrisis(i, { by: '', reason: 'x' }, ''));
  M.closeCrisis(i, { by: 'Ana', reason: 'ok' }, '');
  M.setStatus(i, 'resolved', '');
  assert.ok(i.resolved_at);
  assert.throws(() => M.declareCrisis(i, { by: 'A', reason: 'r' }, ''), /closed/);
  M.setStatus(i, 'investigating', ''); assert.equal(i.resolved_at, null);
});
test('impossible times are refused', () => {
  assert.throws(() => make({ started_at: ago(-1) }), /future/);
  const [, i] = make();
  assert.throws(() => M.restore(i, i.impacts[0].id, ago(3), ''), /between/);
  assert.throws(() => M.restore(i, i.impacts[0].id, ago(-1), ''), /between/);
});
test('dependents are found through the whole chain, also with a loop', () => {
  const cat = [{ id: 'db', depends_on: ['web'] }, { id: 'api', depends_on: ['db'] }, { id: 'web', depends_on: ['api'] }, { id: 'hr', depends_on: [] }];
  assert.deepEqual(M.dependents(cat, ['db']).map((c) => c.id), ['api', 'web']);
});
test('crisis advice: safety alone is enough, otherwise two criteria', () => {
  assert.equal(M.crisisAdvice([]), 'none'); assert.equal(M.crisisAdvice(['rto']), 'watch');
  assert.equal(M.crisisAdvice(['rto', 'legal']), 'declare'); assert.equal(M.crisisAdvice(['safety']), 'declare');
});
test('obligation deadlines', () => {
  const day = (s) => { const d = new Date(M.obligationDue('anpd', s)); return [d.getMonth() + 1, d.getDate()]; };
  assert.deepEqual(day('2026-12-18T15:00:00'), [12, 23]); // Friday -> Wednesday
  assert.deepEqual(day('2026-12-19T15:00:00'), [12, 23]); // Saturday -> Wednesday
  assert.equal(new Date(M.obligationDue('gdpr', ago(0))) - now, 72 * H);
  assert.equal(M.obligationDue('other', ago(0), ''), null);
});
test('a message needs approval, by someone, before it is sent', () => {
  const [, i] = make(); i.comms.push({ id: 'm', status: 'draft', audience: 'staff' });
  assert.throws(() => M.setCommStatus(i, 'm', 'sent', 'Ana'), /approved/);
  assert.throws(() => M.setCommStatus(i, 'm', 'approved', ''), /name/);
  M.setCommStatus(i, 'm', 'approved', 'Ana'); M.setCommStatus(i, 'm', 'sent', 'Ana');
  assert.ok(i.comms[0].sent_at);
});
test('TIA import refuses another company, keeps what left and refreshes targets', () => {
  const s = M.emptyState(), c = (id, h, d = []) => ({ id, name: id, required: { rto_hours: h }, depends_on: d, processes: [{ name: 'P' }] });
  const f = (org_ref, components) => ({ format: 'pilot-resilience-tia', org_ref, status: 'draft', components });
  assert.throws(() => M.importTia(s, {}, 'acme'), /TIA/);
  assert.throws(() => M.importTia(s, f('other', []), 'acme'), /another company/);
  assert.throws(() => M.importTia(s, f(null, []), 'acme'), (e) => e.confirm === true);
  M.importTia(s, f('acme', [c('a', 2, ['b', 'ghost']), c('b', 4)]), 'acme');
  assert.deepEqual(s.catalog[0].depends_on, ['b']);
  M.importTia(s, f('acme', [c('a', 1)]), 'acme');
  assert.equal(s.catalog[0].rto_hours, 1); assert.equal(s.catalog[1].missing, true); assert.equal(s.imported.approved, false);
});
test('exercises stay out of the indicators and the export has no people', () => {
  const [s] = make({ exercise: true }); assert.equal(M.indicators(s).open, 0);
  const d = M.emptyState(), i = loadDemo(d, 'pt', now), k = M.indicators(d, now);
  assert.equal(k.open, 1); assert.equal(k.crisis, 1); assert.equal(k.rto_met, 1); assert.equal(k.overdue, 1);
  assert.doesNotMatch(JSON.stringify(M.exportIncident(i, 'acme')), /Ana|Bruno|Carla|Diego|example\.com/);
  M.declareIncident(d, { name: 'mine' }, '', now); removeDemo(d);
  assert.deepEqual([d.incidents.map((x) => x.name), d.catalog, d.team], [['mine'], [], []]);
});
test('every interface text has Portuguese and Spanish, with the same placeholders', () => {
  assert.deepEqual(usedKeys().filter((k) => !DICT[k]), []);
  const holes = (x) => (x.match(/\{\w+\}/g) || []).sort().join();
  for (const [k, v] of Object.entries(DICT)) { assert.equal(v.length, 2, k); for (const x of v) { assert.ok(x, k); assert.equal(holes(x), holes(k), k); } }
});

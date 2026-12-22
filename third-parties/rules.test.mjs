// Run with: node --test third-parties/rules.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './rules.js';

const T = '2026-12-22';
const bia = (over = {}) => ({ format: 'pilot-resilience-bia', version: 1, bia_ref: 'bia-1', org_ref: 'acme', status: 'approved', organization: 'Acme', area: 'Finance',
  rows: [
    { name: 'Payroll', criticality: 'Medium', rto_hours: 24, mtpd_hours: 72, suppliers: ['ADP', 'Itaú'] },
    { name: 'PIX', criticality: 'Critical', rto_hours: 2, mtpd_hours: 4, suppliers: ['ITAU ', 'AWS'] },
    { name: 'Filing', criticality: 'Low', rto_hours: null, mtpd_hours: null, suppliers: [] }], ...over });
const load = (o) => R.putSource(R.emptyState(), R.readFile(JSON.stringify(bia(o))).source);
const itau = () => R.listSuppliers(load()).find((s) => s.key === 's:itau');
const codes = (a) => R.assess(itau(), a, T).findings.map((f) => f.code);
const good = { status: 'tested', type: 'alternative', desc: 'Second bank', hours: 1, tested: '2026-06-01' };

test('groups the same third party across processes, most urgent first', () => {
  const l = R.listSuppliers(load());
  assert.deepEqual(l.map((s) => s.key), ['s:itau', 's:aws', 's:adp']);
  assert.equal(l[0].minRto, 2); assert.equal(l[0].criticality, 'Critical'); assert.equal(l[0].processes.length, 2);
});
test('missing RTO is not zero', () => {
  const s = R.listSuppliers(load({ rows: [{ name: 'X', rto_hours: null, mtpd_hours: null, suppliers: ['Z'] }] }))[0];
  assert.equal(s.minRto, null);
  assert.deepEqual(R.assess(s, good, T).findings.map((f) => f.code), ['norto']);
});
test('contingency levels', () => {
  assert.equal(R.assess(itau(), undefined, T).level, 'pending');
  assert.equal(R.assess(itau(), good, T).level, 'ok');
  assert.deepEqual(codes({ ...good, hours: 2 }), []); // equal to RTO meets it
  assert.deepEqual(codes({ ...good, hours: 3 }), ['overrto']);
  assert.deepEqual(codes({ ...good, hours: 30 }), ['overmtpd', 'overrto']);
  assert.deepEqual(codes({ ...good, hours: null }), ['notime']);
  assert.deepEqual(codes({ ...good, tested: '' }), ['nodate']);
  assert.deepEqual(codes({ ...good, tested: '2025-12-21' }), ['stale']);
  assert.deepEqual(codes({ ...good, tested: '2025-12-22' }), []);
  assert.deepEqual(codes({ ...good, status: 'untested' }), ['untested']);
  assert.deepEqual(codes({ status: 'no' }), ['none']);
  assert.deepEqual(codes({ status: 'no', planType: 'none' }), ['nosub']);
  assert.deepEqual(codes({ status: 'unknown' }), ['unknown']);
});
test('only allowed third parties are kept; importing again replaces and keeps answers', () => {
  let s = R.putSource(R.emptyState(), R.filterSource(R.readFile(JSON.stringify(bia())).source, new Set(['s:aws'])));
  assert.ok(!JSON.stringify(s).includes('ADP'));
  s.answers['s:aws'] = R.cleanAnswer(good);
  s = R.putSource(s, R.readFile(JSON.stringify(bia())).source);
  assert.equal(s.sources.length, 1); assert.equal(R.listSuppliers(s).length, 3); assert.equal(s.answers['s:aws'].desc, 'Second bank');
});
test('rejects other files', () => {
  for (const [t, e] of [['x', 'format'], ['{}', 'format'], [JSON.stringify(bia({ version: 2 })), 'version'], [JSON.stringify(bia({ rows: [] })), 'empty']]) assert.throws(() => R.readFile(t), { message: e });
});
test('backup round trip', () => {
  const s = load(); s.answers['s:itau'] = R.cleanAnswer(good);
  const b = R.readFile(JSON.stringify(R.buildBackup(s, 'acme')));
  assert.deepEqual(b.state, s); assert.equal(b.org, 'acme');
});
test('CSV cells are quoted and formulas neutralized', () => {
  assert.equal(R.toCsv([['=1+1', 'a"b']], ';'), '\uFEFF"\'=1+1";"a""b"');
});

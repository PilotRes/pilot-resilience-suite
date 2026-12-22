// Where the data lives. This prototype keeps it in the browser, one record per company.
// To move to a server, replace this file: nothing else reads or writes storage.
import { emptyState } from './model.js';

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const ORG_RE = /^[A-Za-z0-9._-]{1,64}$/;
const q = new URLSearchParams(location.search);

// The hub is on the same site, so its company code is the fallback when the link has none.
export const org = [q.get('org'), get('pr-suite-org-id')].find((v) => v && ORG_RE.test(v)) || 'local';
export const orgName = (q.get('org_name') || (q.get('org') ? '' : get('pr-suite-org')) || '').slice(0, 150);
const KEY = 'pr-incidents:' + org;

export function load() {
  const raw = get(KEY);
  if (!raw) return emptyState();
  return { ...emptyState(), ...JSON.parse(raw) };
}
/** Reads the latest data, applies the change and saves, so two open tabs do not erase each other. */
export function change(fn) {
  const state = load();
  const out = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { throw new Error('The browser could not save this. Check its storage settings.'); }
  return { state, out };
}
export const onOtherTab = (fn) => addEventListener('storage', (e) => { if (e.key === KEY) fn(); });
export const pref = (k, v) => { if (v === undefined) return get(k) || ''; try { localStorage.setItem(k, v); } catch { /* preference only */ } return v; };

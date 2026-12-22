// Lists the English texts used by the incident module: every quoted literal that reads like interface text.
import { readFileSync } from 'node:fs';

const IGNORE = new Set(['Content-Type', 'English', 'INC-', 'PT', 'ES', 'EN', 'CRM', 'RTO']);
export function usedKeys() {
  const out = new Set();
  for (const f of ['app.js', 'model.js', 'store.js']) {
    const src = readFileSync(new URL('../incidents/' + f, import.meta.url), 'utf8').replace(/^\s*(\/\/|\/?\*).*$/gm, '');
    for (const [, s] of src.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) {
      if (IGNORE.has(s) || /[<>=;$]|^\s|\s$/.test(s)) continue;
      if (/^(\(|\[|\{[a-z]+\} )?[A-Z][A-Za-z0-9]*[ a-z(:]/.test(s) || /^\{\w+\} \w/.test(s) || ['(optional)', '(recorded {time})', '[service]', 'after {time}', 'not assigned', 'unknown'].includes(s)) out.add(s);
    }
  }
  return [...out];
}
if (process.argv[1]?.endsWith('i18n-keys.js')) console.log(usedKeys().join('\n'));

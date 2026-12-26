import { formatChanges } from './actions.js';
import { sects } from './sects.js';
const sectOf = (id) => sects.find((s) => s.id === id);
const nameOf = (id) => sectOf(id)?.title.slice(0, 2) || '青岚';
const label = {
  life: '寿元',
  legacy: '香火',
  treasury: '财库',
  power: '战力',
  fame: '声望',
  morale: '人心',
  cultivation: '修为',
};
const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const mark = (text = '青岚') => `<i aria-hidden="true" class="seal">${text}</i>`;
const art = (kind, cls = '') => `<i aria-hidden="true" class="art ${esc(kind)} ${cls}"></i>`;
const out = (action, caption, cls = '', id = '', attr = '') =>
  `<button type="button" data-act="${action}" class="${cls}" data-id="${esc(id)}" ${attr}>${caption}</button>`;
const button = (action, text, cls = '') => out(action, `<span>${text}</span>`, 'big ' + cls);
const pressed = (v) => 'aria-pressed="' + !!v + '"';
const signed = (v) => (v < 0 ? '−' + -v : '+' + v);
const changes = (data) =>
  formatChanges(data)
    .sort((a, b) => Number(!!a.unit) - Number(!!b.unit))
    .map(
      ({ key, value, unit }) =>
        `<span class="${value < 0 ? 'down' : 'up'}">${label[key]} ${signed(value)}${unit}</span>`,
    )
    .join('');
export { sectOf, nameOf, label, esc, mark, art, out, button, pressed, signed, changes };

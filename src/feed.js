import { sects } from './sects.js';
import { sectOf, nameOf, out, art, pressed, changes, button } from './markup.js';
function feed(sect) {
  return `<div class="widget"><div class="scene"><div class="scene-copy">
  <span class="scene-lead">师父渡劫未归，仙盟十年后来审山。</span>
  <h2>这一世，能守青岚宗多少年？</h2><p>七名弟子，三十块灵石。你以何道立宗？</p></div></div>
  <div class="widget-actions"><div class="sects">${sects.map((s) => out('sect', art(s.id) + '<strong>' + nameOf(s.id) + '</strong>', 'sect', s.id, pressed(s.id === sect))).join('')}</div>
  <div class="w-change" aria-live="polite">${changes(sectOf(sect).change)}</div>${button('enter', '以' + nameOf(sect) + '立宗')}</div></div>`;
}

export function mountFeed(root, onEnter, requested) {
  let sect = sectOf(requested)?.id || sects[0].id;
  root.innerHTML = feed(sect);
  root.onclick = (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'enter') {
      onEnter(sect);
      return;
    }
    if (b.dataset.act === 'sect') {
      sect = b.dataset.id;
      root.innerHTML = feed(sect);
      if (!e.detail) root.querySelector('[aria-pressed=true]').focus();
    }
  };
}

import { mount } from './ui.js';

const root = document.querySelector('#app');
root.className = 'device';
mount(root, {
  storage: {
    get: (key) => localStorage.getItem(key),
    set: (key, value) => localStorage.setItem(key, value),
  },
  query: new URLSearchParams(location.search),
  clearQuery() {
    if (!location.search) return;
    try {
      history.replaceState(null, '', location.href.split('?')[0]);
    } catch {
      /* Some file viewers keep the original path. */
    }
  },
  async share(id, text) {
    const data = { title: '宗门掌门模拟器', text };
    if (/^https?:$/.test(location.protocol)) {
      const url = new URL('./index.html', location.href);
      url.searchParams.set('ending', id);
      data.url = url.href;
    }
    if (navigator.share) {
      await navigator.share(data);
      return 'shared';
    }
    await navigator.clipboard.writeText([text, data.url].filter(Boolean).join('\n'));
    return true;
  },
});

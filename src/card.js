import { mountFeed } from './feed.js';
const root = document.querySelector('#app');
root.className = 'device feedwrap';
mountFeed(
  root,
  (sect) => {
    const url = new URL('./index.html', location.href);
    url.searchParams.set('sect', sect);
    url.searchParams.set('entry', Date.now().toString(36));
    location.assign(url);
  },
  new URLSearchParams(location.search).get('sect'),
);

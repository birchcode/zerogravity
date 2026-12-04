import { mountZeroGravity } from './app.mjs';

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

mountZeroGravity(document.getElementById('root'), {
  apiBase: '',
});

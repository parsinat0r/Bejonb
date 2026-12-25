import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';
import { registerServiceWorker } from './lib/services/pwa';
import { applyPreferences, watchPreferences } from './lib/settings/theme-runtime.svelte';
import { app } from './lib/state/app.svelte';

const target = document.getElementById('app')!;

async function start() {
  const slowTimer = window.setTimeout(() => {
    const status = document.createElement('p');
    status.className = 'app-shell';
    status.setAttribute('role', 'status');
    status.textContent = 'در حال آماده‌سازی بجنب…';
    target.replaceChildren(status);
  }, 250);
  try {
    await app.boot();
  } catch {
    window.clearTimeout(slowTimer);
    const alert = document.createElement('main');
    alert.className = 'app-shell';
    alert.setAttribute('role', 'alert');
    alert.textContent = 'داده‌های برنامه باز نشد.';
    const retry = document.createElement('button');
    retry.className = 'shell-action';
    retry.type = 'button';
    retry.textContent = 'تلاش دوباره';
    retry.addEventListener('click', () => window.location.reload());
    alert.append(retry);
    target.replaceChildren(alert);
    return;
  }
  window.clearTimeout(slowTimer);

  applyPreferences(app.webPreferences);
  watchPreferences(() => app.webPreferences);
  target.replaceChildren();
  mount(App, { target });

  // Registration waits until after the shell paints. Updates still wait for consent.
  registerServiceWorker(() => {});
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  (window as unknown as { __bejonbInstallEvent?: Event }).__bejonbInstallEvent = e;
});
window.addEventListener('appinstalled', () => {
  (window as unknown as { __bejonbInstallEvent?: Event | null }).__bejonbInstallEvent = null;
});

void start();

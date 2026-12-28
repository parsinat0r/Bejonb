import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';
import { registerServiceWorker } from './lib/services/pwa';
import { applyPreferences, watchPreferences } from './lib/settings/theme-runtime.svelte';
import { app } from './lib/state/app.svelte';

const installWindow = window as Window & { __bejonbInstallEvent?: Event | null; __bejonbInstalled?: boolean };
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
  if (window.self !== window.top || installWindow.__bejonbInstalled || !matchMedia('(display-mode: browser)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone) return;
  e.preventDefault();
  if (installWindow.__bejonbInstallEvent !== undefined) return;
  installWindow.__bejonbInstallEvent = e;
  window.dispatchEvent(new Event('bejonb-install-available'));
});
window.addEventListener('appinstalled', () => {
  installWindow.__bejonbInstallEvent = null;
  installWindow.__bejonbInstalled = true;
  void import('./lib/data/guidance').then(({ writeInstallState }) =>
    writeInstallState({ version: 1, installed: true, suppressed: false, lastShownAt: null, nextEligibleDate: null }),
  ).catch(() => {});
});

void start();

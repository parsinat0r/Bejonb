import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';
import { registerServiceWorker } from './lib/services/pwa';
import { applyPreferences, watchPreferences } from './lib/settings/theme-runtime.svelte';
import { app } from './lib/state/app.svelte';

const target = document.getElementById('app')!;

async function start() {
  try {
    await app.boot();
  } catch {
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

  applyPreferences(app.webPreferences);
  watchPreferences(() => app.webPreferences);
  target.replaceChildren();
  mount(App, { target });

  // Registration waits until after the shell paints. Updates still wait for consent.
  registerServiceWorker(() => {});
}

void start();

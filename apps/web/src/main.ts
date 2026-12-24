import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';
import { registerServiceWorker } from './lib/services/pwa';

mount(App, { target: document.getElementById('app')! });

// The update snackbar (later milestone) subscribes to `updateReady`; at this
// stage registration is wired and pending updates stay behind the store flag.
registerServiceWorker(() => {});

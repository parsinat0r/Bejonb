import { mount } from 'svelte';
import './../../../src/app.css';
import GestureFixture from './GestureFixture.svelte';

mount(GestureFixture, { target: document.getElementById('fixture')! });

import { mountApp } from './app.ts';
import './styles.css';

const root = document.querySelector<HTMLElement>('#app');
if (root === null) throw new Error('Element #app fehlt.');
mountApp(root);

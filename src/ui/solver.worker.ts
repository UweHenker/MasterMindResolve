import type { RatedGuess } from '../core/candidates.ts';
import { suggestGuess } from '../core/strategy.ts';

// Rechnet außerhalb des UI-Threads, damit die Oberfläche bedienbar bleibt.
addEventListener('message', (event: MessageEvent<{ id: number; history: RatedGuess[] }>) => {
  const { id, history } = event.data;
  postMessage({ id, guess: suggestGuess(history) });
});

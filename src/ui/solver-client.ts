import type { Code } from '../core/rules.ts';
import type { RatedGuess } from '../core/candidates.ts';
import SolverWorker from './solver.worker.ts?worker&inline';

export interface SolverClient {
  request(id: number, history: readonly RatedGuess[]): void;
}

export function createSolverClient(
  onSuggestion: (id: number, guess: Code) => void,
  onFailure: (id: number) => void,
): SolverClient {
  let worker: Worker | null = null;
  let latestId = 0;

  const start = (): Worker => {
    const created = new SolverWorker();
    created.addEventListener('message', (event: MessageEvent<{ id: number; guess: Code }>) => {
      onSuggestion(event.data.id, event.data.guess);
    });
    created.addEventListener('error', () => {
      // Beim nächsten Versuch mit einem frischen Worker beginnen.
      created.terminate();
      if (worker === created) worker = null;
      onFailure(latestId);
    });
    return created;
  };

  return {
    request(id, history) {
      latestId = id;
      try {
        worker ??= start();
        worker.postMessage({
          id,
          history: history.map(({ guess, feedback }) => ({ guess, feedback })),
        });
      } catch {
        onFailure(id);
      }
    },
  };
}

import { useEffect, useRef } from 'react';

export type DemoStep = {
  setter: (value: string) => void;
  valueToSet: string;
  /** Delay between characters in ms */
  timing: number;
};

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException('Aborted', 'AbortError'));

    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    }

    signal.addEventListener('abort', onAbort, { once: true });
  });

/**
 * Types each step's `valueToSet` character-by-character into its `setter`,
 * waiting `nextTiming` ms between steps.
 * Returns a cancel function.
 */
export async function runDemoSequence(
  steps: DemoStep[],
  nextTiming: number,
  signal?: AbortSignal
): Promise<void> {
  const controller = new AbortController();
  const effectiveSignal = signal ?? controller.signal;

  try {
    for (let i = 0; i < steps.length; i++) {
      const { setter, valueToSet, timing } = steps[i];

      // Reset before typing (remove if you want to append)
      setter('');

      // Use Array.from so emojis / surrogate pairs don't split mid-character
      const chars = Array.from(valueToSet);
      let current = '';

      for (const char of chars) {
        if (effectiveSignal.aborted) return;
        current += char;
        setter(current);
        await sleep(timing, effectiveSignal);
      }

      if (i < steps.length - 1 && nextTiming > 0) {
        await sleep(nextTiming, effectiveSignal);
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return;
    }
    throw err;
  }
}

/**
 * Registers Ctrl+D to run the demo sequence.
 * Safe to call inside useEffect(() => { ... }, []).
 */
export function registerDemoShortcut(
  steps: DemoStep[],
  nextTiming: number,
  options?: { allowMetaKey?: boolean; preventDefault?: boolean }
): () => void {
  const { allowMetaKey = false, preventDefault = true } = options ?? {};

  let activeController: AbortController | null = null;

  const onKeyDown = (e: KeyboardEvent) => {
    const isDemoCombo =
      e.key.toLowerCase() === 'd' &&
      !e.altKey &&
      !e.shiftKey &&
      (e.ctrlKey || (allowMetaKey && e.metaKey));

    if (!isDemoCombo) return;

    if (preventDefault) {
      e.preventDefault();
    }

    // Restart cleanly if triggered again mid-demo
    activeController?.abort();
    activeController = new AbortController();

    void runDemoSequence(steps, nextTiming, activeController.signal);
  };

  window.addEventListener('keydown', onKeyDown);

  return () => {
    activeController?.abort();
    window.removeEventListener('keydown', onKeyDown);
  };
}
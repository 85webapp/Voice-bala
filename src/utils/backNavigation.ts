import { useEffect, useRef } from 'react';

interface BackStackEntry {
  id: number;
  onBackRef: { current: () => void };
}

const backStack: BackStackEntry[] = [];
let nextEntryId = 1;
let initialized = false;
let browserDepth = 0;
let syncScheduled = false;
let pendingReconcileResolve: (() => void) | null = null;
let syncChain: Promise<void> = Promise.resolve();

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.history !== 'undefined';
}

function navigateHistoryBackAndWait(steps: number): Promise<void> {
  if (!isBrowser() || steps <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      pendingReconcileResolve = null;
      browserDepth = Math.max(0, browserDepth - steps);
      resolve();
    };
    pendingReconcileResolve = finish;
    try {
      window.history.go(-steps);
    } catch {
      finish();
      return;
    }
    window.setTimeout(finish, 180);
  });
}

function scheduleHistorySync(): void {
  if (!isBrowser() || syncScheduled) return;
  syncScheduled = true;
  queueMicrotask(() => {
    syncScheduled = false;
    syncChain = syncChain.then(async () => {
      if (!isBrowser()) return;
      const targetDepth = backStack.length;
      if (targetDepth > browserDepth) {
        while (browserDepth < targetDepth) {
          browserDepth += 1;
          try {
            window.history.pushState(
              {
                ...(window.history.state && typeof window.history.state === 'object'
                  ? window.history.state
                  : {}),
                __ctcBack: true,
                __ctcDepth: browserDepth
              },
              ''
            );
          } catch {
            break;
          }
        }
      } else if (targetDepth < browserDepth) {
        const delta = browserDepth - targetDepth;
        await navigateHistoryBackAndWait(delta);
      }
    });
  });
}

function ensureInitialized(): void {
  if (!isBrowser() || initialized) return;
  initialized = true;

  try {
    const existing =
      window.history.state && typeof window.history.state === 'object'
        ? window.history.state
        : {};
    if (existing.__ctcBack !== true) {
      window.history.replaceState(
        { ...existing, __ctcBack: true, __ctcDepth: 0 },
        ''
      );
      browserDepth = 0;
    } else {
      browserDepth =
        typeof existing.__ctcDepth === 'number' && existing.__ctcDepth >= 0
          ? existing.__ctcDepth
          : 0;
    }
  } catch {
    browserDepth = 0;
  }

  window.addEventListener('popstate', (event: PopStateEvent) => {
    if (pendingReconcileResolve) {
      const resolve = pendingReconcileResolve;
      resolve();
      return;
    }

    const nextDepth =
      event.state && typeof event.state.__ctcDepth === 'number' && event.state.__ctcDepth >= 0
        ? event.state.__ctcDepth
        : Math.max(0, browserDepth - 1);

    const stepsBack = Math.max(1, browserDepth - nextDepth);
    browserDepth = nextDepth;

    for (let i = 0; i < stepsBack; i++) {
      if (backStack.length === 0) break;
      const top = backStack.pop();
      if (top) {
        try {
          top.onBackRef.current();
        } catch (err) {
          console.error('[BackNavigation] Error in step handler:', err);
        }
      }
    }

    // Re-sync if stack still differs from browserDepth after callbacks run
    scheduleHistorySync();
  });
}

/**
 * Registers a single step onto the LIFO hardware Back-button stack while `isActive` is true.
 * One phone/browser Back press unwinds strictly the topmost active step without exiting the app.
 */
export function useBackStep(isActive: boolean, onBack: () => void): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!isActive || !isBrowser()) return;
    ensureInitialized();

    const id = nextEntryId++;
    backStack.push({ id, onBackRef });
    scheduleHistorySync();

    return () => {
      const idx = backStack.findIndex((entry) => entry.id === id);
      if (idx !== -1) {
        backStack.splice(idx, 1);
        scheduleHistorySync();
      }
    };
  }, [isActive]);
}

/**
 * Registers `depth` sequential steps onto the hardware Back-button stack (e.g. for multi-page wizards).
 * Pressing phone Back steps backwards one page at a time until depth reaches 0.
 */
export function useBackDepth(depth: number, onStepBack: () => void): void {
  const safeDepth = Math.max(0, Math.min(10, Math.floor(depth)));
  useBackStep(safeDepth >= 1, onStepBack);
  useBackStep(safeDepth >= 2, onStepBack);
  useBackStep(safeDepth >= 3, onStepBack);
  useBackStep(safeDepth >= 4, onStepBack);
  useBackStep(safeDepth >= 5, onStepBack);
  useBackStep(safeDepth >= 6, onStepBack);
}

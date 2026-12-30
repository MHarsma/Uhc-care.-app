"use client";

import * as React from "react";

/**
 * Shared "instant checkbox" behavior for any boolean that is toggled via an
 * async request: flip the UI immediately, send the request, and snap back to
 * the previous value if the request fails.
 *
 * This exact state machine (local isDone/isPending state + resync-on-prop-
 * change + optimistic flip + revert-on-error) was copy-pasted independently
 * in `components/dashboard/task-item.tsx`, `components/android/android-task-item.tsx`,
 * and `ModernTaskCard` inside `components/dashboard-shell.tsx`. All three
 * now use this hook instead.
 */
export function useOptimisticToggle(
  value: boolean,
  onToggle: () => Promise<void>,
  errorLabel = "Failed to toggle:"
) {
  const [optimisticValue, setOptimisticValue] = React.useState(value);
  const [prevValue, setPrevValue] = React.useState(value);
  const [isPending, setIsPending] = React.useState(false);

  // Resync if the underlying value changes from outside (e.g. a refetch).
  // Adjusted during render (rather than in a useEffect) to avoid an extra
  // commit/paint of the stale value first.
  if (value !== prevValue) {
    setPrevValue(value);
    setOptimisticValue(value);
  }

  const toggle = async () => {
    if (isPending) return;

    const next = !optimisticValue;
    setOptimisticValue(next);
    setIsPending(true);

    try {
      await onToggle();
    } catch (err) {
      setOptimisticValue(!next);
      console.error(errorLabel, err);
    } finally {
      setIsPending(false);
    }
  };

  return { value: optimisticValue, isPending, toggle };
}

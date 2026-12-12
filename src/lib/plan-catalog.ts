import { useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { PlansService } from '@/services/plans.service';
import { whenIdle } from '@/lib/idle';
import {
  getPlanCatalog, getPlanCatalogVersion, setPlanCatalog, subscribePlanCatalog,
} from '@/lib/subscription';

let inFlight: Promise<void> | null = null;
let loadedAt = 0;
/** A focus refresh within this long of the last load is skipped. */
const REFRESH_AFTER_MS = 60_000;

/** Loads the plan catalog from the database; concurrent callers share one request. */
export function loadPlanCatalog(): Promise<void> {
  inFlight ??= PlansService.getCatalog()
    .then(plans => {
      loadedAt = Date.now();
      if (plans.length) setPlanCatalog(plans);
    })
    .catch(() => {
      // Keep the built-in plans; the database still enforces the real limits.
    })
    .finally(() => { inFlight = null; });
  return inFlight;
}

/** Re-renders when the catalog changes and returns the current plans. */
export function usePlanCatalog() {
  useSyncExternalStore(subscribePlanCatalog, getPlanCatalogVersion, getPlanCatalogVersion);
  return getPlanCatalog();
}

/**
 * Mounted once in App: loads the catalog and refreshes it when the window regains focus.
 * The landing page (/) never reads it, so it waits until the visitor goes elsewhere.
 */
export function PlanCatalogLoader() {
  const onLanding = useLocation().pathname === '/';
  useEffect(() => {
    if (onLanding) return;
    // Not needed for the first paint; the built-in plans cover the moment until it arrives.
    const cancel = whenIdle(() => {
      if (!loadedAt) void loadPlanCatalog();
    }, 2000);
    const onFocus = () => {
      if (Date.now() - loadedAt > REFRESH_AFTER_MS) void loadPlanCatalog();
    };
    window.addEventListener('focus', onFocus);
    return () => { cancel(); window.removeEventListener('focus', onFocus); };
  }, [onLanding]);
  return null;
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useLocation } from "react-router-dom";
import {
  EXPERIMENTS,
  getOrCreateVisitorId,
  loadInitialAssignments,
  saveAssignments,
} from "../growth/experiments";
import {
  createEventRecord,
  loadStoredEvents,
  saveStoredEvents,
} from "../growth/analytics";

const GrowthContext = createContext(null);

export function GrowthProvider({ children }) {
  const location = useLocation();
  const [visitorId] = useState(() => getOrCreateVisitorId());
  const [assignments, setAssignments] = useState(() =>
    loadInitialAssignments(location.search),
  );
  const [events, setEvents] = useState(() => loadStoredEvents());
  const [isQaOpen, setIsQaOpen] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get("qa") === "1" || params.get("growth_qa") === "1";
  });

  // Derive effective assignments with any URL query param overrides applied
  const effectiveAssignments = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const globalOverride = params.get("variant");
    const hasSpecific = EXPERIMENTS.some((exp) => params.has(exp.id));

    if (!globalOverride && !hasSpecific) {
      return assignments;
    }

    const next = { ...assignments };
    for (const exp of EXPERIMENTS) {
      const specific = params.get(exp.id);
      if (specific === "control" || specific === "variant_b") {
        next[exp.id] = specific;
      } else if (globalOverride === "control" || globalOverride === "variant_b") {
        next[exp.id] = globalOverride;
      }
    }
    return next;
  }, [assignments, location.search]);

  useEffect(() => {
    saveAssignments(effectiveAssignments);
  }, [effectiveAssignments]);

  const getVariant = useCallback(
    (experimentId) => effectiveAssignments[experimentId] || "control",
    [effectiveAssignments],
  );

  const setOverride = useCallback((experimentId, variant) => {
    if (variant !== "control" && variant !== "variant_b") return;
    setAssignments((prev) => {
      const next = { ...prev, [experimentId]: variant };
      saveAssignments(next);
      return next;
    });
  }, []);

  const setAllVariants = useCallback((variant) => {
    if (variant !== "control" && variant !== "variant_b") return;
    const next = {};
    for (const exp of EXPERIMENTS) {
      next[exp.id] = variant;
    }
    saveAssignments(next);
    setAssignments(next);
  }, []);

  const trackEvent = useCallback(
    (name, properties = {}) => {
      const record = createEventRecord({
        name,
        properties,
        assignments: effectiveAssignments,
        visitorId,
      });
      setEvents((prev) => {
        const next = [record, ...prev].slice(0, 200);
        saveStoredEvents(next);
        return next;
      });
    },
    [effectiveAssignments, visitorId],
  );

  const clearEvents = useCallback(() => {
    setEvents([]);
    saveStoredEvents([]);
  }, []);

  const value = useMemo(
    () => ({
      visitorId,
      experiments: EXPERIMENTS,
      assignments: effectiveAssignments,
      getVariant,
      setOverride,
      setAllVariants,
      events,
      trackEvent,
      clearEvents,
      isQaOpen,
      setIsQaOpen,
    }),
    [
      visitorId,
      effectiveAssignments,
      getVariant,
      setOverride,
      setAllVariants,
      events,
      trackEvent,
      clearEvents,
      isQaOpen,
    ],
  );

  return (
    <GrowthContext.Provider value={value}>{children}</GrowthContext.Provider>
  );
}

export function useGrowth() {
  const ctx = useContext(GrowthContext);
  if (!ctx) {
    throw new Error("useGrowth must be used inside GrowthProvider");
  }
  return ctx;
}

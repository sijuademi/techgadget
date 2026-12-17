const EVENTS_KEY = "sijutech_growth_events";
const MAX_EVENTS = 200;

export const FUNNEL_STEPS = [
  { event: "landing_viewed", label: "Landing Page Viewed" },
  { event: "product_viewed", label: "Product Viewed" },
  { event: "add_to_cart", label: "Added to Cart" },
  { event: "cart_viewed", label: "Cart Viewed" },
  { event: "checkout_started", label: "Checkout Started" },
  { event: "order_completed", label: "Order Completed" },
];

export function loadStoredEvents() {
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredEvents(events) {
  try {
    localStorage.setItem(EVENTS_KEY, JSON.stringify(events.slice(0, MAX_EVENTS)));
  } catch {
    // Ignore storage errors
  }
}

export function createEventRecord({ name, properties = {}, assignments = {}, visitorId }) {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name,
    timestamp: new Date().toISOString(),
    visitorId,
    assignments: { ...assignments },
    properties,
  };
}

export function summarizeExperimentFromEvents(experiment, events) {
  const summary = {
    control: { visitors: 0, conversions: 0 },
    variant_b: { visitors: 0, conversions: 0 },
  };

  for (const evt of events) {
    const variant = evt.assignments?.[experiment.id];
    if (variant !== "control" && variant !== "variant_b") continue;

    if (evt.name === experiment.exposureEvent) {
      summary[variant].visitors += 1;
    } else if (evt.name === experiment.primaryEvent) {
      summary[variant].conversions += 1;
    }
  }

  return summary;
}

export function summarizeFunnelFromEvents(events) {
  const counts = {};
  for (const step of FUNNEL_STEPS) {
    counts[step.event] = 0;
  }
  for (const evt of events) {
    if (Object.prototype.hasOwnProperty.call(counts, evt.name)) {
      counts[evt.name] += 1;
    }
  }
  return FUNNEL_STEPS.map((step, index) => {
    const count = counts[step.event];
    const prevCount = index === 0 ? count : counts[FUNNEL_STEPS[index - 1].event];
    const stepRate = prevCount > 0 ? count / prevCount : 0;
    return {
      ...step,
      count,
      stepRate: index === 0 ? 1 : stepRate,
    };
  });
}

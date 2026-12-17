export const EXPERIMENTS = [
  {
    id: "exp_hero_value_prop",
    name: "Hero Value Prop & Social Proof",
    surface: "Home — Hero Banner",
    status: "RUNNING",
    hypothesis:
      "If we replace the generic hero copy with a benefit-driven headline, social proof rating, and clear delivery/warranty trust signals, then landing-to-product view rate will increase because first-time visitors immediately understand why to trust SijuTech.",
    primaryMetric: "Landing → Product View Rate",
    primaryEvent: "product_viewed",
    exposureEvent: "landing_viewed",
    guardrailMetric: "Add-to-Cart Rate",
    variants: {
      control: {
        key: "control",
        label: "Control (Original)",
        summary: "Generic headline ('Discover the Future of Tech') with standard Shop Now button.",
      },
      variant_b: {
        key: "variant_b",
        label: "Variant B (Social Proof + Trust)",
        summary:
          "4.9★ social proof badge, benefit-led headline, shipping/warranty trust strip, and scroll-to-catalog CTA.",
      },
    },
    baselineData: {
      control: { visitors: 1420, conversions: 497 },
      variant_b: { visitors: 1435, conversions: 588 },
    },
  },
  {
    id: "exp_pdp_trust_urgency",
    name: "PDP Trust Signals & Instant Cart Feedback",
    surface: "Product Details Page",
    status: "RUNNING",
    hypothesis:
      "If we display stock/dispatch clarity, 30-day return & warranty badges near the Add-to-Cart button, and an inline confirmation banner with a direct 'View Cart' CTA, then PDP Add-to-Cart and Cart-visit rates will increase by reducing purchase anxiety.",
    primaryMetric: "PDP → Add-to-Cart Rate",
    primaryEvent: "add_to_cart",
    exposureEvent: "product_viewed",
    guardrailMetric: "Cart → Checkout Rate",
    variants: {
      control: {
        key: "control",
        label: "Control (Original)",
        summary: "Standard price, star rating, description, quantity selector, and Add to Cart button.",
      },
      variant_b: {
        key: "variant_b",
        label: "Variant B (Trust & Feedback)",
        summary:
          "Adds 'In Stock — Ships in 24h' badge, 3 trust pills (Returns, Warranty, Secure Checkout), and instant cart confirmation bar.",
      },
    },
    baselineData: {
      control: { visitors: 980, conversions: 168 },
      variant_b: { visitors: 992, conversions: 215 },
    },
  },
  {
    id: "exp_cart_shipping_nudge",
    name: "Cart Free-Shipping Progress Bar & Reassurance",
    surface: "Cart & Checkout Funnel",
    status: "RUNNING",
    hypothesis:
      "If we show a dynamic free-shipping progress bar ($300 threshold) in the cart along with checkout security reassurance, then Cart → Checkout start rate and average order value will increase because shoppers have a clear incentive and fewer last-mile doubts.",
    primaryMetric: "Cart → Checkout Start Rate",
    primaryEvent: "checkout_started",
    exposureEvent: "cart_viewed",
    guardrailMetric: "Order Completion Rate",
    variants: {
      control: {
        key: "control",
        label: "Control (Original)",
        summary: "Standard cart item list, order summary, and Checkout button.",
      },
      variant_b: {
        key: "variant_b",
        label: "Variant B (Shipping Progress + Trust)",
        summary:
          "Adds a dynamic $300 free-shipping progress bar and secure-checkout reassurance strip.",
      },
    },
    baselineData: {
      control: { visitors: 610, conversions: 268 },
      variant_b: { visitors: 604, conversions: 299 },
    },
  },
];

export const FREE_SHIPPING_THRESHOLD = 300;

const VISITOR_KEY = "sijutech_growth_visitor_id";
const ASSIGNMENTS_KEY = "sijutech_growth_assignments";

export function getOrCreateVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return "v_ephemeral";
  }
}

function hashString(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function deterministicBucket(visitorId, experimentId) {
  const bucket = hashString(`${visitorId}:${experimentId}`) % 100;
  return bucket < 50 ? "control" : "variant_b";
}

export function loadInitialAssignments(search = "") {
  const visitorId = getOrCreateVisitorId();
  let saved = {};
  try {
    const raw = localStorage.getItem(ASSIGNMENTS_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch {
    saved = {};
  }

  const params = new URLSearchParams(search);
  const globalOverride = params.get("variant");

  const next = {};
  for (const exp of EXPERIMENTS) {
    const specificOverride = params.get(exp.id);
    if (specificOverride === "control" || specificOverride === "variant_b") {
      next[exp.id] = specificOverride;
    } else if (globalOverride === "control" || globalOverride === "variant_b") {
      next[exp.id] = globalOverride;
    } else if (saved[exp.id] === "control" || saved[exp.id] === "variant_b") {
      next[exp.id] = saved[exp.id];
    } else {
      next[exp.id] = deterministicBucket(visitorId, exp.id);
    }
  }

  saveAssignments(next);
  return next;
}

export function saveAssignments(assignments) {
  try {
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(assignments));
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

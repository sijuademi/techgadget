# Khalil Gadgets Growth & Experimentation Log (`EXPERIMENTS.md`)

This document tracks end-to-end conversion rate optimisation (CRO) experiments built into the **SijuTech (TechGadget)** consumer e-commerce funnel (`Home → Product Details → Cart → Checkout → Order Confirmation`).

## How to QA & Preview Experiments Live

1. **Growth Dashboard:** Open `/growth` (or click **Growth Lab** in the top navigation) to inspect all 3 experiments, live funnel drop-off rates, two-proportion z-test significance calculations, and the event tracking QA log.
2. **Floating Growth QA Inspector:** Click the **Growth QA** pill in the bottom-right corner on any page to switch variants in real time and watch funnel events fire.
3. **URL Overrides (Shareable QA Links):**
   - Force all experiments to Control: `?variant=control`
   - Force all experiments to Variant B: `?variant=variant_b`
   - Target a single experiment: `?exp_hero_value_prop=variant_b&qa=1`

---

## Funnel Instrumentation Schema

Every event is recorded with `{ id, name, timestamp, visitorId, assignments, properties }` via `src/growth/analytics.js`:

| Funnel Step | Event Name | Key Properties |
| :--- | :--- | :--- |
| 1. Landing | `landing_viewed` | `experimentId`, `variant` |
| 1b. Hero Engagement | `hero_cta_clicked` | `experimentId`, `variant` |
| 2. Product Interest | `product_viewed` | `experimentId`, `variant`, `productId`, `price`, `category` |
| 3. Purchase Intent | `add_to_cart` | `source` (`catalog_card` \| `pdp`), `productId`, `price`, `quantity` |
| 4. Cart Review | `cart_viewed` | `experimentId`, `variant`, `itemCount`, `totalAmount` |
| 5. Checkout Intent | `checkout_started` | `experimentId`, `variant`, `itemCount`, `totalAmount` |
| 6. Conversion | `order_completed` | `orderId`, `itemCount`, `total` |

---

## Experiment 1: Hero Value Prop & Social Proof (`exp_hero_value_prop`)

- **Surface:** Home Page Hero (`src/components/BannerText.jsx`)
- **Observation:** The original hero uses a generic headline (*"Discover the Future of Tech"*), lacks social proof, and its *"Shop Now"* CTA had no scroll target to guide users into the product catalog.
- **Hypothesis:** If we replace the generic hero with a benefit-led headline (*"Upgrade Your Setup Without Overpaying"*), a 4.9★ social proof badge, shipping/warranty trust cues, and a smooth-scrolling *"Shop Bestsellers →"* CTA, then **Landing → Product View Rate** will increase because first-time visitors immediately see clear value and credibility.
- **Primary Metric:** `landing_viewed → product_viewed` rate
- **Guardrail Metric:** `add_to_cart` rate (ensures extra clicks are qualified, not accidental)
- **Baseline Demo Readout:**
  - Control: `497 / 1,420` (**35.00%**)
  - Variant B: `588 / 1,435` (**40.98%**, **+17.1% relative uplift**, `p = 0.0010`, **99.9% confidence**)
- **Decision:** **Ship Variant B**
- **Next Iteration:** Test category quick-filter pills directly inside the hero for visitors arriving from category-specific ads (e.g., Audio vs. Wearables).

---

## Experiment 2: PDP Trust Signals & Instant Cart Feedback (`exp_pdp_trust_urgency`)

- **Surface:** Product Details Page (`src/pages/ProductDetails.jsx`)
- **Observation:** Clicking *Add to Cart* on the Product Details page gave no inline confirmation or path to checkout, and the buy box lacked delivery timing, warranty, or return-policy reassurance.
- **Hypothesis:** If we add an *"In Stock — Ships within 24 hours"* status badge, dynamic button pricing (*"Add to Cart — $X.XX"*), a 3-pillar trust strip (30-Day Returns, 2-Yr Warranty, SSL Checkout), and an inline *"✓ Added to your cart — View Cart & Checkout →"* banner, then **PDP → Add-to-Cart Rate** will increase by reducing purchase hesitation.
- **Primary Metric:** `product_viewed → add_to_cart` rate
- **Guardrail Metric:** `cart_viewed → checkout_started` rate
- **Baseline Demo Readout:**
  - Control: `168 / 980` (**17.14%**)
  - Variant B: `215 / 992` (**21.67%**, **+26.4% relative uplift**, `p = 0.0110`, **98.9% confidence**)
- **Decision:** **Ship Variant B**
- **Next Iteration:** Test a slide-out mini-cart drawer on Add-to-Cart with a complementary accessory cross-sell.

---

## Experiment 3: Cart Free-Shipping Progress Bar & Reassurance (`exp_cart_shipping_nudge`)

- **Surface:** Cart Page (`src/pages/Cart.jsx`)
- **Observation:** Shoppers reach the cart and see shipping fees calculated in the summary without a clear threshold to earn free shipping or security reassurance near the Checkout CTA.
- **Hypothesis:** If we add a dynamic **$300 Free Express Shipping** progress bar with an *"Add another item →"* nudge and a trust strip below the Checkout button, then **Cart → Checkout Start Rate** and average order value will increase.
- **Primary Metric:** `cart_viewed → checkout_started` rate
- **Guardrail Metric:** `order_completed` rate (ensures free-shipping nudges don't cause drop-offs at checkout)
- **Baseline Demo Readout:**
  - Control: `268 / 610` (**43.93%**)
  - Variant B: `299 / 604` (**49.50%**, **+12.7% relative uplift**, `p = 0.0522`, **94.8% confidence**)
- **Decision:** **Collect More Data** *(just shy of 95% statistical significance — keep running until ~800 visitors per arm before calling a winner)*
- **Next Iteration:** Sync the $300 free-shipping threshold with backend delivery-fee calculation so unlocked free shipping is reflected in the final server-verified order total.

---

## Pre-Launch Technical QA Checklist

- [x] Deterministic 50/50 visitor bucketing persisted in `localStorage` (no variant flicker on refresh)
- [x] URL parameter overrides (`?variant=control`, `?variant=variant_b`, `?<exp_id>=...`) verified
- [x] All 6 funnel events fire with `experimentId`, `variant`, and structured metadata
- [x] Responsive layout verified across mobile and desktop breakpoints
- [x] `npm run lint` and `npm run build` pass with zero errors

import { useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import Button from "../components/Button";
import { useAuth } from "../context/AuthContext";
import { useGrowth } from "../context/GrowthContext";
import { clearCart } from "../features/cartSlice";
import { createOrder } from "../services/orderService";

const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function generateIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `order-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function Checkout() {
  const { cartItems } = useSelector((store) => store);
  const { user } = useAuth();
  const { trackEvent } = useGrowth();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    phoneNumber: user?.phoneNumber || "",
    streetAddress: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reuse the same idempotency key across retries for the same checkout attempt
  const idempotencyKeyRef = useRef(generateIdempotencyKey());

  const summary = useMemo(() => {
    const subtotalCents = cartItems.reduce(
      (sum, item) =>
        sum + Math.round(Number(item.price) * 100) * (item.quantity || 1),
      0,
    );
    const deliveryCents = subtotalCents > 0 ? Math.min(2500, Math.ceil(subtotalCents * 0.05)) : 0;
    const discountCents = 0;
    const totalCents = subtotalCents + deliveryCents - discountCents;

    return {
      subtotal: subtotalCents / 100,
      deliveryCharges: deliveryCents / 100,
      discount: discountCents / 100,
      total: totalCents / 100,
    };
  }, [cartItems]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function validateForm() {
    const errors = {};
    if (!form.fullName.trim()) errors.fullName = "Full name is required.";
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = "A valid email address is required.";
    }
    if (!form.phoneNumber.trim() || form.phoneNumber.trim().length < 7) {
      errors.phoneNumber = "A valid phone number is required.";
    }
    if (!form.streetAddress.trim()) errors.streetAddress = "Street address is required.";
    if (!form.city.trim()) errors.city = "City or town is required.";
    if (!form.state.trim()) errors.state = "State is required.";
    if (!form.country.trim()) errors.country = "Country is required.";

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting || cartItems.length === 0) return;

    setSubmitError("");
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const orderPayload = {
        customer: {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phoneNumber: form.phoneNumber.trim(),
        },
        deliveryAddress: {
          streetAddress: form.streetAddress.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          postalCode: form.postalCode.trim() || undefined,
          country: form.country.trim(),
        },
        items: cartItems.map((item) => ({
          productId: item.id,
          quantity: item.quantity || 1,
        })),
      };

      const confirmedOrder = await createOrder(
        orderPayload,
        idempotencyKeyRef.current,
      );

      trackEvent("order_completed", {
        orderId: confirmedOrder.id,
        itemCount: cartItems.length,
        total: Number(confirmedOrder.finalTotal || summary.total),
      });

      dispatch(clearCart());
      navigate(`/orders/${confirmedOrder.id}`, {
        state: { order: confirmedOrder },
        replace: true,
      });
    } catch (err) {
      setSubmitError(
        err.message || "Unable to place your order. Your cart has been preserved.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold text-gray-900">
          Your cart is empty
        </h1>
        <p className="mt-2 text-gray-600">
          Add products to your cart before proceeding to checkout.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-xl bg-blue-500 px-6 py-3 font-semibold text-white hover:bg-blue-600"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 focus:border-blue-500 focus:outline-none";

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 md:px-12">
      <h1 className="mb-8 font-heading text-2xl font-bold capitalize text-gray-900 md:text-3xl">
        Checkout
      </h1>

      {submitError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {submitError}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="space-y-8 lg:col-span-2" noValidate>
          <section className="rounded-2xl border border-gray-200 bg-white p-6">
            <h2 className="mb-4 font-heading text-xl font-semibold text-gray-900">
              Customer Information
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label htmlFor="fullName" className="mb-1 block text-sm font-medium text-gray-700">
                  Full Name *
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={form.fullName}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">
                  Email Address *
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="phoneNumber" className="mb-1 block text-sm font-medium text-gray-700">
                  Phone Number *
                </label>
                <input
                  id="phoneNumber"
                  name="phoneNumber"
                  type="tel"
                  value={form.phoneNumber}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                {fieldErrors.phoneNumber && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.phoneNumber}</p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6">
            <h2 className="mb-4 font-heading text-xl font-semibold text-gray-900">
              Delivery Information
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label htmlFor="streetAddress" className="mb-1 block text-sm font-medium text-gray-700">
                  Street Address *
                </label>
                <input
                  id="streetAddress"
                  name="streetAddress"
                  type="text"
                  value={form.streetAddress}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                {fieldErrors.streetAddress && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.streetAddress}</p>
                )}
              </div>

              <div>
                <label htmlFor="city" className="mb-1 block text-sm font-medium text-gray-700">
                  City or Town *
                </label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  value={form.city}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                {fieldErrors.city && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.city}</p>
                )}
              </div>

              <div>
                <label htmlFor="state" className="mb-1 block text-sm font-medium text-gray-700">
                  State *
                </label>
                <input
                  id="state"
                  name="state"
                  type="text"
                  value={form.state}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                {fieldErrors.state && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.state}</p>
                )}
              </div>

              <div>
                <label htmlFor="postalCode" className="mb-1 block text-sm font-medium text-gray-700">
                  Postal Code (optional)
                </label>
                <input
                  id="postalCode"
                  name="postalCode"
                  type="text"
                  value={form.postalCode}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="country" className="mb-1 block text-sm font-medium text-gray-700">
                  Country *
                </label>
                <input
                  id="country"
                  name="country"
                  type="text"
                  value={form.country}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                {fieldErrors.country && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.country}</p>
                )}
              </div>
            </div>
          </section>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="hover w-full rounded-xl bg-blue-500 py-3 text-xl font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Placing Order..." : "Place Order"}
          </Button>
        </form>

        <aside className="h-fit rounded-2xl border border-gray-200 bg-white p-6">
          <h2 className="mb-4 font-heading text-xl font-semibold text-gray-900">
            Order Review
          </h2>

          <ul className="divide-y divide-gray-200">
            {cartItems.map((item) => {
              const qty = item.quantity || 1;
              const unitPrice = Number(item.price);
              return (
                <li key={item.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-gray-900">{item.name}</p>
                    <p className="text-gray-500">
                      {qty} × {formatter.format(unitPrice)}
                    </p>
                  </div>
                  <p className="font-semibold text-gray-900">
                    {formatter.format(unitPrice * qty)}
                  </p>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 space-y-2 border-t border-gray-200 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Subtotal</span>
              <span className="font-semibold">{formatter.format(summary.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Delivery Charges</span>
              <span className="font-semibold">{formatter.format(summary.deliveryCharges)}</span>
            </div>
            {summary.discount > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Discount</span>
                <span className="font-semibold">-{formatter.format(summary.discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-gray-200 pt-3 font-heading text-lg font-bold">
              <span>Total</span>
              <span>{formatter.format(summary.total)}</span>
            </div>
          </div>

          <p className="mt-3 text-xs text-gray-500">
            Final totals and stock availability are verified by the server upon submission.
          </p>
        </aside>
      </div>
    </div>
  );
}

export default Checkout;

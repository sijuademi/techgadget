import { useEffect } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import CartItem from "../components/CartItem";
import OrderSummary from "../components/OrderSummary";
import Button from "../components/Button";
import { useGrowth } from "../context/GrowthContext";
import { FREE_SHIPPING_THRESHOLD } from "../growth/experiments";

function Cart() {
  const { cartItems, totalAmount } = useSelector((store) => store);
  const navigate = useNavigate();
  const { getVariant, trackEvent } = useGrowth();
  const cartVariant = getVariant("exp_cart_shipping_nudge");

  useEffect(() => {
    trackEvent("cart_viewed", {
      experimentId: "exp_cart_shipping_nudge",
      variant: cartVariant,
      itemCount: cartItems.length,
      totalAmount: Number(totalAmount) || 0,
    });
  }, [trackEvent, cartVariant, cartItems.length, totalAmount]);

  const numericTotal = Number(totalAmount) || 0;
  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - numericTotal,
  );
  const progressPct = Math.min(
    100,
    Math.round((numericTotal / FREE_SHIPPING_THRESHOLD) * 100),
  );

  function handleProceedToCheckout() {
    trackEvent("checkout_started", {
      experimentId: "exp_cart_shipping_nudge",
      variant: cartVariant,
      itemCount: cartItems.length,
      totalAmount: numericTotal,
    });
    navigate("/checkout");
  }

  return (
    <div className="mx-6 pt-10 md:mx-12">
      {cartVariant === "variant_b" && cartItems.length > 0 && (
        <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-blue-900">
            {remainingForFreeShipping > 0 ? (
              <span>
                Add{" "}
                <strong>${remainingForFreeShipping.toFixed(2)}</strong> more to
                unlock <strong>Free Express Shipping</strong>
              </span>
            ) : (
              <span className="text-emerald-800">
                ✓ You unlocked <strong>Free Express Shipping</strong> on this
                order!
              </span>
            )}
            {remainingForFreeShipping > 0 && (
              <Link
                to="/"
                className="text-xs font-semibold text-blue-700 underline hover:text-blue-900"
              >
                Add another item →
              </Link>
            )}
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-blue-200">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                remainingForFreeShipping === 0 ? "bg-emerald-600" : "bg-blue-600"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      <div className="mx-auto flex flex-col gap-6 md:flex-row">
        <div className="order-2 md:basis-1/4">
          <OrderSummary cart={cartItems} totalAmount={totalAmount} />
        </div>

        <div className="basis-3/4">
          <h1 className="pb-3 font-heading text-lg font-bold capitalize tracking-wide md:text-3xl">
            {cartItems.length < 1
              ? "you're yet to add items to your cart"
              : `your shopping cart (${cartItems.length} items)`}
          </h1>
          <div className="border-t-2 border-gray-300">
            {cartItems.map((item) => (
              <CartItem item={item} key={item.id} />
            ))}
          </div>
        </div>
      </div>
      <div className="mb-12 flex w-full flex-col items-center md:mt-8 md:w-[70%]">
        <Button
          type="button"
          disabled={cartItems.length === 0}
          onClick={handleProceedToCheckout}
          className="hover mx-auto w-full max-w-96 rounded-xl bg-blue-500 p-3 py-2 text-xl font-semibold capitalize text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {cartVariant === "variant_b" ? "Proceed to Secure Checkout →" : "checkout"}
        </Button>

        {cartVariant === "variant_b" && cartItems.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-gray-600">
            <span>🔒 SSL Encrypted</span>
            <span>↩ 30-Day Money-Back Guarantee</span>
            <span>⚡ Ships in 24h</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default Cart;

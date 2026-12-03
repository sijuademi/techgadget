import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import Loader from "../components/Loader";
import { getOrderById } from "../services/orderService";

const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function OrderConfirmation() {
  const { id } = useParams();
  const location = useLocation();
  const initialOrder = location.state?.order || null;

  const [order, setOrder] = useState(initialOrder);
  const [isLoading, setIsLoading] = useState(!initialOrder);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialOrder && String(initialOrder.id) === String(id)) {
      return;
    }

    const controller = new AbortController();
    async function loadOrder() {
      setIsLoading(true);
      setError("");
      try {
        const fetched = await getOrderById(id, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setOrder(fetched);
        }
      } catch (err) {
        if (err.name === "AbortError" || controller.signal.aborted) return;
        setError(err.message || "Unable to load order details.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadOrder();
    return () => controller.abort();
  }, [id, initialOrder]);

  if (isLoading) return <Loader />;

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <p className="text-red-600">{error}</p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-xl bg-blue-500 px-6 py-3 font-semibold text-white"
        >
          Return Home
        </Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold">Order not found</h1>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="rounded-2xl border border-green-200 bg-green-50 p-6">
        <h1 className="font-heading text-2xl font-bold text-green-900 md:text-3xl">
          Order Confirmed
        </h1>
        <p className="mt-2 text-green-800">
          Order ID: <span className="font-semibold">#{order.id}</span>
        </p>
        <p className="mt-1 text-sm text-green-800">
          An order confirmation email will be sent to{" "}
          <span className="font-semibold">{order.customerEmail}</span>.
          {order.emailStatus === "FAILED" &&
            " (Email delivery is queued for retry — your order is safely confirmed.)"}
        </p>
      </div>

      <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-6">
        <h2 className="mb-4 font-heading text-xl font-semibold">Order Details</h2>
        <ul className="divide-y divide-gray-200">
          {(order.items || []).map((item) => (
            <li key={item.id || item.productId} className="flex justify-between py-3 text-sm">
              <div>
                <p className="font-semibold text-gray-900">{item.productName}</p>
                <p className="text-gray-500">
                  {item.quantity} × {formatter.format(Number(item.unitPrice))}
                </p>
              </div>
              <p className="font-semibold text-gray-900">
                {formatter.format(Number(item.lineTotal))}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-4 space-y-2 border-t border-gray-200 pt-4 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Subtotal</span>
            <span className="font-semibold">{formatter.format(Number(order.subtotal))}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Delivery Charges</span>
            <span className="font-semibold">
              {formatter.format(Number(order.deliveryCharges))}
            </span>
          </div>
          {Number(order.discount) > 0 && (
            <div className="flex justify-between text-green-700">
              <span>Discount</span>
              <span className="font-semibold">
                -{formatter.format(Number(order.discount))}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-gray-200 pt-3 font-heading text-lg font-bold">
            <span>Final Total</span>
            <span>{formatter.format(Number(order.finalTotal))}</span>
          </div>
        </div>
      </div>

      {order.deliveryAddress && (
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-700">
          <h2 className="mb-2 font-heading text-lg font-semibold text-gray-900">
            Delivery Summary
          </h2>
          <p className="font-medium">{order.customerName}</p>
          <p>{order.customerPhone}</p>
          <p>{order.deliveryAddress.streetAddress}</p>
          <p>
            {order.deliveryAddress.city}, {order.deliveryAddress.state}
            {order.deliveryAddress.postalCode ? ` ${order.deliveryAddress.postalCode}` : ""}
          </p>
          <p>{order.deliveryAddress.country}</p>
        </div>
      )}

      <div className="mt-8 text-center">
        <Link
          to="/"
          className="inline-block rounded-xl bg-blue-500 px-6 py-3 font-semibold text-white hover:bg-blue-600"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default OrderConfirmation;
